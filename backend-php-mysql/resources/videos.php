<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Resource handler: videos
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

return [
    'table' => 'videos',
    'select_columns' => [
        'id', 'title_mr', 'title_en', 'description_mr', 'description_en', 'category',
        'duration_seconds', 'duration_formatted', 'duration_formatted_en',
        'thumbnail_url', 'video_url', 'publish_date', 'related_activity_title',
        'display_order', 'published', 'featured'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'casts' => [
        'duration_seconds' => 'int',
        'display_order'    => 'int',
        'published'        => 'int',
        'featured'         => 'int',
    ],
    'messages' => [
        'not_found'   => 'व्हिडिओ सापडला नाही. (Video not found.)',
        'id_required' => 'व्हिडिओ आयडी आवश्यक आहे. (Video ID is required.)',
        'created'     => 'व्हिडिओ यशस्वीरीत्या जतन केला. (Video successfully created.)',
        'updated'     => 'व्हिडिओ यशस्वीरीत्या अद्ययावत केला. (Video updated successfully.)',
        'deleted'     => 'व्हिडिओ यशस्वीरीत्या हटवला. (Video successfully deleted.)',
    ],
    'beforeCreate' => function (array $payload): array {
        $titleMr = trim((string)($payload['title_mr'] ?? ($payload['title'] ?? '')));
        $titleEn = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $descMr  = trim((string)($payload['description_mr'] ?? ($payload['description'] ?? '')));
        $descEn  = Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, true);
        $cat     = trim((string)($payload['category'] ?? 'शिक्षण'));
        $vUrl    = trim((string)($payload['video_url'] ?? ($payload['videoUrl'] ?? '')));
        $tUrl    = trim((string)($payload['thumbnail_url'] ?? ($payload['thumbnailUrl'] ?? '')));
        $pDate   = trim((string)($payload['publish_date'] ?? ($payload['date'] ?? date('Y-m-d'))));
        $relAct  = trim((string)($payload['related_activity_title'] ?? ($payload['relatedActivityTitle'] ?? '')));
        $durSec  = isset($payload['duration_seconds']) ? (int)$payload['duration_seconds'] : (isset($payload['durationSeconds']) ? (int)$payload['durationSeconds'] : 180);
        if ($durSec < 0) {
            Response::error('व्हिडिओ कालावधी ० किंवा त्यापेक्षा मोठा असावा. (Video duration cannot be negative.)', 400);
        }
        $durFmt  = trim((string)($payload['duration_formatted'] ?? ($payload['durationFormatted'] ?? '०३:००')));
        $durFmtEn= Validate::optionalEnglishText($payload['duration_formatted_en'] ?? ($payload['durationFormattedEn'] ?? null), 32, true);
        $dispOrdRaw = $payload['display_order'] ?? ($payload['displayOrder'] ?? 0);
        if (Validate::nonNegativeInt($dispOrdRaw) === null) {
            Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
        }
        $dispOrd = (int)$dispOrdRaw;
        $pub     = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;
        $feat    = isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : 0;

        if (empty($titleMr)) {
            Response::error('व्हिडिओ शीर्षक (मराठी) आवश्यक आहे. (Marathi title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($descMr)) {
            Response::error('व्हिडिओ माहिती (मराठी) आवश्यक आहे. (Marathi description is required.)', 400);
        }

        $vCheck = Validate::videoUrl($vUrl);
        if (!$vCheck['isValid']) {
            Response::error($vCheck['error'], 400);
        }

        if (!empty($tUrl)) {
            if (!Validate::thumbnailUrl($tUrl)) {
                Response::error('वैध HTTPS कव्हर फोटो लिंक आवश्यक आहे. (Valid HTTPS cover image URL <= 500 chars is required.)', 400);
            }
            $tUrl = mb_substr($tUrl, 0, 500, 'UTF-8');
        } else {
            $tUrl = null;
        }

        $newId = trim((string)($payload['id'] ?? ''));
        if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{3,64}$/', $newId)) {
            $newId = 'vid-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
        }

        return [
            'id'                     => $newId,
            'title_mr'               => $titleMr,
            'title_en'               => $titleEn,
            'description_mr'         => $descMr,
            'description_en'         => $descEn,
            'category'               => mb_substr($cat, 0, 100, 'UTF-8'),
            'duration_seconds'       => $durSec,
            'duration_formatted'     => mb_substr($durFmt, 0, 32, 'UTF-8'),
            'duration_formatted_en'  => mb_substr($durFmtEn, 0, 32, 'UTF-8'),
            'thumbnail_url'          => $tUrl,
            'video_url'              => mb_substr($vUrl, 0, 500, 'UTF-8'),
            'publish_date'           => mb_substr($pDate, 0, 50, 'UTF-8'),
            'related_activity_title' => !empty($relAct) ? mb_substr($relAct, 0, 255, 'UTF-8') : null,
            'display_order'          => $dispOrd,
            'published'              => $pub,
            'featured'               => $feat,
        ];
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $titleMr = isset($payload['title_mr']) ? trim((string)$payload['title_mr']) : (isset($payload['title']) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $descMr  = isset($payload['description_mr']) ? trim((string)$payload['description_mr']) : (isset($payload['description']) ? trim((string)$payload['description']) : $existing['description_mr']);
        $descEn  = array_key_exists('description_en', $payload) || array_key_exists('descriptionEn', $payload)
            ? Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, true)
            : $existing['description_en'];
        $cat     = isset($payload['category']) ? trim((string)$payload['category']) : $existing['category'];
        $vUrl    = isset($payload['video_url']) ? trim((string)$payload['video_url']) : (isset($payload['videoUrl']) ? trim((string)$payload['videoUrl']) : $existing['video_url']);
        $tUrl    = array_key_exists('thumbnail_url', $payload)
            ? trim((string)($payload['thumbnail_url'] ?? ''))
            : (array_key_exists('thumbnailUrl', $payload)
                ? trim((string)($payload['thumbnailUrl'] ?? ''))
                : ($existing['thumbnail_url'] ?? ''));
        $pDate   = isset($payload['publish_date']) ? trim((string)$payload['publish_date']) : (isset($payload['date']) ? trim((string)$payload['date']) : $existing['publish_date']);
        $relAct  = array_key_exists('related_activity_title', $payload) ? trim((string)$payload['related_activity_title']) : (array_key_exists('relatedActivityTitle', $payload) ? trim((string)$payload['relatedActivityTitle']) : $existing['related_activity_title']);
        $durSec  = isset($payload['duration_seconds']) ? (int)$payload['duration_seconds'] : (isset($payload['durationSeconds']) ? (int)$payload['durationSeconds'] : (int)$existing['duration_seconds']);
        if ($durSec < 0) {
            Response::error('व्हिडिओ कालावधी ० किंवा त्यापेक्षा मोठा असावा. (Video duration cannot be negative.)', 400);
        }
        $durFmt  = isset($payload['duration_formatted']) ? trim((string)$payload['duration_formatted']) : (isset($payload['durationFormatted']) ? trim((string)$payload['durationFormatted']) : $existing['duration_formatted']);
        $durFmtEn= array_key_exists('duration_formatted_en', $payload) || array_key_exists('durationFormattedEn', $payload)
            ? Validate::optionalEnglishText($payload['duration_formatted_en'] ?? ($payload['durationFormattedEn'] ?? null), 32, true)
            : $existing['duration_formatted_en'];
        $dispOrdRaw = $payload['display_order'] ?? ($payload['displayOrder'] ?? $existing['display_order']);
        if (Validate::nonNegativeInt($dispOrdRaw) === null) {
            Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
        }
        $dispOrd = (int)$dispOrdRaw;
        $pub     = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];
        $feat    = isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : (int)$existing['featured'];

        if (empty($titleMr)) {
            Response::error('व्हिडिओ शीर्षक (मराठी) आवश्यक आहे. (Marathi title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($descMr)) {
            Response::error('व्हिडिओ माहिती (मराठी) आवश्यक आहे. (Marathi description is required.)', 400);
        }

        $vCheck = Validate::videoUrl($vUrl);
        if (!$vCheck['isValid']) {
            Response::error($vCheck['error'], 400);
        }

        if (!empty($tUrl)) {
            if (!Validate::thumbnailUrl($tUrl)) {
                Response::error('वैध HTTPS कव्हर फोटो लिंक आवश्यक आहे. (Valid HTTPS cover image URL <= 500 chars is required.)', 400);
            }
            $tUrl = mb_substr($tUrl, 0, 500, 'UTF-8');
        } else {
            $tUrl = null;
        }

        return [
            'title_mr'               => $titleMr,
            'title_en'               => $titleEn,
            'description_mr'         => $descMr,
            'description_en'         => $descEn,
            'category'               => mb_substr($cat, 0, 100, 'UTF-8'),
            'duration_seconds'       => $durSec,
            'duration_formatted'     => mb_substr($durFmt, 0, 32, 'UTF-8'),
            'duration_formatted_en'  => mb_substr($durFmtEn, 0, 32, 'UTF-8'),
            'thumbnail_url'          => $tUrl,
            'video_url'              => mb_substr($vUrl, 0, 500, 'UTF-8'),
            'publish_date'           => mb_substr($pDate, 0, 50, 'UTF-8'),
            'related_activity_title' => !empty($relAct) ? mb_substr($relAct, 0, 255, 'UTF-8') : null,
            'display_order'          => $dispOrd,
            'published'              => $pub,
            'featured'               => $feat,
        ];
    }
];
