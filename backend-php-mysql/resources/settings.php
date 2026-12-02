<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Site Settings Resource Handler (Key-Value configuration model)
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query): void {
    if ($method === 'GET') {
        try {
            $key = trim((string)($query['key'] ?? ($query['id'] ?? '')));
            if (!empty($key)) {
                $stmt = $db->prepare("
                    SELECT key_name, category, value_mr, value_en, description, updated_at 
                    FROM site_settings 
                    WHERE key_name = ?
                    LIMIT 1
                ");
                $stmt->execute([$key]);
                $data = $stmt->fetch(PDO::FETCH_ASSOC);
                if (!$data) {
                    Response::error('Setting not found.', 404);
                }
            } else {
                $stmt = $db->query("
                    SELECT key_name, category, value_mr, value_en, description, updated_at 
                    FROM site_settings 
                    ORDER BY category, key_name
                ");
                $data = $stmt->fetchAll(PDO::FETCH_ASSOC);
            }

            Response::success($data, null, 200, ['isAdminPreview' => $isAdmin]);
        } catch (PDOException $e) {
            error_log("Settings GET error: " . $e->getMessage());
            Response::error('Failed to retrieve site settings.', 500);
        }
    }

    if ($method === 'PUT') {
        if (!$isAdmin) {
            authenticateAdmin($db);
        }

        $key = trim((string)($query['key'] ?? ($query['id'] ?? ($payload['key_name'] ?? ''))));
        if (empty($key)) {
            Response::error('सेटिंग की आवश्यक आहे. (Setting key is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT * FROM site_settings WHERE key_name = ? LIMIT 1");
            $chkStmt->execute([$key]);
            $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing) {
                Response::error('सेटिंग आढळली नाही. (Setting not found.)', 404);
            }

            // Validation for social URL keys
            $socialKeys = ['social_facebook_url', 'social_youtube_url', 'social_instagram_url'];
            if (in_array($key, $socialKeys, true)) {
                $candidates = [];
                if (array_key_exists('value_mr', $payload)) $candidates[] = trim((string)$payload['value_mr']);
                if (array_key_exists('value_en', $payload)) $candidates[] = trim((string)$payload['value_en']);

                foreach ($candidates as $cand) {
                    if ($cand !== '') {
                        if (strlen($cand) > 300) {
                            Response::error('सोशल मीडिया लिंक कमाल ३०० अक्षरांपर्यंत असावी. (Social URL must be under 300 characters.)', 400);
                        }
                        if (str_contains($cand, '<') || str_contains($cand, '>')) {
                            Response::error('कृपया केवळ वैध URL प्रविष्ट करा. (Please provide a clean URL without tags.)', 400);
                        }
                        $parsed = parse_url($cand);
                        $scheme = strtolower($parsed['scheme'] ?? '');
                        if ($scheme !== 'https' || !filter_var($cand, FILTER_VALIDATE_URL)) {
                            Response::error('कृपया वैध https:// सोशल मीडिया लिंक प्रविष्ट करा. (Please enter a valid https:// URL.)', 400);
                        }
                    }
                }
            }

            $updates = [];
            $params = [':key' => $key];

            if (array_key_exists('value_mr', $payload)) {
                $updates[] = "value_mr = :val_mr";
                $params[':val_mr'] = trim((string)$payload['value_mr']);
            }
            if (array_key_exists('value_en', $payload)) {
                $updates[] = "value_en = :val_en";
                $params[':val_en'] = trim((string)$payload['value_en']);
            }
            if (array_key_exists('description', $payload)) {
                $updates[] = "description = :desc";
                $params[':desc'] = trim((string)$payload['description']);
            }
            if (array_key_exists('category', $payload)) {
                $updates[] = "category = :cat";
                $params[':cat'] = trim((string)$payload['category']);
            }

            if (!empty($updates)) {
                $sql = "UPDATE site_settings SET " . implode(', ', $updates) . " WHERE key_name = :key";
                $upStmt = $db->prepare($sql);
                $upStmt->execute($params);
            }

            $fetchStmt = $db->prepare("
                SELECT key_name, category, value_mr, value_en, description, updated_at 
                FROM site_settings 
                WHERE key_name = ?
            ");
            $fetchStmt->execute([$key]);
            $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);

            Response::success($updated, 'सेटिंग्ज यशस्वीरीत्या अद्ययावत केली. (Setting updated successfully.)', 200);
        } catch (PDOException $e) {
            error_log("Settings PUT error: " . $e->getMessage());
            Response::error('Failed to update setting.', 500);
        }
    }

    Response::error("Method {$method} not allowed for settings resource.", 405);
};
