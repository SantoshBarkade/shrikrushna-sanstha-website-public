<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Resource handler: albums (alias: gallery_albums)
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

return [
    'table' => 'gallery_albums',
    'select_columns' => [
        'id', 'title_mr', 'title_en', 'description_mr', 'description_en', 'category',
        'cover_image_url', 'event_date', 'display_mode', 'display_order', 'published'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'delete_returns_id' => true,
    'casts' => [
        'display_order' => 'int',
        'published'     => 'int',
    ],
    'messages' => [
        'not_found'   => 'अल्बम सापडला नाही. (Album not found.)',
        'id_required' => 'अल्बम आयडी आवश्यक आहे. (Album ID is required.)',
        'created'     => 'अल्बम यशस्वीरीत्या तयार केला. (Album created successfully.)',
        'updated'     => 'अल्बम यशस्वीरीत्या अद्ययावत केला. (Album updated successfully.)',
        'deleted'     => 'अल्बम यशस्वीरीत्या हटवला. (Album successfully deleted.)',
    ],
    'beforeCreate' => function (array $payload): array {
        $titleMr = trim((string)($payload['title_mr'] ?? ($payload['title'] ?? '')));
        $titleEn = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $descMr  = trim((string)($payload['description_mr'] ?? ($payload['description'] ?? '')));
        $descEn  = Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, false);
        $cat     = trim((string)($payload['category'] ?? 'इतर'));
        $covUrl  = trim((string)($payload['cover_image_url'] ?? ($payload['coverImageUrl'] ?? '')));
        $evDate  = trim((string)($payload['event_date'] ?? ($payload['eventDate'] ?? '')));
        $dispMode= strtolower(trim((string)($payload['display_mode'] ?? ($payload['displayMode'] ?? 'grid'))));
        $dispOrd = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : 0);
        $pub     = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;

        if (empty($titleMr)) {
            Response::error('अल्बम शीर्षक (मराठी) आवश्यक आहे. (Album Marathi title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे.', 400);
        }

        if (!in_array($dispMode, ['grid', 'carousel'], true)) {
            $dispMode = 'grid';
        }

        if (!empty($covUrl) && !Validate::imageUrl($covUrl)) {
            Response::error('वैध HTTPS किंवा सर्व्हर कव्हर फोटो लिंक आवश्यक आहे. Base64 समर्थित नाही.', 400);
        }

        $newId = trim((string)($payload['id'] ?? ''));
        if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{2,64}$/', $newId)) {
            $newId = 'alb-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
        }

        return [
            'id'              => $newId,
            'title_mr'        => $titleMr,
            'title_en'        => $titleEn,
            'description_mr'  => !empty($descMr) ? $descMr : null,
            'description_en'  => !empty($descEn) ? $descEn : null,
            'category'        => mb_substr($cat, 0, 100, 'UTF-8'),
            'cover_image_url' => !empty($covUrl) ? mb_substr($covUrl, 0, 500, 'UTF-8') : null,
            'event_date'      => !empty($evDate) ? $evDate : null,
            'display_mode'    => $dispMode,
            'display_order'   => $dispOrd,
            'published'       => $pub,
        ];
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $titleMr = isset($payload['title_mr']) ? trim((string)$payload['title_mr']) : (isset($payload['title']) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $descMr  = array_key_exists('description_mr', $payload) ? trim((string)$payload['description_mr']) : (array_key_exists('description', $payload) ? trim((string)$payload['description']) : $existing['description_mr']);
        $descEn  = array_key_exists('description_en', $payload) || array_key_exists('descriptionEn', $payload)
            ? Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, false)
            : $existing['description_en'];
        $cat     = isset($payload['category']) ? trim((string)$payload['category']) : $existing['category'];
        $covUrl  = array_key_exists('cover_image_url', $payload)
            ? trim((string)($payload['cover_image_url'] ?? ''))
            : (array_key_exists('coverImageUrl', $payload)
                ? trim((string)($payload['coverImageUrl'] ?? ''))
                : ($existing['cover_image_url'] ?? ''));
        $evDate  = array_key_exists('event_date', $payload) ? trim((string)$payload['event_date']) : (array_key_exists('eventDate', $payload) ? trim((string)$payload['eventDate']) : $existing['event_date']);
        $dispMode= isset($payload['display_mode']) ? strtolower(trim((string)$payload['display_mode'])) : (isset($payload['displayMode']) ? strtolower(trim((string)$payload['displayMode'])) : $existing['display_mode']);
        $dispOrdRaw = $payload['display_order'] ?? ($payload['displayOrder'] ?? $existing['display_order']);
        if (Validate::nonNegativeInt($dispOrdRaw) === null) {
            Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
        }
        $dispOrd = (int)$dispOrdRaw;
        $pub     = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];

        if (empty($titleMr)) {
            Response::error('अल्बम शीर्षक (मराठी) आवश्यक आहे. (Album Marathi title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे.', 400);
        }
        if (!empty($evDate) && !Validate::dateYmd($evDate)) {
            Response::error('अवैध कार्यक्रम तारीख स्वरूप (YYYY-MM-DD आवश्यक). (Invalid event date format.)', 400);
        }

        if (!in_array($dispMode, ['grid', 'carousel'], true)) {
            $dispMode = 'grid';
        }

        if (!empty($covUrl) && !Validate::imageUrl($covUrl)) {
            Response::error('वैध HTTPS किंवा सर्व्हर कव्हर फोटो लिंक आवश्यक आहे. Base64 समर्थित नाही.', 400);
        }

        return [
            'title_mr'        => $titleMr,
            'title_en'        => $titleEn,
            'description_mr'  => !empty($descMr) ? $descMr : null,
            'description_en'  => !empty($descEn) ? $descEn : null,
            'category'        => mb_substr($cat, 0, 100, 'UTF-8'),
            'cover_image_url' => !empty($covUrl) ? mb_substr($covUrl, 0, 500, 'UTF-8') : null,
            'event_date'      => !empty($evDate) ? $evDate : null,
            'display_mode'    => $dispMode,
            'display_order'   => $dispOrd,
            'published'       => $pub,
        ];
    }
];
