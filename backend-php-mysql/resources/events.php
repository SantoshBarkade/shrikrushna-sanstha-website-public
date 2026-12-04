<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Resource configuration and handlers for Events
 */

function saveEventPhotos(PDO $db, string $eventId, array $photos): void {
    $delStmt = $db->prepare("DELETE FROM event_photos WHERE event_id = :id");
    $delStmt->execute([':id' => $eventId]);

    $insStmt = $db->prepare("
        INSERT INTO event_photos (event_id, image_url, caption_mr, caption_en, display_order)
        VALUES (:event_id, :image_url, :caption_mr, :caption_en, :display_order)
    ");

    $order = 1;
    foreach ($photos as $p) {
        $pUrl = is_array($p) ? trim((string)($p['image_url'] ?? ($p['imageUrl'] ?? ($p['url'] ?? '')))) : trim((string)$p);
        if (!empty($pUrl) && Validate::imageUrl($pUrl)) {
            $capMr = is_array($p) ? trim((string)($p['caption_mr'] ?? ($p['captionMr'] ?? ''))) : null;
            $capEn = is_array($p) ? trim((string)($p['caption_en'] ?? ($p['captionEn'] ?? ''))) : null;
            $pOrder = is_array($p) && isset($p['display_order']) ? (int)$p['display_order'] : (is_array($p) && isset($p['displayOrder']) ? (int)$p['displayOrder'] : $order++);
            $insStmt->execute([
                ':event_id'      => $eventId,
                ':image_url'     => mb_substr($pUrl, 0, 500, 'UTF-8'),
                ':caption_mr'    => !empty($capMr) ? mb_substr($capMr, 0, 255, 'UTF-8') : null,
                ':caption_en'    => !empty($capEn) ? mb_substr($capEn, 0, 255, 'UTF-8') : null,
                ':display_order' => $pOrder,
            ]);
        }
    }
}

return [
    'table' => 'events',
    'select_columns' => [
        'id', 'title_mr', 'title_en', 'category', 'start_date', 'end_date',
        'event_date_text_mr', 'event_date_text_en', 'event_time',
        'venue_mr', 'venue_en', 'summary_mr', 'summary_en',
        'description_mr', 'description_en', 'cover_image_url',
        'status', 'is_featured', 'published', 'display_order',
        'created_at', 'updated_at'
    ],
    'order_by' => 'start_date DESC, display_order ASC, created_at DESC',
    'published_column' => 'published',
    'casts' => [
        'is_featured'   => 'int',
        'published'     => 'int',
        'display_order' => 'int'
    ],
    'messages' => [
        'not_found'   => 'कार्यक्रम सापडला नाही. (Event not found.)',
        'id_required' => 'कार्यक्रम आयडी आवश्यक आहे. (Event ID is required.)',
        'created'     => 'कार्यक्रम यशस्वीरीत्या जतन केला. (Event successfully created.)',
        'updated'     => 'कार्यक्रम अद्ययावत केला. (Event successfully updated.)',
        'deleted'     => 'कार्यक्रम यशस्वीरीत्या हटवला. (Event successfully deleted.)',
    ],
    'afterFetch' => function (PDO $db, array $data, bool $isAdmin): array {
        if (empty($data)) return $data;
        $eventIds = array_column($data, 'id');
        $placeholders = implode(',', array_fill(0, count($eventIds), '?'));
        $photoStmt = $db->prepare("
            SELECT id, event_id, image_url, caption_mr, caption_en, display_order
            FROM event_photos
            WHERE event_id IN ({$placeholders})
            ORDER BY display_order ASC
        ");
        $photoStmt->execute($eventIds);
        $photosByEvent = [];
        while ($photo = $photoStmt->fetch(PDO::FETCH_ASSOC)) {
            $photosByEvent[$photo['event_id']][] = $photo;
        }
        foreach ($data as &$evt) {
            $evt['photos'] = $photosByEvent[$evt['id']] ?? [];
        }
        unset($evt);
        return $data;
    },
    'beforeCreate' => function (array $payload): array {
        $titleMr = trim((string)($payload['title_mr'] ?? ($payload['title'] ?? '')));
        $titleEn = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $cat = trim((string)($payload['category'] ?? 'सर्व'));
        $startDate = trim((string)($payload['start_date'] ?? ($payload['startDate'] ?? '')));
        $endDate = trim((string)($payload['end_date'] ?? ($payload['endDate'] ?? '')));
        $dateTextMr = trim((string)($payload['event_date_text_mr'] ?? ($payload['dateTextMr'] ?? '')));
        $dateTextEn = Validate::optionalEnglishText($payload['event_date_text_en'] ?? ($payload['dateTextEn'] ?? null), 100, false);
        $eventTime = trim((string)($payload['event_time'] ?? ($payload['time'] ?? '')));
        $venueMr = trim((string)($payload['venue_mr'] ?? ($payload['venue'] ?? '')));
        $venueEn = Validate::optionalEnglishText($payload['venue_en'] ?? ($payload['venueEn'] ?? null), 255, true);
        $summaryMr = trim((string)($payload['summary_mr'] ?? ($payload['summary'] ?? '')));
        $summaryEn = Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true);
        $descMr = trim((string)($payload['description_mr'] ?? ($payload['description'] ?? '')));
        $descEn = Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, true);
        $coverUrl = trim((string)($payload['cover_image_url'] ?? ($payload['coverImageUrl'] ?? '')));
        $status = trim((string)($payload['status'] ?? 'upcoming'));
        $validStatuses = ['upcoming', 'ongoing', 'completed', 'cancelled'];
        if (!in_array($status, $validStatuses, true)) $status = 'upcoming';
        $feat = isset($payload['is_featured']) ? ((bool)$payload['is_featured'] ? 1 : 0) : (isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : 0);
        $pub = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;
        $dispOrd = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : 0);

        if (empty($titleMr)) {
            Response::error('कार्यक्रमाचे नाव (मराठी) आवश्यक आहे. (Event title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('नाव २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('कार्यक्रमाचा सारांश आवश्यक आहे. (Event summary is required.)', 400);
        }
        if (empty($startDate)) {
            $startDate = date('Y-m-d');
        } elseif (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $startDate)) {
            Response::error('अवैध तारीख स्वरूप (YYYY-MM-DD आवश्यक). (Invalid date format YYYY-MM-DD.)', 400);
        }

        if (empty($descMr)) $descMr = $summaryMr;
        if (empty($venueMr)) $venueMr = 'नादरपूर, ता. कन्नड';

        $dispOrdCheck = $payload['display_order'] ?? ($payload['displayOrder'] ?? 0);
        if (Validate::nonNegativeInt($dispOrdCheck) === null) {
            Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
        }
        if (!empty($startDate) && !Validate::dateYmd($startDate)) {
            Response::error('सुरू तारीख YYYY-MM-DD स्वरूपात वैध असणे आवश्यक आहे. (Start date must be a valid YYYY-MM-DD date.)', 400);
        }
        $validatedEndDate = null;
        if (!empty($endDate)) {
            if (!Validate::dateYmd($endDate)) {
                Response::error('समाप्ती तारीख YYYY-MM-DD स्वरूपात वैध असणे आवश्यक आहे. (End date must be a valid YYYY-MM-DD date.)', 400);
            }
            if (!empty($startDate) && $endDate < $startDate) {
                Response::error('समाप्तीची तारीख सुरुवातीच्या तारखेपेक्षा आधीची असू शकत नाही. (End date cannot be earlier than start date.)', 400);
            }
            $validatedEndDate = $endDate;
        }
        $photosCheck = $payload['photos'] ?? ($payload['images'] ?? []);
        if (is_array($photosCheck)) {
            foreach ($photosCheck as $p) {
                $pUrl = is_array($p) ? trim((string)($p['image_url'] ?? ($p['imageUrl'] ?? ''))) : trim((string)$p);
                if (!empty($pUrl) && !Validate::imageUrl($pUrl)) {
                    Response::error('कार्यक्रमाच्या अतिरिक्त फोटोसाठी वैध HTTPS इमेज लिंक किंवा अपलोड केलेला फोटो आवश्यक आहे. (Valid uploaded or HTTPS URL required for event photos.)', 400);
                }
            }
        }

        if (!empty($coverUrl)) {
            if (!Validate::imageUrl($coverUrl)) {
                Response::error('वैध HTTPS कव्हर फोटो लिंक आवश्यक आहे. (Valid HTTPS cover URL required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        $newId = trim((string)($payload['id'] ?? ''));
        if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{3,64}$/', $newId)) {
            $newId = 'event-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
        }

        return [
            'id'                 => $newId,
            'title_mr'           => mb_substr($titleMr, 0, 255, 'UTF-8'),
            'title_en'           => mb_substr($titleEn, 0, 255, 'UTF-8'),
            'category'           => mb_substr($cat, 0, 100, 'UTF-8'),
            'start_date'         => $startDate,
            'end_date'           => $validatedEndDate,
            'event_date_text_mr' => !empty($dateTextMr) ? mb_substr($dateTextMr, 0, 100, 'UTF-8') : null,
            'event_date_text_en' => !empty($dateTextEn) ? mb_substr($dateTextEn, 0, 100, 'UTF-8') : null,
            'event_time'         => !empty($eventTime) ? mb_substr($eventTime, 0, 100, 'UTF-8') : null,
            'venue_mr'           => mb_substr($venueMr, 0, 255, 'UTF-8'),
            'venue_en'           => mb_substr($venueEn, 0, 255, 'UTF-8'),
            'summary_mr'         => $summaryMr,
            'summary_en'         => $summaryEn,
            'description_mr'     => $descMr,
            'description_en'     => $descEn,
            'cover_image_url'    => $coverUrl,
            'status'             => $status,
            'is_featured'        => $feat,
            'published'          => $pub,
            'display_order'      => $dispOrd,
        ];
    },
    'afterCreate' => function (PDO $db, array $created, array $payload): array {
        $eventId = $created['id'];
        $photos = $payload['photos'] ?? ($payload['images'] ?? []);
        if (is_array($photos) && !empty($photos)) {
            saveEventPhotos($db, $eventId, $photos);
        }
        $photoStmt = $db->prepare("SELECT * FROM event_photos WHERE event_id = :id ORDER BY display_order ASC");
        $photoStmt->execute([':id' => $eventId]);
        $created['photos'] = $photoStmt->fetchAll(PDO::FETCH_ASSOC);
        return $created;
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $titleMr  = isset($payload['title_mr']) ? trim((string)$payload['title_mr']) : (isset($payload['title']) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn  = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $cat      = isset($payload['category']) ? trim((string)$payload['category']) : $existing['category'];
        $startDate= isset($payload['start_date']) ? trim((string)$payload['start_date']) : (isset($payload['startDate']) ? trim((string)$payload['startDate']) : $existing['start_date']);
        $endDate  = array_key_exists('end_date', $payload) ? trim((string)$payload['end_date']) : (array_key_exists('endDate', $payload) ? trim((string)$payload['endDate']) : $existing['end_date']);
        $dateTextMr= isset($payload['event_date_text_mr']) ? trim((string)$payload['event_date_text_mr']) : (isset($payload['dateTextMr']) ? trim((string)$payload['dateTextMr']) : $existing['event_date_text_mr']);
        $dateTextEn= array_key_exists('event_date_text_en', $payload) || array_key_exists('dateTextEn', $payload)
            ? Validate::optionalEnglishText($payload['event_date_text_en'] ?? ($payload['dateTextEn'] ?? null), 100, false)
            : $existing['event_date_text_en'];
        $eventTime= isset($payload['event_time']) ? trim((string)$payload['event_time']) : (isset($payload['time']) ? trim((string)$payload['time']) : $existing['event_time']);
        $venueMr  = isset($payload['venue_mr']) ? trim((string)$payload['venue_mr']) : (isset($payload['venue']) ? trim((string)$payload['venue']) : $existing['venue_mr']);
        $venueEn  = array_key_exists('venue_en', $payload) || array_key_exists('venueEn', $payload)
            ? Validate::optionalEnglishText($payload['venue_en'] ?? ($payload['venueEn'] ?? null), 255, true)
            : $existing['venue_en'];
        $summaryMr= isset($payload['summary_mr']) ? trim((string)$payload['summary_mr']) : (isset($payload['summary']) ? trim((string)$payload['summary']) : $existing['summary_mr']);
        $summaryEn= array_key_exists('summary_en', $payload) || array_key_exists('summaryEn', $payload)
            ? Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true)
            : $existing['summary_en'];
        $descMr   = isset($payload['description_mr']) ? trim((string)$payload['description_mr']) : (isset($payload['description']) ? trim((string)$payload['description']) : $existing['description_mr']);
        $descEn   = array_key_exists('description_en', $payload) || array_key_exists('descriptionEn', $payload)
            ? Validate::optionalEnglishText($payload['description_en'] ?? ($payload['descriptionEn'] ?? null), 0, true)
            : $existing['description_en'];
        $coverUrl = isset($payload['cover_image_url']) ? trim((string)$payload['cover_image_url']) : (isset($payload['coverImageUrl']) ? trim((string)$payload['coverImageUrl']) : $existing['cover_image_url']);
        $status   = isset($payload['status']) ? trim((string)$payload['status']) : $existing['status'];
        $validStatuses = ['upcoming', 'ongoing', 'completed', 'cancelled'];
        if (!in_array($status, $validStatuses, true)) $status = $existing['status'];
        $feat     = isset($payload['is_featured']) ? ((bool)$payload['is_featured'] ? 1 : 0) : (isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : (int)$existing['is_featured']);
        $pub      = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];
        $dispOrd  = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : (int)$existing['display_order']);

        if (empty($titleMr)) {
            Response::error('कार्यक्रमाचे नाव (मराठी) आवश्यक आहे. (Event title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('नाव २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('कार्यक्रमाचा सारांश आवश्यक आहे. (Summary is required.)', 400);
        }
        if (isset($payload['display_order']) || isset($payload['displayOrder'])) {
            $dispCheck = $payload['display_order'] ?? $payload['displayOrder'];
            if (Validate::nonNegativeInt($dispCheck) === null) {
                Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
            }
        }
        if (!empty($startDate) && !Validate::dateYmd($startDate)) {
            Response::error('सुरू तारीख YYYY-MM-DD स्वरूपात वैध असणे आवश्यक आहे. (Invalid start date.)', 400);
        }
        $validatedEndDate = null;
        if (!empty($endDate)) {
            if (!Validate::dateYmd($endDate)) {
                Response::error('समाप्ती तारीख YYYY-MM-DD स्वरूपात वैध असणे आवश्यक आहे. (Invalid end date.)', 400);
            }
            if (!empty($startDate) && $endDate < $startDate) {
                Response::error('समाप्तीची तारीख सुरुवातीच्या तारखेपेक्षा आधीची असू शकत नाही. (End date cannot be earlier than start date.)', 400);
            }
            $validatedEndDate = $endDate;
        }
        if (isset($payload['photos']) || isset($payload['images'])) {
            $photosCheck = $payload['photos'] ?? ($payload['images'] ?? []);
            if (is_array($photosCheck)) {
                foreach ($photosCheck as $p) {
                    $pUrl = is_array($p) ? trim((string)($p['image_url'] ?? ($p['imageUrl'] ?? ''))) : trim((string)$p);
                    if (!empty($pUrl) && !Validate::imageUrl($pUrl)) {
                        Response::error('कार्यक्रमाच्या अतिरिक्त फोटोसाठी वैध HTTPS इमेज लिंक किंवा अपलोड केलेला फोटो आवश्यक आहे. (Valid uploaded or HTTPS URL required for event photos.)', 400);
                    }
                }
            }
        }

        if (!empty($coverUrl)) {
            if (!Validate::imageUrl($coverUrl)) {
                Response::error('वैध HTTPS कव्हर फोटो लिंक आवश्यक आहे. (Valid HTTPS cover URL required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        return [
            'title_mr'           => mb_substr($titleMr, 0, 255, 'UTF-8'),
            'title_en'           => mb_substr($titleEn, 0, 255, 'UTF-8'),
            'category'           => mb_substr($cat, 0, 100, 'UTF-8'),
            'start_date'         => $startDate,
            'end_date'           => $validatedEndDate,
            'event_date_text_mr' => !empty($dateTextMr) ? mb_substr($dateTextMr, 0, 100, 'UTF-8') : null,
            'event_date_text_en' => !empty($dateTextEn) ? mb_substr($dateTextEn, 0, 100, 'UTF-8') : null,
            'event_time'         => !empty($eventTime) ? mb_substr($eventTime, 0, 100, 'UTF-8') : null,
            'venue_mr'           => mb_substr($venueMr, 0, 255, 'UTF-8'),
            'venue_en'           => mb_substr($venueEn, 0, 255, 'UTF-8'),
            'summary_mr'         => $summaryMr,
            'summary_en'         => $summaryEn,
            'description_mr'     => $descMr,
            'description_en'     => $descEn,
            'cover_image_url'    => $coverUrl ? mb_substr($coverUrl, 0, 500, 'UTF-8') : null,
            'status'             => $status,
            'is_featured'        => $feat,
            'published'          => $pub,
            'display_order'      => $dispOrd,
        ];
    },
    'afterUpdate' => function (PDO $db, array $updated, array $payload, array $existing): array {
        $eventId = $updated['id'];
        if (isset($payload['photos']) || isset($payload['images'])) {
            $photos = $payload['photos'] ?? ($payload['images'] ?? []);
            if (is_array($photos)) {
                saveEventPhotos($db, $eventId, $photos);
            }
        }
        $photoStmt = $db->prepare("SELECT * FROM event_photos WHERE event_id = :id ORDER BY display_order ASC");
        $photoStmt->execute([':id' => $eventId]);
        $updated['photos'] = $photoStmt->fetchAll(PDO::FETCH_ASSOC);
        return $updated;
    },
    'beforeDelete' => function (PDO $db, string $id): void {
        $delPhoto = $db->prepare("DELETE FROM event_photos WHERE event_id = :id");
        $delPhoto->execute([':id' => $id]);
    }
];
