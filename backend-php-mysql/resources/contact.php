<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Institutional Contact Info Resource Handler (Single-record model)
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query): void {
    if ($method === 'GET') {
        try {
            $stmt = $db->query("
                SELECT id, reg_no_mr, reg_no_en, secretary_name_mr, secretary_name_en,
                       phone, email, address_mr, address_en, taluka_mr, taluka_en,
                       district_mr, district_en, visiting_hours_mr, visiting_hours_en,
                       map_embed_url, legal_80g_no, legal_12a_no, darpan_id
                FROM contact_info 
                WHERE id = 1 
                LIMIT 1
            ");
            $data = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$data) {
                // Ensure default fallback row exists in MySQL strict mode
                $db->exec("INSERT INTO contact_info (id, address_mr, address_en) VALUES (1, '', '')");
                $data = $db->query("
                    SELECT id, reg_no_mr, reg_no_en, secretary_name_mr, secretary_name_en,
                           phone, email, address_mr, address_en, taluka_mr, taluka_en,
                           district_mr, district_en, visiting_hours_mr, visiting_hours_en,
                           map_embed_url, legal_80g_no, legal_12a_no, darpan_id
                    FROM contact_info 
                    WHERE id = 1 
                    LIMIT 1
                ")->fetch(PDO::FETCH_ASSOC);
            }

            Response::success($data, null, 200, ['isAdminPreview' => $isAdmin]);
        } catch (PDOException $e) {
            error_log("Contact GET error: " . $e->getMessage());
            Response::error('Failed to retrieve contact info.', 500);
        }
    }

    if ($method === 'PUT') {
        if (!$isAdmin) {
            authenticateAdmin($db);
        }

        try {
            // Check existing row
            $chk = $db->query("SELECT id FROM contact_info WHERE id = 1 LIMIT 1")->fetch(PDO::FETCH_ASSOC);
            if (!$chk) {
                $db->exec("INSERT INTO contact_info (id, address_mr, address_en) VALUES (1, '', '')");
            }

            $allowedCols = [
                'reg_no_mr', 'reg_no_en', 'secretary_name_mr', 'secretary_name_en',
                'phone', 'email', 'address_mr', 'address_en', 'taluka_mr', 'taluka_en',
                'district_mr', 'district_en', 'visiting_hours_mr', 'visiting_hours_en',
                'map_embed_url', 'legal_80g_no', 'legal_12a_no', 'darpan_id'
            ];

            if (array_key_exists('phone', $payload)) {
                $phoneVal = trim((string)($payload['phone'] ?? ''));
                if (!Validate::phone($phoneVal)) {
                    Response::error('कृपया वैध संपर्क क्रमांक प्रविष्ट करा (७ ते १५ अंक). (Please enter a valid phone number with 7 to 15 digits.)', 400);
                }
            }
            if (array_key_exists('email', $payload)) {
                $emailVal = trim((string)($payload['email'] ?? ''));
                if (!Validate::email($emailVal)) {
                    Response::error('कृपया वैध ईमेल पत्ता प्रविष्ट करा. (Please enter a valid email address.)', 400);
                }
            }
            if (array_key_exists('address_mr', $payload)) {
                $addrMr = trim((string)($payload['address_mr'] ?? ''));
                if ($addrMr === '' || mb_strlen($addrMr, 'UTF-8') > 500) {
                    Response::error('पत्ता (मराठी) आवश्यक आहे आणि ५०० अक्षरांपेक्षा लहान असावा. (Marathi address is required <= 500 chars.)', 400);
                }
            }

            // Validation for map_embed_url
            if (array_key_exists('map_embed_url', $payload)) {
                $rawMap = trim((string)$payload['map_embed_url']);
                if ($rawMap !== '') {
                    if (str_contains($rawMap, '<') || str_contains($rawMap, '>')) {
                        Response::error('कृपया केवळ नकाशा URL प्रविष्ट करा, पूर्ण iframe कोड नाही. (Please enter only the map embed URL, not the full iframe HTML.)', 400);
                    }
                    if (strlen($rawMap) > 500) {
                        Response::error('मॅप लिंक ५०० अक्षरांपेक्षा कमी असावी. (Map URL must be under 500 characters.)', 400);
                    }
                    $parsed = parse_url($rawMap);
                    $scheme = strtolower($parsed['scheme'] ?? '');
                    $host = strtolower($parsed['host'] ?? '');
                    $path = $parsed['path'] ?? '';
                    if ($scheme !== 'https' || ($host !== 'www.google.com' && $host !== 'maps.google.com') || !str_starts_with($path, '/maps/embed')) {
                        Response::error('अवैध गुगल मॅप एम्बेड लिंक. कृपया https://www.google.com/maps/embed किंवा maps.google.com/maps/embed ने सुरू होणारी लिंक वापरा. (Invalid Google Maps embed URL. Must be an https URL on www.google.com or maps.google.com starting with /maps/embed.)', 400);
                    }
                }
            }

            // Validation for legal accreditation IDs
            $legalCols = ['legal_80g_no', 'legal_12a_no', 'darpan_id'];
            foreach ($legalCols as $colName) {
                if (array_key_exists($colName, $payload)) {
                    $lVal = trim((string)$payload[$colName]);
                    if ($lVal !== '') {
                        if (strlen($lVal) > 100) {
                            Response::error("{$colName} कमाल १०० अक्षरांपर्यंत असावे. (Maximum 100 characters allowed.)", 400);
                        }
                        if (!preg_match('/^[a-zA-Z0-9\s\/\-\.]*$/', $lVal)) {
                            Response::error("{$colName} मध्ये केवळ अक्षरे, अंक, जागा आणि / - . चिन्हे अनुज्ञेय आहेत. (Only letters, digits, spaces, and / - . are allowed.)", 400);
                        }
                    }
                }
            }

            $updates = [];
            $params = [':id' => 1];

            foreach ($allowedCols as $col) {
                if (array_key_exists($col, $payload)) {
                    $val = trim((string)$payload[$col]);
                    // Address fields are NOT NULL
                    if (($col === 'address_mr' || $col === 'address_en') && $val === '') {
                        $val = '';
                    }
                    $updates[] = "{$col} = :{$col}";
                    $params[":{$col}"] = $val;
                }
            }

            if (!empty($updates)) {
                $sql = "UPDATE contact_info SET " . implode(', ', $updates) . " WHERE id = :id";
                $upStmt = $db->prepare($sql);
                $upStmt->execute($params);
            }

            $updated = $db->query("
                SELECT id, reg_no_mr, reg_no_en, secretary_name_mr, secretary_name_en,
                       phone, email, address_mr, address_en, taluka_mr, taluka_en,
                       district_mr, district_en, visiting_hours_mr, visiting_hours_en,
                       map_embed_url, legal_80g_no, legal_12a_no, darpan_id
                FROM contact_info 
                WHERE id = 1 
                LIMIT 1
            ")->fetch(PDO::FETCH_ASSOC);

            Response::success($updated, 'संपर्क माहिती अद्ययावत केली. (Contact info updated successfully.)', 200);
        } catch (PDOException $e) {
            error_log("Contact PUT error: " . $e->getMessage());
            Response::error('Failed to update contact info.', 500);
        }
    }

    Response::error("Method {$method} not allowed for contact resource.", 405);
};
