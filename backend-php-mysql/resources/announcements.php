<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Resource configuration and handlers for Announcements
 */

return [
    'table' => 'announcements',
    'select_columns' => [
        'id', 'title_mr', 'title_en', 'event_date_mr', 'event_date_en',
        'is_upcoming', 'category', 'summary_mr', 'summary_en',
        'content_mr', 'content_en', 'cover_image_url',
        'display_order', 'published'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'casts' => [
        'is_upcoming' => 'int',
        'display_order' => 'int',
        'published' => 'int'
    ],
    'messages' => [
        'not_found'   => 'बातम्या / कार्यक्रम सापडला नाही. (Announcement not found.)',
        'created'     => 'बातम्या / कार्यक्रम यशस्वीरीत्या जतन केला. (Announcement successfully created.)',
        'updated'     => 'बातम्या / कार्यक्रम अद्ययावत केला. (Announcement successfully updated.)',
        'deleted'     => 'बातम्या / कार्यक्रम यशस्वीरीत्या हटवला. (Announcement successfully deleted.)',
        'id_required' => 'बातम्या / कार्यक्रम आयडी आवश्यक आहे. (Announcement ID is required.)',
    ],
    'beforeCreate' => function (array $payload): array {
        $titleMr = trim((string)($payload['title_mr'] ?? ($payload['title'] ?? '')));
        $titleEn = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $summaryMr = trim((string)($payload['summary_mr'] ?? ($payload['summary'] ?? '')));
        $summaryEn = Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true);
        $contentMr = trim((string)($payload['content_mr'] ?? ($payload['content'] ?? '')));
        $contentEn = Validate::optionalEnglishText($payload['content_en'] ?? ($payload['contentEn'] ?? null), 0, true);
        $category = trim((string)($payload['category'] ?? 'शिक्षण'));
        $eventDateMr = trim((string)($payload['event_date_mr'] ?? ($payload['date'] ?? '')));
        $eventDateEn = Validate::optionalEnglishText($payload['event_date_en'] ?? ($payload['dateEn'] ?? null), 50, true);
        $isUpcoming = isset($payload['is_upcoming']) ? ((bool)$payload['is_upcoming'] ? 1 : 0) : (isset($payload['isUpcoming']) ? ((bool)$payload['isUpcoming'] ? 1 : 0) : 1);
        $coverUrl = trim((string)($payload['cover_image_url'] ?? ($payload['coverImageUrl'] ?? '')));
        $dispOrd = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : 0);
        $pub = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;

        if (empty($titleMr)) {
            Response::error('बातम्या / कार्यक्रम शीर्षक (मराठी) आवश्यक आहे. (Marathi title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('बातम्या / कार्यक्रम सारांश (मराठी) आवश्यक आहे. (Marathi summary is required.)', 400);
        }

        if (empty($contentMr)) $contentMr = $summaryMr;
        if (empty($eventDateMr)) $eventDateMr = date('Y-m-d');

        if (!empty($coverUrl)) {
            if (!Validate::thumbnailUrl($coverUrl)) {
                Response::error('कव्हर फोटोसाठी वैध HTTPS लिंक आवश्यक आहे (कमाल ५०० अक्षरे). (Valid HTTPS cover URL <= 500 chars required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        $newId = trim((string)($payload['id'] ?? ''));
        if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{3,64}$/', $newId)) {
            $newId = 'ann-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
        }

        return [
            'id'              => $newId,
            'title_mr'        => $titleMr,
            'title_en'        => $titleEn,
            'event_date_mr'   => mb_substr($eventDateMr, 0, 50, 'UTF-8'),
            'event_date_en'   => mb_substr($eventDateEn, 0, 50, 'UTF-8'),
            'is_upcoming'     => $isUpcoming,
            'category'        => mb_substr($category, 0, 100, 'UTF-8'),
            'summary_mr'      => $summaryMr,
            'summary_en'      => $summaryEn,
            'content_mr'      => $contentMr,
            'content_en'      => $contentEn,
            'cover_image_url' => $coverUrl,
            'display_order'   => $dispOrd,
            'published'       => $pub,
        ];
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $titleMr = isset($payload['title_mr']) ? trim((string)$payload['title_mr']) : (isset($payload['title']) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $summaryMr = isset($payload['summary_mr']) ? trim((string)$payload['summary_mr']) : (isset($payload['summary']) ? trim((string)$payload['summary']) : $existing['summary_mr']);
        $summaryEn = array_key_exists('summary_en', $payload) || array_key_exists('summaryEn', $payload)
            ? Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true)
            : $existing['summary_en'];
        $contentMr = array_key_exists('content_mr', $payload) ? trim((string)$payload['content_mr']) : (array_key_exists('content', $payload) ? trim((string)$payload['content']) : $existing['content_mr']);
        $contentEn = array_key_exists('content_en', $payload) || array_key_exists('contentEn', $payload)
            ? Validate::optionalEnglishText($payload['content_en'] ?? ($payload['contentEn'] ?? null), 0, true)
            : $existing['content_en'];
        $category = isset($payload['category']) ? trim((string)$payload['category']) : $existing['category'];
        $eventDateMr = isset($payload['event_date_mr']) ? trim((string)$payload['event_date_mr']) : (isset($payload['date']) ? trim((string)$payload['date']) : $existing['event_date_mr']);
        $eventDateEn = array_key_exists('event_date_en', $payload) || array_key_exists('dateEn', $payload)
            ? Validate::optionalEnglishText($payload['event_date_en'] ?? ($payload['dateEn'] ?? null), 50, true)
            : $existing['event_date_en'];
        $isUpcoming = isset($payload['is_upcoming']) ? ((bool)$payload['is_upcoming'] ? 1 : 0) : (isset($payload['isUpcoming']) ? ((bool)$payload['isUpcoming'] ? 1 : 0) : (int)$existing['is_upcoming']);
        $coverUrl = isset($payload['cover_image_url']) ? trim((string)$payload['cover_image_url']) : (isset($payload['coverImageUrl']) ? trim((string)$payload['coverImageUrl']) : $existing['cover_image_url']);
        $dispOrd = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : (int)$existing['display_order']);
        $pub = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];

        if (empty($titleMr)) {
            Response::error('शीर्षक (मराठी) आवश्यक आहे. (Marathi title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('सारांश (मराठी) आवश्यक आहे. (Marathi summary is required.)', 400);
        }

        if (!empty($coverUrl)) {
            if (!Validate::thumbnailUrl($coverUrl)) {
                Response::error('कव्हर फोटोसाठी वैध HTTPS लिंक आवश्यक आहे. (Valid HTTPS cover URL required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        return [
            'title_mr'        => $titleMr,
            'title_en'        => $titleEn,
            'event_date_mr'   => mb_substr($eventDateMr, 0, 50, 'UTF-8'),
            'event_date_en'   => mb_substr($eventDateEn, 0, 50, 'UTF-8'),
            'is_upcoming'     => $isUpcoming,
            'category'        => mb_substr($category, 0, 100, 'UTF-8'),
            'summary_mr'      => $summaryMr,
            'summary_en'      => $summaryEn,
            'content_mr'      => $contentMr,
            'content_en'      => $contentEn,
            'cover_image_url' => $coverUrl,
            'display_order'   => $dispOrd,
            'published'       => $pub,
        ];
    },
];
