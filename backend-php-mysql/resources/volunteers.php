<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Public Volunteer Registration & Admin Volunteers Resource Handler
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query): void {
    if ($method === 'POST') {
        // 1. Honeypot spam protection
        if (!empty($payload['website']) || !empty($payload['_gotcha']) || !empty($payload['hp_fax'])) {
            Response::success(
                null,
                'आपली स्वयंसेवक नोंदणी यशस्वीरीत्या पूर्ण झाली आहे. (Your volunteer registration has been successfully submitted.)',
                200,
                ['reference_id' => 'VOL-' . strtoupper(bin2hex(random_bytes(3)))]
            );
        }

        // 2. Client IP resolution & rate limiting
        $clientIp = getClientIpAddress();
        $clientIp = mb_substr($clientIp, 0, 45, 'UTF-8');
        try {
            $rateStmt = $db->prepare("SELECT COUNT(*) FROM volunteers WHERE ip_address = :ip AND created_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)");
            $rateStmt->execute([':ip' => $clientIp]);
            if ((int)$rateStmt->fetchColumn() >= 5) {
                Response::error('या नेटवर्कवरून फार जलद नोंदणी विनंत्या आल्या आहेत. कृपया १५ मिनिटांनी पुन्हा प्रयत्न करा. (Too many registrations from this network. Please wait 15 minutes.)', 429);
            }
        } catch (PDOException $e) {
            error_log("Volunteer rate limit check error: " . $e->getMessage());
            Response::error('सेवा तात्पुरती उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा. (Service temporarily unavailable. Please try again later.)', 503);
        }

        // 3. Field extraction & sanitization (UTF-8 safe truncation)
        $fullName     = mb_substr(trim(strip_tags((string)($payload['fullName'] ?? ($payload['full_name'] ?? '')))), 0, 150, 'UTF-8');
        $phone        = mb_substr(trim(strip_tags((string)($payload['phone'] ?? ''))), 0, 30, 'UTF-8');
        $email        = mb_substr(trim(strip_tags((string)($payload['email'] ?? ''))), 0, 150, 'UTF-8');
        $cityVillage  = mb_substr(trim(strip_tags((string)($payload['village'] ?? ($payload['city_village'] ?? '')))), 0, 100, 'UTF-8');
        $taluka       = mb_substr(trim(strip_tags((string)($payload['taluka'] ?? 'कन्नड'))), 0, 100, 'UTF-8');
        $district     = mb_substr(trim(strip_tags((string)($payload['district'] ?? 'छत्रपती संभाजीनगर'))), 0, 100, 'UTF-8');
        $ageBracket   = mb_substr(trim(strip_tags((string)($payload['ageBracket'] ?? ($payload['age_bracket'] ?? '')))), 0, 30, 'UTF-8');
        $gender       = mb_substr(trim(strip_tags((string)($payload['gender'] ?? ''))), 0, 30, 'UTF-8');
        $availability = mb_substr(trim(strip_tags((string)($payload['availability'] ?? ''))), 0, 50, 'UTF-8');
        $occupation   = mb_substr(trim(strip_tags((string)($payload['occupation'] ?? ''))), 0, 100, 'UTF-8');
        $message      = mb_substr(trim(strip_tags((string)($payload['message'] ?? ($payload['motivation'] ?? '')))), 0, 5000, 'UTF-8');

        $rawInterests = $payload['areasOfInterest'] ?? ($payload['areas_of_interest'] ?? []);
        if (is_array($rawInterests)) {
            $sanitizedInterests = array_filter(array_map(fn($item) => mb_substr(trim(strip_tags((string)$item)), 0, 100, 'UTF-8'), $rawInterests));
            $areasOfInterest = mb_substr(implode(', ', $sanitizedInterests), 0, 1000, 'UTF-8');
        } else {
            $areasOfInterest = mb_substr(trim(strip_tags((string)$rawInterests)), 0, 1000, 'UTF-8');
        }

        // 4. Structured Validation
        $validationErrors = [];
        if (mb_strlen($fullName, 'UTF-8') < 2) {
            $validationErrors['fullName'] = "कृपया तुमचे पूर्ण नाव प्रविष्ट करा (किमान २ अक्षरे). (Full name must be at least 2 characters.)";
        }
        if (strlen(preg_replace('/[^0-9]/', '', $phone)) < 10) {
            $validationErrors['phone'] = "कृपया किमान १० अंकी वैध मोबाईल क्रमांक प्रविष्ट करा. (Valid phone number with at least 10 digits required.)";
        }
        if (!empty($email) && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $validationErrors['email'] = "कृपया वैध ईमेल पत्ता प्रविष्ट करा. (Valid email format required.)";
        }
        if (mb_strlen($cityVillage, 'UTF-8') < 2) {
            $validationErrors['village'] = "कृपया तुमचे गाव किंवा शहराचे नाव प्रविष्ट करा. (Village or city name required.)";
        }
        if (empty($areasOfInterest)) {
            $validationErrors['areasOfInterest'] = "कृपया किमान एक आवडीचे कार्यक्षेत्र निवडा. (Please select at least one area of interest.)";
        }
        preg_match_all('#https?://#i', $message, $urlMatches);
        if (!empty($urlMatches[0]) && count($urlMatches[0]) > 3) {
            $validationErrors['message'] = "संदेशामध्ये जास्त वेब लिंक्स अनुमत नाहीत. (Excessive links detected.)";
        }

        if (!empty($validationErrors)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "success" => false, "message" => reset($validationErrors), "errors" => $validationErrors], JSON_UNESCAPED_UNICODE);
            exit();
        }

        try {
            $stmt = $db->prepare("
                INSERT INTO volunteers (
                    full_name, phone, email, city_village, taluka, district,
                    age_bracket, gender, availability, occupation, areas_of_interest,
                    message, ip_address, status
                ) VALUES (
                    :full_name, :phone, :email, :city_village, :taluka, :district,
                    :age_bracket, :gender, :availability, :occupation, :areas_of_interest,
                    :message, :ip, 'new'
                )
            ");
            $stmt->execute([
                ':full_name' => $fullName, ':phone' => $phone, ':email' => !empty($email) ? $email : null,
                ':city_village' => $cityVillage, ':taluka' => !empty($taluka) ? $taluka : 'कन्नड',
                ':district' => !empty($district) ? $district : 'छत्रपती संभाजीनगर',
                ':age_bracket' => !empty($ageBracket) ? $ageBracket : null, ':gender' => !empty($gender) ? $gender : null,
                ':availability' => !empty($availability) ? $availability : null, ':occupation' => !empty($occupation) ? $occupation : null,
                ':areas_of_interest' => $areasOfInterest, ':message' => !empty($message) ? $message : null, ':ip' => $clientIp
            ]);

            $newId = (int)$db->lastInsertId();
            $refId = "VOL-" . str_pad((string)$newId, 4, '0', STR_PAD_LEFT);
            http_response_code(201);
            echo json_encode([
                "status" => "success", "success" => true, "id" => $newId, "reference_id" => $refId,
                "message" => "आपली स्वयंसेवक नोंदणी यशस्वीरीत्या पूर्ण झाली आहे. (Your volunteer registration has been successfully submitted.)"
            ], JSON_UNESCAPED_UNICODE);
            exit();
        } catch (PDOException $e) {
            error_log("Volunteer insertion failed: " . $e->getMessage());
            Response::error('Failed to save volunteer registration. Please try again later.', 500);
        }
    }

    $currentAdmin = authenticateAdmin($db);

    if ($method === 'GET') {
        try {
            $statusFilter = trim((string)($query['status'] ?? ''));
            $allowedFilterStatuses = ['new', 'reviewing', 'approved', 'contacted', 'declined', 'rejected', 'archived'];
            $searchQuery = trim((string)($query['q'] ?? ''));
            $where = [];
            $params = [];

            if (!empty($statusFilter) && in_array($statusFilter, $allowedFilterStatuses, true)) {
                if ($statusFilter === 'declined') {
                    $where[] = "(status = 'declined' OR status = 'rejected')";
                } else {
                    $where[] = "status = :status";
                    $params[':status'] = $statusFilter;
                }
            }

            if (!empty($searchQuery)) {
                $where[] = "(full_name LIKE :q1 OR phone LIKE :q2 OR email LIKE :q3 OR city_village LIKE :q4 OR district LIKE :q5 OR taluka LIKE :q6)";
                $likeVal = '%' . $searchQuery . '%';
                $params[':q1'] = $likeVal; $params[':q2'] = $likeVal; $params[':q3'] = $likeVal;
                $params[':q4'] = $likeVal; $params[':q5'] = $likeVal; $params[':q6'] = $likeVal;
            }

            $whereSql = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';
            $stmt = $db->prepare("
                SELECT id, full_name, phone, email, city_village, city_village as village, taluka, district,
                       age_bracket, gender, availability, occupation, areas_of_interest,
                       message, message as motivation, status, ip_address, admin_notes, created_at, updated_at
                FROM volunteers {$whereSql} ORDER BY created_at DESC, id DESC
            ");
            $stmt->execute($params);
            $volunteers = $stmt->fetchAll(PDO::FETCH_ASSOC);
            foreach ($volunteers as &$vol) { $vol['id'] = (int)$vol['id']; }
            unset($vol);

            $countsStmt = $db->query("
                SELECT COUNT(*) as total,
                    SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_count,
                    SUM(CASE WHEN status = 'reviewing' THEN 1 ELSE 0 END) as reviewing_count,
                    SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
                    SUM(CASE WHEN status = 'contacted' THEN 1 ELSE 0 END) as contacted_count,
                    SUM(CASE WHEN status = 'declined' OR status = 'rejected' THEN 1 ELSE 0 END) as declined_count,
                    SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) as archived_count
                FROM volunteers
            ");
            $counts = $countsStmt->fetch(PDO::FETCH_ASSOC) ?: [];

            Response::success($volunteers, null, 200, [
                'counts' => [
                    'total'     => (int)($counts['total'] ?? 0),
                    'new'       => (int)($counts['new_count'] ?? 0),
                    'reviewing' => (int)($counts['reviewing_count'] ?? 0),
                    'approved'  => (int)($counts['approved_count'] ?? 0),
                    'contacted' => (int)($counts['contacted_count'] ?? 0),
                    'declined'  => (int)($counts['declined_count'] ?? 0),
                    'archived'  => (int)($counts['archived_count'] ?? 0),
                ]
            ]);
        } catch (PDOException $e) {
            error_log("Volunteers fetch failed: " . $e->getMessage());
            Response::error('Failed to fetch volunteers.', 500);
        }
    }

    if ($method === 'PUT') {
        $id = filter_var($query['id'] ?? ($payload['id'] ?? null), FILTER_VALIDATE_INT);
        if (!$id || $id <= 0) {
            Response::error('वैध स्वयंसेवक आयडी आवश्यक आहे. (Valid volunteer ID is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT * FROM volunteers WHERE id = :id LIMIT 1");
            $chkStmt->execute([':id' => $id]);
            $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);
            if (!$existing) {
                Response::error('स्वयंसेवक नोंद आढळली नाही. (Volunteer record not found.)', 404);
            }

            $allowedStatuses = ['new', 'reviewing', 'approved', 'contacted', 'declined', 'rejected', 'archived'];
            $newStatus = trim((string)($payload['status'] ?? $existing['status']));
            if (!in_array($newStatus, $allowedStatuses, true)) $newStatus = $existing['status'];
            $adminNotes = array_key_exists('admin_notes', $payload) ? trim((string)$payload['admin_notes']) : $existing['admin_notes'];

            $upStmt = $db->prepare("UPDATE volunteers SET status = :status, admin_notes = :admin_notes WHERE id = :id");
            $upStmt->execute([':status' => $newStatus, ':admin_notes' => $adminNotes !== '' ? $adminNotes : null, ':id' => $id]);

            $fetchStmt = $db->prepare("
                SELECT id, full_name, phone, email, city_village, city_village as village, taluka, district,
                       age_bracket, gender, availability, occupation, areas_of_interest,
                       message, message as motivation, status, ip_address, admin_notes, created_at, updated_at
                FROM volunteers WHERE id = :id LIMIT 1
            ");
            $fetchStmt->execute([':id' => $id]);
            $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
            if ($updated) $updated['id'] = (int)$updated['id'];

            Response::success($updated, 'स्वयंसेवक स्थिती अद्ययावत केली. (Volunteer status updated successfully.)', 200);
        } catch (PDOException $e) {
            error_log("Volunteer update failed: " . $e->getMessage());
            Response::error('Failed to update volunteer record.', 500);
        }
    }

    if ($method === 'DELETE') {
        $id = filter_var($query['id'] ?? ($payload['id'] ?? null), FILTER_VALIDATE_INT);
        if (!$id || $id <= 0) {
            Response::error('वैध स्वयंसेवक आयडी आवश्यक आहे. (Valid volunteer ID is required.)', 400);
        }

        try {
            $checkStmt = $db->prepare("SELECT id FROM volunteers WHERE id = :id LIMIT 1");
            $checkStmt->execute([':id' => $id]);
            if (!$checkStmt->fetch(PDO::FETCH_ASSOC)) {
                Response::error('स्वयंसेवक नोंद आढळली नाही. (Volunteer record not found.)', 404);
            }

            $delStmt = $db->prepare("DELETE FROM volunteers WHERE id = :id LIMIT 1");
            $delStmt->execute([':id' => $id]);
            Response::success(null, 'स्वयंसेवक नोंद यशस्वीरीत्या हटवली. (Volunteer deleted successfully.)', 200, ['deleted_id' => $id]);
        } catch (PDOException $e) {
            error_log("Volunteer deletion failed: " . $e->getMessage());
            Response::error('Failed to delete volunteer record.', 500);
        }
    }

    Response::error("Method {$method} not allowed for volunteers resource.", 405);
};
