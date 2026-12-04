<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Public Inquiries & Admin Inbox Resource Handler
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query): void {
    // ------------------------------------------------------------------------
    // POST: Public Contact Form Submission (NO BEARER TOKEN REQUIRED)
    // ------------------------------------------------------------------------
    if ($method === 'POST') {
        // 1. Honeypot spam protection (bots fill invisible fields)
        if (!empty($payload['website']) || !empty($payload['_gotcha']) || !empty($payload['hp_fax'])) {
            Response::error('अवैध विनंती. (Submission rejected by spam filter.)', 400);
        }

        // 2. Client IP resolution & rate limiting
        $clientIp = getClientIpAddress();
        $clientIp = mb_substr($clientIp, 0, 45, 'UTF-8');

        try {
            $rateStmt = $db->prepare("
                SELECT COUNT(*) 
                FROM inquiries 
                WHERE ip_address = :ip 
                  AND created_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)
            ");
            $rateStmt->execute([':ip' => $clientIp]);
            $recentCount = (int)$rateStmt->fetchColumn();

            if ($recentCount >= 5) {
                Response::error(
                    'या नेटवर्कवरून फार जलद संदेश पाठवले गेले आहेत. कृपया १५ मिनिटांनी पुन्हा प्रयत्न करा. (Too many inquiries from this network. Please wait 15 minutes.)',
                    429
                );
            }
        } catch (PDOException $e) {
            error_log("Inquiry rate limit check error: " . $e->getMessage());
            Response::error('सेवा तात्पुरती उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा. (Service temporarily unavailable. Please try again later.)', 503);
        }

        // 3. Field extraction & sanitization (UTF-8 safe truncation)
        $name    = mb_substr(trim(strip_tags((string)($payload['name'] ?? ''))), 0, 150, 'UTF-8');
        $contact = mb_substr(trim(strip_tags((string)($payload['contact'] ?? ''))), 0, 150, 'UTF-8');
        $subject = mb_substr(trim(strip_tags((string)($payload['subject'] ?? ''))), 0, 255, 'UTF-8');
        $message = mb_substr(trim(strip_tags((string)($payload['message'] ?? ''))), 0, 5000, 'UTF-8');

        if (mb_strlen($name, 'UTF-8') < 2) {
            Response::error('कृपया तुमचे पूर्ण नाव प्रविष्ट करा (किमान २ अक्षरे). (Name must be at least 2 characters.)', 400);
        }

        if (mb_strlen($contact, 'UTF-8') < 5) {
            Response::error('कृपया वैध संपर्क क्रमांक किंवा ईमेल पत्ता प्रविष्ट करा. (Valid phone or email required.)', 400);
        }

        if (mb_strlen($message, 'UTF-8') < 5) {
            Response::error('कृपया सविस्तर संदेश प्रविष्ट करा (किमान ५ अक्षरे). (Message must be at least 5 characters.)', 400);
        }

        // 4. Anti-spam: link stuffing detection (reject if more than 3 URLs)
        preg_match_all('#https?://#i', $message . ' ' . $subject, $urlMatches);
        if (!empty($urlMatches[0]) && count($urlMatches[0]) > 3) {
            Response::error('संदेशामध्ये जास्त वेब लिंक्स अनुमत नाहीत. (Excessive links detected.)', 400);
        }

        try {
            $stmt = $db->prepare("
                INSERT INTO inquiries (full_name, contact_detail, subject, message, ip_address, status) 
                VALUES (:name, :contact, :subject, :message, :ip, 'new')
            ");
            $stmt->execute([
                ':name'    => $name,
                ':contact' => $contact,
                ':subject' => $subject,
                ':message' => $message,
                ':ip'      => $clientIp
            ]);

            $newId = (int)$db->lastInsertId();

            Response::success(
                null,
                'आपला संदेश यशस्वीरीत्या नोंदवला गेला आहे. (Your inquiry has been successfully registered.)',
                201,
                ['id' => $newId]
            );
        } catch (PDOException $e) {
            error_log("Inquiry insertion failed: " . $e->getMessage());
            Response::error('Failed to save inquiry. Please try again later.', 500);
        }
    }

    // ------------------------------------------------------------------------
    // All other operations (GET, PUT, DELETE) require admin authentication
    // ------------------------------------------------------------------------
    $currentAdmin = authenticateAdmin($db);

    if ($method === 'GET') {
        try {
            $statusFilter = trim((string)($query['status'] ?? ''));
            if ($statusFilter === 'unread') {
                $statusFilter = 'new';
            }
            $allowedFilterStatuses = ['new', 'read', 'replied', 'archived'];

            $searchQuery = trim((string)($query['q'] ?? ''));

            $where = [];
            $params = [];

            if (!empty($statusFilter) && in_array($statusFilter, $allowedFilterStatuses, true)) {
                $where[] = "status = :status";
                $params[':status'] = $statusFilter;
            }

            if (!empty($searchQuery)) {
                $where[] = "(full_name LIKE :q1 OR contact_detail LIKE :q2 OR subject LIKE :q3 OR message LIKE :q4)";
                $likeVal = '%' . $searchQuery . '%';
                $params[':q1'] = $likeVal;
                $params[':q2'] = $likeVal;
                $params[':q3'] = $likeVal;
                $params[':q4'] = $likeVal;
            }

            $whereSql = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

            $stmt = $db->prepare("
                SELECT id, full_name, contact_detail, subject, message,
                       status, ip_address, admin_notes, replied_at, replied_by,
                       created_at, updated_at
                FROM inquiries
                {$whereSql}
                ORDER BY created_at DESC, id DESC
            ");
            $stmt->execute($params);
            $inquiries = $stmt->fetchAll(PDO::FETCH_ASSOC);

            foreach ($inquiries as &$inq) {
                $inq['id'] = (int)$inq['id'];
                if ($inq['replied_by'] !== null) {
                    $inq['replied_by'] = (int)$inq['replied_by'];
                }
            }
            unset($inq);

            $countsStmt = $db->query("
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as unread_count,
                    SUM(CASE WHEN status = 'read' THEN 1 ELSE 0 END) as read_count,
                    SUM(CASE WHEN status = 'replied' THEN 1 ELSE 0 END) as replied_count,
                    SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) as archived_count
                FROM inquiries
            ");
            $counts = $countsStmt->fetch(PDO::FETCH_ASSOC) ?: [];

            Response::success($inquiries, null, 200, [
                'counts' => [
                    'total'    => (int)($counts['total'] ?? 0),
                    'unread'   => (int)($counts['unread_count'] ?? 0),
                    'read'     => (int)($counts['read_count'] ?? 0),
                    'replied'  => (int)($counts['replied_count'] ?? 0),
                    'archived' => (int)($counts['archived_count'] ?? 0),
                ]
            ]);
        } catch (PDOException $e) {
            error_log("Inquiries fetch failed: " . $e->getMessage());
            Response::error('Failed to fetch inquiries.', 500);
        }
    }

    if ($method === 'PUT') {
        $id = filter_var($query['id'] ?? ($payload['id'] ?? null), FILTER_VALIDATE_INT);
        if (!$id || $id <= 0) {
            Response::error('वैध संदेश आयडी आवश्यक आहे. (Valid inquiry ID is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT * FROM inquiries WHERE id = :id LIMIT 1");
            $chkStmt->execute([':id' => $id]);
            $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing) {
                Response::error('संदेश आढळला नाही. (Inquiry not found.)', 404);
            }

            $allowedStatuses = ['new', 'read', 'replied', 'archived'];
            $newStatus = trim((string)($payload['status'] ?? $existing['status']));
            if (!in_array($newStatus, $allowedStatuses, true)) {
                $newStatus = $existing['status'];
            }

            $adminNotes = array_key_exists('admin_notes', $payload)
                ? trim((string)$payload['admin_notes'])
                : $existing['admin_notes'];

            $repliedAt = $existing['replied_at'];
            $repliedBy = $existing['replied_by'];

            if ($newStatus === 'replied' && empty($repliedAt)) {
                // Record replied_at in UTC to match MySQL session CURRENT_TIMESTAMP on created_at/updated_at
                $repliedAt = gmdate('Y-m-d H:i:s');
                $repliedBy = $currentAdmin['id'] ?? null;
            }

            $upStmt = $db->prepare("
                UPDATE inquiries 
                SET status = :status, admin_notes = :admin_notes, replied_at = :replied_at, replied_by = :replied_by
                WHERE id = :id
            ");
            $upStmt->execute([
                ':status'      => $newStatus,
                ':admin_notes' => $adminNotes !== '' ? $adminNotes : null,
                ':replied_at'  => $repliedAt,
                ':replied_by'  => $repliedBy,
                ':id'          => $id
            ]);

            $fetchStmt = $db->prepare("SELECT * FROM inquiries WHERE id = :id LIMIT 1");
            $fetchStmt->execute([':id' => $id]);
            $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
            if ($updated) {
                $updated['id'] = (int)$updated['id'];
                if ($updated['replied_by'] !== null) {
                    $updated['replied_by'] = (int)$updated['replied_by'];
                }
            }

            Response::success($updated, 'संदेश स्थिती अद्ययावत केली. (Inquiry status updated successfully.)', 200);
        } catch (PDOException $e) {
            error_log("Inquiry update failed: " . $e->getMessage());
            Response::error('Failed to update inquiry.', 500);
        }
    }

    if ($method === 'DELETE') {
        $id = filter_var($query['id'] ?? ($payload['id'] ?? null), FILTER_VALIDATE_INT);
        if (!$id || $id <= 0) {
            Response::error('वैध संदेश आयडी आवश्यक आहे. (Valid inquiry ID is required.)', 400);
        }

        try {
            $checkStmt = $db->prepare("SELECT id FROM inquiries WHERE id = :id LIMIT 1");
            $checkStmt->execute([':id' => $id]);
            $existing = $checkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing) {
                Response::error('संदेश आढळला नाही. (Inquiry not found.)', 404);
            }

            $delStmt = $db->prepare("DELETE FROM inquiries WHERE id = :id LIMIT 1");
            $delStmt->execute([':id' => $id]);

            Response::success(null, 'संदेश यशस्वीरीत्या हटवला. (Inquiry deleted successfully.)', 200, ['deleted_id' => $id]);
        } catch (PDOException $e) {
            error_log("Inquiry deletion failed: " . $e->getMessage());
            Response::error('Failed to delete inquiry from database.', 500);
        }
    }

    Response::error("Method {$method} not allowed for inquiries resource.", 405);
};
