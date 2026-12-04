<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Resource handler: gallery (alias: gallery_photos)
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

return [
    'table' => 'gallery_photos',
    'select_columns' => [
        'id', 'album_id', 'activity_id', 'title_mr', 'title_en', 'caption_mr', 'caption_en',
        'alt_text_mr', 'alt_text_en', 'category', 'image_url', 'year', 'featured_on_home',
        'display_order', 'published'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'public_where' => '(gallery_photos.album_id IS NULL OR EXISTS (SELECT 1 FROM gallery_albums ga WHERE ga.id = gallery_photos.album_id AND ga.published = 1))',
    'delete_returns_id' => true,
    'filter_params' => [
        'album_id' => 'album_id'
    ],
    'casts' => [
        'year'             => 'int',
        'featured_on_home' => 'int',
        'display_order'    => 'int',
        'published'        => 'int',
    ],
    'messages' => [
        'not_found'   => 'फोटो सापडला नाही. (Photo not found.)',
        'id_required' => 'फोटो आयडी आवश्यक आहे. (Photo ID is required.)',
        'created'     => 'फोटो यशस्वीरीत्या जतन केला. (Photo saved successfully.)',
        'updated'     => 'फोटो यशस्वीरीत्या अद्ययावत केला. (Photo updated successfully.)',
        'deleted'     => 'फोटो यशस्वीरीत्या हटवला. (Photo successfully deleted.)',
    ],
    'handleCreate' => function (PDO $db, array $payload): void {
        $isBatch = false;
        $photoItems = [];
        if (isset($payload['photos']) && is_array($payload['photos'])) {
            $isBatch = true;
            $photoItems = $payload['photos'];
        } elseif (isset($payload[0]) && is_array($payload[0])) {
            $isBatch = true;
            $photoItems = $payload;
        } else {
            $photoItems = [$payload];
        }

        if (empty($photoItems)) {
            Response::error('कृपया किमान एक फोटो पाठवा. (Please provide at least one photo.)', 400);
        }

        if (count($photoItems) > 20) {
            Response::error('एका वेळी जास्तीत जास्त २० फोटो जोडता येतील. (Maximum 20 photos allowed per batch request.)', 400);
        }

        try {
            $db->beginTransaction();

            $insertedPhotos = [];
            $insStmt = $db->prepare("
                INSERT INTO gallery_photos (
                    id, album_id, activity_id, title_mr, title_en, caption_mr, caption_en,
                    alt_text_mr, alt_text_en, category, image_url, year,
                    featured_on_home, display_order, published
                ) VALUES (
                    :id, :album_id, :activity_id, :title_mr, :title_en, :caption_mr, :caption_en,
                    :alt_text_mr, :alt_text_en, :category, :image_url, :year,
                    :featured_on_home, :display_order, :published
                )
            ");

            foreach ($photoItems as $index => $item) {
                $imgUrl = trim((string)($item['image_url'] ?? ($item['imageUrl'] ?? '')));
                if (empty($imgUrl) || !Validate::imageUrl($imgUrl)) {
                    if ($db->inTransaction()) {
                        $db->rollBack();
                    }
                    Response::error("वैध HTTPS किंवा सर्व्हर फोटो लिंक आवश्यक आहे (आयटम " . ($index + 1) . "). Base64 समर्थित नाही.", 400);
                }

                $albumId = trim((string)($item['album_id'] ?? ($item['albumId'] ?? '')));
                $validAlbumId = null;
                if (!empty($albumId)) {
                    $chkAlb = $db->prepare("SELECT id FROM gallery_albums WHERE id = ? LIMIT 1");
                    $chkAlb->execute([$albumId]);
                    if ($chkAlb->fetch()) {
                        $validAlbumId = $albumId;
                    }
                }

                $titleMr = trim((string)($item['title_mr'] ?? ($item['title'] ?? '')));
                $titleEn = Validate::optionalEnglishText($item['title_en'] ?? ($item['titleEn'] ?? null), 255, true);
                if (empty($titleMr)) {
                    $titleMr = 'छायाचित्र ' . ($index + 1);
                }

                $capMr   = trim((string)($item['caption_mr'] ?? ($item['caption'] ?? '')));
                $capEn   = Validate::optionalEnglishText($item['caption_en'] ?? ($item['captionEn'] ?? null), 0, true);
                $altMr   = trim((string)($item['alt_text_mr'] ?? ($item['altTextMr'] ?? $titleMr)));
                $altEn   = Validate::optionalEnglishText($item['alt_text_en'] ?? ($item['altTextEn'] ?? null), 255, false);
                $cat     = trim((string)($item['category'] ?? 'इतर'));
                $year    = isset($item['year']) ? (int)$item['year'] : (int)date('Y');
                $feat    = isset($item['featured_on_home']) ? ((bool)$item['featured_on_home'] ? 1 : 0) : (isset($item['featuredOnHome']) ? ((bool)$item['featuredOnHome'] ? 1 : 0) : 0);
                $dispOrd = isset($item['display_order']) ? (int)$item['display_order'] : (isset($item['displayOrder']) ? (int)$item['displayOrder'] : $index);
                $pub     = isset($item['published']) ? ((bool)$item['published'] ? 1 : 0) : 1;

                $newId = trim((string)($item['id'] ?? ''));
                if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{2,64}$/', $newId)) {
                    $newId = 'gal-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6) . '-' . $index;
                }

                $insStmt->execute([
                    ':id'               => $newId,
                    ':album_id'         => $validAlbumId,
                    ':activity_id'      => !empty($item['activity_id']) ? trim((string)$item['activity_id']) : null,
                    ':title_mr'         => mb_substr($titleMr, 0, 255, 'UTF-8'),
                    ':title_en'         => mb_substr($titleEn, 0, 255, 'UTF-8'),
                    ':caption_mr'       => !empty($capMr) ? $capMr : $titleMr,
                    ':caption_en'       => $capEn,
                    ':alt_text_mr'      => mb_substr($altMr, 0, 255, 'UTF-8'),
                    ':alt_text_en'      => !empty($altEn) ? mb_substr($altEn, 0, 255, 'UTF-8') : null,
                    ':category'         => mb_substr($cat, 0, 100, 'UTF-8'),
                    ':image_url'        => mb_substr($imgUrl, 0, 500, 'UTF-8'),
                    ':year'             => $year,
                    ':featured_on_home' => $feat,
                    ':display_order'    => $dispOrd,
                    ':published'        => $pub,
                ]);

                $fStmt = $db->prepare("SELECT * FROM gallery_photos WHERE id = ? LIMIT 1");
                $fStmt->execute([$newId]);
                $row = $fStmt->fetch(PDO::FETCH_ASSOC);
                if ($row) {
                    $row['year'] = (int)$row['year'];
                    $row['featured_on_home'] = (int)$row['featured_on_home'];
                    $row['display_order'] = (int)$row['display_order'];
                    $row['published'] = (int)$row['published'];
                    $insertedPhotos[] = $row;
                }
            }

            $db->commit();

            $msg = count($insertedPhotos) . " फोटो यशस्वीरीत्या जतन केले. (" . count($insertedPhotos) . " photo(s) saved successfully.)";
            Response::success($isBatch ? $insertedPhotos : $insertedPhotos[0], $msg, 201);
        } catch (PDOException $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            error_log("Gallery photo insertion failed: " . $e->getMessage());
            Response::error('Failed to save photo(s) to database.', 500);
        }
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $imgUrl  = isset($payload['image_url']) ? trim((string)$payload['image_url']) : (isset($payload['imageUrl']) ? trim((string)$payload['imageUrl']) : $existing['image_url']);
        if (empty($imgUrl) || !Validate::imageUrl($imgUrl)) {
            Response::error('वैध HTTPS किंवा सर्व्हर फोटो लिंक आवश्यक आहे. Base64 समर्थित नाही.', 400);
        }

        $albumId = array_key_exists('album_id', $payload) ? trim((string)$payload['album_id']) : (array_key_exists('albumId', $payload) ? trim((string)$payload['albumId']) : $existing['album_id']);
        $titleMr = isset($payload['title_mr']) ? trim((string)$payload['title_mr']) : (isset($payload['title']) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $capMr   = array_key_exists('caption_mr', $payload) ? trim((string)$payload['caption_mr']) : (array_key_exists('caption', $payload) ? trim((string)$payload['caption']) : $existing['caption_mr']);
        $capEn   = array_key_exists('caption_en', $payload) || array_key_exists('captionEn', $payload)
            ? Validate::optionalEnglishText($payload['caption_en'] ?? ($payload['captionEn'] ?? null), 0, true)
            : $existing['caption_en'];
        $altMr   = array_key_exists('alt_text_mr', $payload) ? trim((string)$payload['alt_text_mr']) : (array_key_exists('altTextMr', $payload) ? trim((string)$payload['altTextMr']) : $existing['alt_text_mr']);
        $altEn   = array_key_exists('alt_text_en', $payload) || array_key_exists('altTextEn', $payload)
            ? Validate::optionalEnglishText($payload['alt_text_en'] ?? ($payload['altTextEn'] ?? null), 255, false)
            : $existing['alt_text_en'];
        $cat     = isset($payload['category']) ? trim((string)$payload['category']) : $existing['category'];
        $year    = isset($payload['year']) ? (int)$payload['year'] : (int)$existing['year'];
        if ($year < 1990 || $year > 2100) {
            Response::error('कृपया १९९० ते २१०० दरम्यानचे वैध वर्ष प्रविष्ट करा. (Year must be between 1990 and 2100.)', 400);
        }
        $feat    = isset($payload['featured_on_home']) ? ((bool)$payload['featured_on_home'] ? 1 : 0) : (isset($payload['featuredOnHome']) ? ((bool)$payload['featuredOnHome'] ? 1 : 0) : (int)$existing['featured_on_home']);
        $dispOrdRaw = $payload['display_order'] ?? ($payload['displayOrder'] ?? $existing['display_order']);
        if (Validate::nonNegativeInt($dispOrdRaw) === null) {
            Response::error('प्रदर्शन क्रम ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
        }
        $dispOrd = (int)$dispOrdRaw;
        $pub     = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];

        if (empty($titleMr)) {
            Response::error('छायाचित्र शीर्षक (मराठी) आवश्यक आहे. (Photo title in Marathi is required.)', 400);
        }

        return [
            'album_id'         => !empty($albumId) ? $albumId : null,
            'title_mr'         => mb_substr($titleMr, 0, 255, 'UTF-8'),
            'title_en'         => mb_substr($titleEn, 0, 255, 'UTF-8'),
            'caption_mr'       => !empty($capMr) ? $capMr : null,
            'caption_en'       => $capEn,
            'alt_text_mr'      => mb_substr($altMr, 0, 255, 'UTF-8'),
            'alt_text_en'      => !empty($altEn) ? mb_substr($altEn, 0, 255, 'UTF-8') : null,
            'category'         => mb_substr($cat, 0, 100, 'UTF-8'),
            'image_url'        => mb_substr($imgUrl, 0, 500, 'UTF-8'),
            'year'             => $year,
            'featured_on_home' => $feat,
            'display_order'    => $dispOrd,
            'published'        => $pub,
        ];
    }
];
