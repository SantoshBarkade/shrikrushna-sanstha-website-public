<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Resource handler: officials
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

return [
    'table' => 'officials',
    'select_columns' => [
        'id', 'name_mr', 'name_en', 'role_mr', 'role_en', 'bio_mr', 'bio_en',
        'phone', 'image_url', 'display_order', 'published'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'delete_returns_id' => true,
    'casts' => [
        'display_order' => 'int',
        'published'     => 'int',
    ],
    'messages' => [
        'not_found'   => 'पदाधिकारी सापडले नाहीत. (Official not found.)',
        'id_required' => 'पदाधिकारी आयडी आवश्यक आहे. (Official ID is required.)',
        'created'     => 'पदाधिकारी यशस्वीरीत्या जोडले. (Official successfully created.)',
        'updated'     => 'पदाधिकारी अद्ययावत केले. (Official successfully updated.)',
        'deleted'     => 'पदाधिकारी यशस्वीरीत्या हटवले. (Official successfully deleted.)',
    ],
    'beforeCreate' => function (array $payload): array {
        $nameMr = trim((string)($payload['name_mr'] ?? ($payload['name'] ?? '')));
        $nameEn = Validate::optionalEnglishText($payload['name_en'] ?? ($payload['nameEn'] ?? null), 150, true);
        $roleMr = trim((string)($payload['role_mr'] ?? ($payload['role'] ?? '')));
        $roleEn = Validate::optionalEnglishText($payload['role_en'] ?? ($payload['roleEn'] ?? null), 150, true);
        $bioMr  = trim((string)($payload['bio_mr'] ?? ($payload['bio'] ?? '')));
        $bioEn  = Validate::optionalEnglishText($payload['bio_en'] ?? ($payload['bioEn'] ?? null), 0, false);
        $phone  = trim((string)($payload['phone'] ?? ''));
        $imgUrl = trim((string)($payload['image_url'] ?? ($payload['imageUrl'] ?? '')));
        $dispOrd = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : 0);
        $pub    = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;

        if (empty($nameMr)) {
            Response::error('पदाधिकाऱ्याचे नाव (मराठी) आवश्यक आहे. (Official Marathi name is required.)', 400);
        }
        if (mb_strlen($nameMr, 'UTF-8') > 150) {
            Response::error('नाव १५० अक्षरांपेक्षा लहान असावे. (Name must be <= 150 characters.)', 400);
        }

        if (empty($roleMr)) {
            Response::error('पद / भूमिका (मराठी) आवश्यक आहे. (Official Marathi role is required.)', 400);
        }
        if (mb_strlen($roleMr, 'UTF-8') > 150) {
            Response::error('पद १५० अक्षरांपेक्षा लहान असावे. (Role must be <= 150 characters.)', 400);
        }

        if (!empty($phone) && mb_strlen($phone, 'UTF-8') > 50) {
            Response::error('Phone number must be <= 50 characters.', 400);
        }

        if (empty($imgUrl) || !Validate::imageUrl($imgUrl)) {
            Response::error('वैध HTTPS फोटो लिंक आवश्यक आहे. (Valid HTTPS image URL is required.)', 400);
        }

        $id = trim((string)($payload['id'] ?? ''));
        if (!empty($id)) {
            if (!preg_match('/^[a-zA-Z0-9_\-]{2,64}$/', $id)) {
                Response::error('Invalid ID format.', 400);
            }
        } else {
            $id = 'off-' . substr(bin2hex(random_bytes(6)), 0, 10);
        }

        return [
            'id'            => $id,
            'name_mr'       => $nameMr,
            'name_en'       => $nameEn,
            'role_mr'       => $roleMr,
            'role_en'       => $roleEn,
            'bio_mr'        => !empty($bioMr) ? $bioMr : null,
            'bio_en'        => !empty($bioEn) ? $bioEn : null,
            'phone'         => !empty($phone) ? $phone : null,
            'image_url'     => $imgUrl,
            'display_order' => $dispOrd,
            'published'     => $pub,
        ];
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $nameMr = isset($payload['name_mr']) ? trim((string)$payload['name_mr']) : (isset($payload['name']) ? trim((string)$payload['name']) : $existing['name_mr']);
        $nameEn = array_key_exists('name_en', $payload) || array_key_exists('nameEn', $payload)
            ? Validate::optionalEnglishText($payload['name_en'] ?? ($payload['nameEn'] ?? null), 150, true)
            : $existing['name_en'];
        $roleMr = isset($payload['role_mr']) ? trim((string)$payload['role_mr']) : (isset($payload['role']) ? trim((string)$payload['role']) : $existing['role_mr']);
        $roleEn = array_key_exists('role_en', $payload) || array_key_exists('roleEn', $payload)
            ? Validate::optionalEnglishText($payload['role_en'] ?? ($payload['roleEn'] ?? null), 150, true)
            : $existing['role_en'];
        $bioMr  = array_key_exists('bio_mr', $payload) ? trim((string)$payload['bio_mr']) : (array_key_exists('bio', $payload) ? trim((string)$payload['bio']) : $existing['bio_mr']);
        $bioEn  = array_key_exists('bio_en', $payload) || array_key_exists('bioEn', $payload)
            ? Validate::optionalEnglishText($payload['bio_en'] ?? ($payload['bioEn'] ?? null), 0, false)
            : $existing['bio_en'];
        $phone  = array_key_exists('phone', $payload) ? trim((string)$payload['phone']) : $existing['phone'];
        $imgUrl = isset($payload['image_url']) ? trim((string)$payload['image_url']) : (isset($payload['imageUrl']) ? trim((string)$payload['imageUrl']) : $existing['image_url']);
        $dispOrd= isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : (int)$existing['display_order']);
        $pub    = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];

        if (empty($nameMr)) {
            Response::error('पदाधिकाऱ्याचे नाव (मराठी) आवश्यक आहे. (Official Marathi name is required.)', 400);
        }
        if (mb_strlen($nameMr, 'UTF-8') > 150) {
            Response::error('नाव १५० अक्षरांपेक्षा लहान असावे. (Name must be <= 150 characters.)', 400);
        }

        if (empty($roleMr)) {
            Response::error('पद / भूमिका (मराठी) आवश्यक आहे. (Official Marathi role is required.)', 400);
        }
        if (mb_strlen($roleMr, 'UTF-8') > 150) {
            Response::error('पद १५० अक्षरांपेक्षा लहान असावे. (Role must be <= 150 characters.)', 400);
        }

        if (!empty($phone) && mb_strlen($phone, 'UTF-8') > 50) {
            Response::error('Phone number must be <= 50 characters.', 400);
        }

        if (empty($imgUrl) || !Validate::imageUrl($imgUrl)) {
            Response::error('वैध HTTPS फोटो लिंक आवश्यक आहे. (Valid HTTPS image URL is required.)', 400);
        }

        return [
            'name_mr'       => $nameMr,
            'name_en'       => $nameEn,
            'role_mr'       => $roleMr,
            'role_en'       => $roleEn,
            'bio_mr'        => !empty($bioMr) ? $bioMr : null,
            'bio_en'        => !empty($bioEn) ? $bioEn : null,
            'phone'         => !empty($phone) ? $phone : null,
            'image_url'     => $imgUrl,
            'display_order' => $dispOrd,
            'published'     => $pub,
        ];
    }
];
