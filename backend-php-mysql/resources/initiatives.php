<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Resource configuration and handlers for Initiatives & Activities
 */

function saveInitiativePhotos(PDO $db, string $initId, array $photos): void {
    $delStmt = $db->prepare("DELETE FROM initiative_photos WHERE initiative_id = :id");
    $delStmt->execute([':id' => $initId]);

    $insStmt = $db->prepare("
        INSERT INTO initiative_photos (initiative_id, image_url, caption_mr, caption_en, display_order)
        VALUES (:init_id, :image_url, :caption_mr, :caption_en, :display_order)
    ");

    $order = 1;
    foreach ($photos as $p) {
        $pUrl = is_array($p) ? trim((string)($p['image_url'] ?? '')) : trim((string)$p);
        if (!empty($pUrl) && Validate::imageUrl($pUrl)) {
            $capMr = is_array($p) ? trim((string)($p['caption_mr'] ?? '')) : null;
            $capEn = is_array($p) ? trim((string)($p['caption_en'] ?? '')) : null;
            $pOrder = is_array($p) && isset($p['display_order']) ? (int)$p['display_order'] : $order++;
            $insStmt->execute([
                ':init_id'       => $initId,
                ':image_url'     => mb_substr($pUrl, 0, 500, 'UTF-8'),
                ':caption_mr'    => !empty($capMr) ? mb_substr($capMr, 0, 255, 'UTF-8') : null,
                ':caption_en'    => !empty($capEn) ? mb_substr($capEn, 0, 255, 'UTF-8') : null,
                ':display_order' => $pOrder,
            ]);
        }
    }
}

return [
    'table' => 'initiatives',
    'select_columns' => [
        'id', 'title_mr', 'title_en', 'category', 'activity_date',
        'location_mr', 'location_en', 'summary_mr', 'summary_en',
        'description_mr', 'description_en', 'image_url',
        'is_govt_scheme', 'published', 'featured', 'related_report_id',
        'tags', 'display_order', 'created_at', 'updated_at'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'casts' => [
        'is_govt_scheme' => 'int',
        'published'      => 'int',
        'featured'       => 'int',
        'display_order'  => 'int'
    ],
    'messages' => [
        'not_found'   => 'उपक्रम सापडला नाही. (Initiative not found.)',
        'id_required' => 'उपक्रम आयडी आवश्यक आहे. (Initiative ID is required.)',
        'created'     => 'उपक्रम यशस्वीरीत्या जतन केला. (Initiative successfully created.)',
        'updated'     => 'उपक्रम अद्ययावत केला. (Initiative successfully updated.)',
        'deleted'     => 'उपक्रम यशस्वीरीत्या हटवला. (Initiative successfully deleted.)',
    ],
    'afterFetch' => function (PDO $db, array $data, bool $isAdmin): array {
        if (empty($data)) return $data;
        $initIds = array_column($data, 'id');
        $placeholders = implode(',', array_fill(0, count($initIds), '?'));
        $photoStmt = $db->prepare("
            SELECT initiative_id, image_url, caption_mr, caption_en, display_order
            FROM initiative_photos
            WHERE initiative_id IN ({$placeholders})
            ORDER BY display_order ASC
        ");
        $photoStmt->execute($initIds);
        $photosByInit = [];
        while ($photo = $photoStmt->fetch(PDO::FETCH_ASSOC)) {
            $photosByInit[$photo['initiative_id']][] = $photo;
        }
        foreach ($data as &$init) {
            $init['photos'] = $photosByInit[$init['id']] ?? [];
        }
        unset($init);
        return $data;
    },
    'beforeCreate' => function (array $payload): array {
        $titleMr = trim((string)($payload['title_mr'] ?? ($payload['title'] ?? '')));
        $titleEn = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $cat = trim((string)($payload['category'] ?? 'शिक्षण'));
        $actDate = trim((string)($payload['activity_date'] ?? ($payload['date'] ?? '')));
        $locMr = trim((string)($payload['location_mr'] ?? ($payload['location'] ?? '')));
        $locEn = Validate::optionalEnglishText($payload['location_en'] ?? ($payload['locationEn'] ?? null), 255, true);
        $summaryMr = trim((string)($payload['summary_mr'] ?? ($payload['summary'] ?? '')));
        $summaryEn = Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true);
        $descMr = trim((string)($payload['description_mr'] ?? ($payload['description'] ?? '')));
        $descEn = Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, true);
        $imageUrl = trim((string)($payload['image_url'] ?? ($payload['imageUrl'] ?? '')));
        $isGovt = isset($payload['is_govt_scheme']) ? ((bool)$payload['is_govt_scheme'] ? 1 : 0) : (isset($payload['isGovernmentSchemeAwareness']) ? ((bool)$payload['isGovernmentSchemeAwareness'] ? 1 : 0) : 0);
        $pub = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;
        $feat = isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : 0;
        $relReport = trim((string)($payload['related_report_id'] ?? ($payload['relatedReportId'] ?? '')));
        $tags = $payload['tags'] ?? null;
        $dispOrdRaw = $payload['display_order'] ?? ($payload['displayOrder'] ?? 0);
        if (Validate::nonNegativeInt($dispOrdRaw) === null) {
            Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
        }
        $dispOrd = (int)$dispOrdRaw;
        $photos = $payload['photos'] ?? ($payload['images'] ?? []);
        if (is_array($photos)) {
            foreach ($photos as $p) {
                $pUrl = is_array($p) ? trim((string)($p['image_url'] ?? ($p['imageUrl'] ?? ''))) : trim((string)$p);
                if (!empty($pUrl) && !Validate::imageUrl($pUrl)) {
                    Response::error('उपक्रमाच्या अतिरिक्त फोटोसाठी वैध HTTPS इमेज लिंक किंवा अपलोड केलेला फोटो आवश्यक आहे. (Valid uploaded or HTTPS URL required for additional photos.)', 400);
                }
            }
        }

        if (empty($titleMr)) {
            Response::error('उपक्रमाचे नाव (मराठी) आवश्यक आहे. (Initiative title in Marathi is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('उपक्रम नाव २५५ अक्षरांपेक्षा कमी असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('उपक्रमाचा संक्षिप्त सारांश (मराठी) आवश्यक आहे. (Initiative summary in Marathi is required.)', 400);
        }

        if (empty($descMr)) $descMr = $summaryMr;
        if (empty($locMr)) $locMr = 'नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर';
        if (empty($actDate)) $actDate = date('Y-m-d');

        if (!empty($imageUrl)) {
            if (!Validate::imageUrl($imageUrl)) {
                Response::error('कव्हर फोटोसाठी वैध HTTPS इमेज URL किंवा सिस्टीम अपलोड पाथ आवश्यक आहे. (Valid HTTPS image URL <= 500 chars required.)', 400);
            }
            $imageUrl = mb_substr($imageUrl, 0, 500, 'UTF-8');
        } else {
            $imageUrl = null;
        }

        $newId = trim((string)($payload['id'] ?? ''));
        if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{3,64}$/', $newId)) {
            $newId = 'init-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
        }

        $tagsStr = is_array($tags) ? implode(', ', array_map('trim', $tags)) : (!empty($tags) ? trim((string)$tags) : null);
        $verifiedReportId = null;
        if (!empty($relReport)) {
            $verifiedReportId = $relReport;
        }

        return [
            'id'                => $newId,
            'title_mr'          => $titleMr,
            'title_en'          => $titleEn,
            'category'          => mb_substr($cat, 0, 100, 'UTF-8'),
            'activity_date'     => mb_substr($actDate, 0, 50, 'UTF-8'),
            'location_mr'       => mb_substr($locMr, 0, 255, 'UTF-8'),
            'location_en'       => mb_substr($locEn, 0, 255, 'UTF-8'),
            'summary_mr'        => $summaryMr,
            'summary_en'        => $summaryEn,
            'description_mr'    => $descMr,
            'description_en'    => $descEn,
            'image_url'         => $imageUrl,
            'is_govt_scheme'    => $isGovt,
            'published'         => $pub,
            'featured'          => $feat,
            'related_report_id' => $verifiedReportId,
            'tags'              => $tagsStr,
            'display_order'     => $dispOrd,
        ];
    },
    'afterCreate' => function (PDO $db, array $created, array $payload): array {
        $initId = $created['id'];
        $photos = $payload['photos'] ?? ($payload['images'] ?? []);
        if (is_array($photos) && !empty($photos)) {
            saveInitiativePhotos($db, $initId, $photos);
        }
        $photoStmt = $db->prepare("SELECT * FROM initiative_photos WHERE initiative_id = :id ORDER BY display_order ASC");
        $photoStmt->execute([':id' => $initId]);
        $created['photos'] = $photoStmt->fetchAll(PDO::FETCH_ASSOC);
        return $created;
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $titleMr  = isset($payload['title_mr']) ? trim((string)$payload['title_mr']) : (isset($payload['title']) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn  = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $cat      = isset($payload['category']) ? trim((string)$payload['category']) : $existing['category'];
        $actDate  = isset($payload['activity_date']) ? trim((string)$payload['activity_date']) : (isset($payload['date']) ? trim((string)$payload['date']) : $existing['activity_date']);
        $locMr    = isset($payload['location_mr']) ? trim((string)$payload['location_mr']) : (isset($payload['location']) ? trim((string)$payload['location']) : $existing['location_mr']);
        $locEn    = array_key_exists('location_en', $payload) || array_key_exists('locationEn', $payload)
            ? Validate::optionalEnglishText($payload['location_en'] ?? ($payload['locationEn'] ?? null), 255, true)
            : $existing['location_en'];
        $summaryMr= isset($payload['summary_mr']) ? trim((string)$payload['summary_mr']) : (isset($payload['summary']) ? trim((string)$payload['summary']) : $existing['summary_mr']);
        $summaryEn= array_key_exists('summary_en', $payload) || array_key_exists('summaryEn', $payload)
            ? Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true)
            : $existing['summary_en'];
        $descMr   = isset($payload['description_mr']) ? trim((string)$payload['description_mr']) : (isset($payload['description']) ? trim((string)$payload['description']) : $existing['description_mr']);
        $descEn   = array_key_exists('description_en', $payload) || array_key_exists('descriptionEn', $payload)
            ? Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, true)
            : $existing['description_en'];
        $imageUrl = array_key_exists('image_url', $payload)
            ? trim((string)($payload['image_url'] ?? ''))
            : (array_key_exists('imageUrl', $payload)
                ? trim((string)($payload['imageUrl'] ?? ''))
                : ($existing['image_url'] ?? ''));
        $isGovt   = isset($payload['is_govt_scheme']) ? ((bool)$payload['is_govt_scheme'] ? 1 : 0) : (isset($payload['isGovernmentSchemeAwareness']) ? ((bool)$payload['isGovernmentSchemeAwareness'] ? 1 : 0) : (int)$existing['is_govt_scheme']);
        $pub      = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];
        $feat     = isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : (int)$existing['featured'];
        $dispOrdRaw = $payload['display_order'] ?? ($payload['displayOrder'] ?? $existing['display_order']);
        if (Validate::nonNegativeInt($dispOrdRaw) === null) {
            Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
        }
        $dispOrd  = (int)$dispOrdRaw;

        if (isset($payload['photos']) || isset($payload['images'])) {
            $photosCheck = $payload['photos'] ?? ($payload['images'] ?? []);
            if (is_array($photosCheck)) {
                foreach ($photosCheck as $p) {
                    $pUrl = is_array($p) ? trim((string)($p['image_url'] ?? ($p['imageUrl'] ?? ''))) : trim((string)$p);
                    if (!empty($pUrl) && !Validate::imageUrl($pUrl)) {
                        Response::error('उपक्रमाच्या अतिरिक्त फोटोसाठी वैध HTTPS इमेज लिंक किंवा अपलोड केलेला फोटो आवश्यक आहे. (Valid uploaded or HTTPS URL required for additional photos.)', 400);
                    }
                }
            }
        }

        $relReport = array_key_exists('related_report_id', $payload) ? trim((string)$payload['related_report_id']) : (array_key_exists('relatedReportId', $payload) ? trim((string)$payload['relatedReportId']) : $existing['related_report_id']);
        $tags      = array_key_exists('tags', $payload) ? $payload['tags'] : $existing['tags'];

        if (empty($titleMr)) {
            Response::error('उपक्रमाचे नाव (मराठी) आवश्यक आहे. (Initiative title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('नाव २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('उपक्रमाचा संक्षिप्त सारांश आवश्यक आहे. (Summary is required.)', 400);
        }

        if (!empty($imageUrl)) {
            if (!Validate::imageUrl($imageUrl)) {
                Response::error('कव्हर फोटोसाठी वैध HTTPS इमेज URL आवश्यक आहे. (Valid HTTPS image URL required.)', 400);
            }
            $imageUrl = mb_substr($imageUrl, 0, 500, 'UTF-8');
        } else {
            $imageUrl = null;
        }

        $tagsStr = is_array($tags) ? implode(', ', array_map('trim', $tags)) : (!empty($tags) ? trim((string)$tags) : null);
        $verifiedReportId = null;
        if (!empty($relReport)) {
            $verifiedReportId = $relReport;
        }

        return [
            'title_mr'          => $titleMr,
            'title_en'          => $titleEn,
            'category'          => mb_substr($cat, 0, 100, 'UTF-8'),
            'activity_date'     => mb_substr($actDate, 0, 50, 'UTF-8'),
            'location_mr'       => mb_substr($locMr, 0, 255, 'UTF-8'),
            'location_en'       => mb_substr($locEn, 0, 255, 'UTF-8'),
            'summary_mr'        => $summaryMr,
            'summary_en'        => $summaryEn,
            'description_mr'    => $descMr,
            'description_en'    => $descEn,
            'image_url'         => $imageUrl,
            'is_govt_scheme'    => $isGovt,
            'published'         => $pub,
            'featured'          => $feat,
            'related_report_id' => $verifiedReportId,
            'tags'              => $tagsStr,
            'display_order'     => $dispOrd,
        ];
    },
    'afterUpdate' => function (PDO $db, array $updated, array $payload, array $existing): array {
        $initId = $updated['id'];
        if (isset($payload['photos']) || isset($payload['images'])) {
            $photos = $payload['photos'] ?? ($payload['images'] ?? []);
            if (is_array($photos)) {
                saveInitiativePhotos($db, $initId, $photos);
            }
        }
        $photoStmt = $db->prepare("SELECT * FROM initiative_photos WHERE initiative_id = :id ORDER BY display_order ASC");
        $photoStmt->execute([':id' => $initId]);
        $updated['photos'] = $photoStmt->fetchAll(PDO::FETCH_ASSOC);
        return $updated;
    },
    'beforeDelete' => function (PDO $db, string $id): void {
        $delPhoto = $db->prepare("DELETE FROM initiative_photos WHERE initiative_id = :id");
        $delPhoto->execute([':id' => $id]);
    }
];
