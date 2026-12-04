<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Page Sections Resource Handler
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query): void {
    $publishedClause = $isAdmin ? "1=1" : "ps.is_published = 1 AND sp.is_published = 1";

    if ($method === 'GET') {
        try {
            $targetPage = trim((string)($query['page_slug'] ?? ($query['page'] ?? '')));
            $targetId   = trim((string)($query['id'] ?? ''));

            if (!empty($targetId) && is_numeric($targetId)) {
                $secStmt = $db->prepare("
                    SELECT ps.id, ps.page_slug, ps.section_key, ps.title_mr, ps.title_en, ps.subtitle_mr, ps.subtitle_en,
                           ps.content_mr, ps.content_en, ps.image_url, ps.image_alt_mr, ps.image_alt_en,
                           ps.display_order, ps.is_published, ps.updated_at
                    FROM page_sections ps
                    LEFT JOIN site_pages sp ON sp.slug = ps.page_slug
                    WHERE ps.id = ? AND ({$publishedClause})
                    LIMIT 1
                ");
                $secStmt->execute([(int)$targetId]);
                $data = $secStmt->fetch(PDO::FETCH_ASSOC) ?: null;
                if ($data) {
                    $data['id'] = (int)$data['id'];
                    $data['display_order'] = (int)$data['display_order'];
                    $data['is_published'] = (int)$data['is_published'];
                }
            } elseif (!empty($targetPage)) {
                $secStmt = $db->prepare("
                    SELECT ps.id, ps.page_slug, ps.section_key, ps.title_mr, ps.title_en, ps.subtitle_mr, ps.subtitle_en,
                           ps.content_mr, ps.content_en, ps.image_url, ps.image_alt_mr, ps.image_alt_en,
                           ps.display_order, ps.is_published, ps.updated_at
                    FROM page_sections ps
                    LEFT JOIN site_pages sp ON sp.slug = ps.page_slug
                    WHERE ps.page_slug = ? AND ({$publishedClause})
                    ORDER BY ps.display_order ASC, ps.id ASC
                ");
                $secStmt->execute([$targetPage]);
                $data = $secStmt->fetchAll(PDO::FETCH_ASSOC);
                foreach ($data as &$row) {
                    $row['id'] = (int)$row['id'];
                    $row['display_order'] = (int)$row['display_order'];
                    $row['is_published'] = (int)$row['is_published'];
                }
                unset($row);
            } else {
                $data = $db->query("
                    SELECT ps.id, ps.page_slug, ps.section_key, ps.title_mr, ps.title_en, ps.subtitle_mr, ps.subtitle_en,
                           ps.content_mr, ps.content_en, ps.image_url, ps.image_alt_mr, ps.image_alt_en,
                           ps.display_order, ps.is_published, ps.updated_at
                    FROM page_sections ps
                    LEFT JOIN site_pages sp ON sp.slug = ps.page_slug
                    WHERE {$publishedClause}
                    ORDER BY ps.page_slug ASC, ps.display_order ASC, ps.id ASC
                ")->fetchAll(PDO::FETCH_ASSOC);
                foreach ($data as &$row) {
                    $row['id'] = (int)$row['id'];
                    $row['display_order'] = (int)$row['display_order'];
                    $row['is_published'] = (int)$row['is_published'];
                }
                unset($row);
            }

            Response::success($data, null, 200, ['isAdminPreview' => $isAdmin, 'data' => $data]);
        } catch (PDOException $e) {
            error_log("Page sections GET error: " . $e->getMessage());
            Response::error('Failed to retrieve page sections.', 500);
        }
    }

    if ($method === 'POST') {
        if (!$isAdmin) {
            authenticateAdmin($db);
        }

        $pageSlug   = trim((string)($payload['page_slug'] ?? ($payload['pageSlug'] ?? '')));
        $sectionKey = trim((string)($payload['section_key'] ?? ($payload['sectionKey'] ?? '')));
        $titleMr    = trim((string)($payload['title_mr'] ?? ($payload['titleMr'] ?? ($payload['title'] ?? ''))));
        $titleEn    = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $subtitleMr = trim((string)($payload['subtitle_mr'] ?? ($payload['subtitleMr'] ?? '')));
        $subtitleEn = Validate::optionalEnglishText($payload['subtitle_en'] ?? ($payload['subtitleEn'] ?? null), 255, false);
        $contentMr  = trim((string)($payload['content_mr'] ?? ($payload['contentMr'] ?? ($payload['content'] ?? ''))));
        $contentEn  = Validate::optionalEnglishText($payload['content_en'] ?? ($payload['contentEn'] ?? null), 0, true);
        $imageUrl   = trim((string)($payload['image_url'] ?? ($payload['imageUrl'] ?? '')));
        $altMr      = trim((string)($payload['image_alt_mr'] ?? ($payload['imageAltMr'] ?? '')));
        $altEn      = Validate::optionalEnglishText($payload['image_alt_en'] ?? ($payload['imageAltEn'] ?? null), 255, false);
        $hasOrder   = array_key_exists('display_order', $payload) || array_key_exists('displayOrder', $payload);
        $rawOrder   = array_key_exists('display_order', $payload) ? $payload['display_order'] : ($payload['displayOrder'] ?? null);
        if ($hasOrder && $rawOrder !== null && $rawOrder !== '') {
            $order = Validate::nonNegativeInt($rawOrder);
            if ($order === null) {
                Response::error('क्रम क्रमांक ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
            }
        } else {
            $order = 0;
        }
        $isPub      = isset($payload['is_published']) ? ((bool)$payload['is_published'] ? 1 : 0) : (isset($payload['isPublished']) ? ((bool)$payload['isPublished'] ? 1 : 0) : 1);

        if (empty($pageSlug)) {
            Response::error('पृष्ठ स्लग आवश्यक आहे. (Page slug is required.)', 400);
        }
        if (empty($titleMr) || empty($contentMr)) {
            Response::error('मराठी शीर्षक आणि मजकूर आवश्यक आहेत. (Marathi title and content are required.)', 400);
        }
        if (empty($sectionKey)) {
            $sectionKey = 'sec_' . bin2hex(random_bytes(4));
        }

        if (!empty($imageUrl) && !Validate::imageUrl($imageUrl)) {
            Response::error('अवैध चित्र लिंक. (Invalid image URL.)', 400);
        }

        try {
            // Verify page exists (auto-seeding 'home' idempotently on pre-upgrade databases)
            $chkPage = $db->prepare("SELECT slug FROM site_pages WHERE slug = ?");
            $chkPage->execute([$pageSlug]);
            if (!$chkPage->fetch()) {
                if ($pageSlug === 'home') {
                    PublicContent::ensureHomepageExists($db);
                    $chkPage->execute([$pageSlug]);
                }
                if ($pageSlug !== 'home' || !$chkPage->fetch()) {
                    Response::error('संबंधित मुख्य पृष्ठ अस्तित्वात नाही. (Parent page not found.)', 404);
                }
            }

            $ins = $db->prepare("
                INSERT INTO page_sections 
                (page_slug, section_key, title_mr, title_en, subtitle_mr, subtitle_en,
                 content_mr, content_en, image_url, image_alt_mr, image_alt_en, display_order, is_published)
                VALUES (:page_slug, :section_key, :title_mr, :title_en, :subtitle_mr, :subtitle_en,
                        :content_mr, :content_en, :image_url, :alt_mr, :alt_en, :display_order, :is_pub)
            ");
            $ins->execute([
                ':page_slug'     => $pageSlug,
                ':section_key'   => $sectionKey,
                ':title_mr'      => $titleMr,
                ':title_en'      => $titleEn,
                ':subtitle_mr'   => $subtitleMr ?: null,
                ':subtitle_en'   => $subtitleEn,
                ':content_mr'    => $contentMr,
                ':content_en'    => $contentEn,
                ':image_url'     => $imageUrl ?: null,
                ':alt_mr'        => $altMr ?: null,
                ':alt_en'        => $altEn,
                ':display_order' => $order,
                ':is_pub'        => $isPub
            ]);
            $newId = (int)$db->lastInsertId();

            $fetchNew = $db->prepare("SELECT * FROM page_sections WHERE id = ?");
            $fetchNew->execute([$newId]);
            $created = $fetchNew->fetch(PDO::FETCH_ASSOC);
            if ($created) {
                $created['id'] = (int)$created['id'];
                $created['display_order'] = (int)$created['display_order'];
                $created['is_published'] = (int)$created['is_published'];
            }

            Response::success($created, 'पृष्ठ विभाग यशस्वीरीत्या जोडला. (Page section created successfully.)', 201);
        } catch (PDOException $e) {
            error_log("Page section creation failed: " . $e->getMessage());
            Response::error('विभाग जोडताना त्रुटी आली. (Failed to create section.)', 500);
        }
    }

    if ($method === 'PUT') {
        if (!$isAdmin) {
            authenticateAdmin($db);
        }

        $id = (int)($query['id'] ?? ($payload['id'] ?? 0));
        if ($id <= 0) {
            Response::error('विभाग आयडी आवश्यक आहे. (Section ID is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT * FROM page_sections WHERE id = ?");
            $chkStmt->execute([$id]);
            $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing) {
                Response::error('विभाग सापडला नाही. (Section not found.)', 404);
            }

            $updates = [];
            $params = [':id' => $id];

            if (array_key_exists('title_mr', $payload) || array_key_exists('titleMr', $payload)) {
                $val = trim((string)($payload['title_mr'] ?? ($payload['titleMr'] ?? '')));
                if (empty($val)) {
                    Response::error('मराठी शीर्षक आवश्यक आहे.', 400);
                }
                $updates[] = "title_mr = :title_mr";
                $params[':title_mr'] = $val;
            }
            if (array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)) {
                $updates[] = "title_en = :title_en";
                $params[':title_en'] = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
            }
            if (array_key_exists('subtitle_mr', $payload) || array_key_exists('subtitleMr', $payload)) {
                $subMrVal = $payload['subtitle_mr'] ?? ($payload['subtitleMr'] ?? null);
                $updates[] = "subtitle_mr = :sub_mr";
                $params[':sub_mr'] = $subMrVal !== null && trim((string)$subMrVal) !== '' ? trim((string)$subMrVal) : null;
            }
            if (array_key_exists('subtitle_en', $payload) || array_key_exists('subtitleEn', $payload)) {
                $updates[] = "subtitle_en = :sub_en";
                $params[':sub_en'] = Validate::optionalEnglishText($payload['subtitle_en'] ?? ($payload['subtitleEn'] ?? null), 255, false);
            }
            if (array_key_exists('content_mr', $payload) || array_key_exists('contentMr', $payload)) {
                $val = trim((string)($payload['content_mr'] ?? ($payload['contentMr'] ?? '')));
                if (empty($val)) {
                    Response::error('मराठी मजकूर आवश्यक आहे.', 400);
                }
                $updates[] = "content_mr = :content_mr";
                $params[':content_mr'] = $val;
            }
            if (array_key_exists('content_en', $payload) || array_key_exists('contentEn', $payload)) {
                $updates[] = "content_en = :content_en";
                $params[':content_en'] = Validate::optionalEnglishText($payload['content_en'] ?? ($payload['contentEn'] ?? null), 0, true);
            }
            if (array_key_exists('image_url', $payload) || array_key_exists('imageUrl', $payload)) {
                $rawImg = $payload['image_url'] ?? ($payload['imageUrl'] ?? null);
                $img = $rawImg !== null ? trim((string)$rawImg) : '';
                if (!empty($img) && !Validate::imageUrl($img)) {
                    Response::error('अवैध चित्र लिंक. (Invalid image URL.)', 400);
                }
                $updates[] = "image_url = :image_url";
                $params[':image_url'] = $img !== '' ? $img : null;
            }
            if (array_key_exists('image_alt_mr', $payload) || array_key_exists('imageAltMr', $payload)) {
                $rawAltMr = $payload['image_alt_mr'] ?? ($payload['imageAltMr'] ?? null);
                $updates[] = "image_alt_mr = :alt_mr";
                $params[':alt_mr'] = $rawAltMr !== null && trim((string)$rawAltMr) !== '' ? trim((string)$rawAltMr) : null;
            }
            if (array_key_exists('image_alt_en', $payload) || array_key_exists('imageAltEn', $payload)) {
                $updates[] = "image_alt_en = :alt_en";
                $params[':alt_en'] = Validate::optionalEnglishText($payload['image_alt_en'] ?? ($payload['imageAltEn'] ?? null), 255, false);
            }
            if (array_key_exists('display_order', $payload) || array_key_exists('displayOrder', $payload)) {
                $rawOrder = array_key_exists('display_order', $payload) ? $payload['display_order'] : $payload['displayOrder'];
                if ($rawOrder !== null && $rawOrder !== '') {
                    $parsedOrder = Validate::nonNegativeInt($rawOrder);
                    if ($parsedOrder === null) {
                        Response::error('क्रम क्रमांक ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
                    }
                    $updates[] = "display_order = :disp_order";
                    $params[':disp_order'] = $parsedOrder;
                }
            }
            if (array_key_exists('is_published', $payload) || array_key_exists('isPublished', $payload)) {
                $rawPub = array_key_exists('is_published', $payload) ? $payload['is_published'] : $payload['isPublished'];
                $updates[] = "is_published = :is_pub";
                $params[':is_pub'] = (bool)$rawPub ? 1 : 0;
            }

            if (!empty($updates)) {
                $sql = "UPDATE page_sections SET " . implode(', ', $updates) . " WHERE id = :id";
                $upStmt = $db->prepare($sql);
                $upStmt->execute($params);
            }

            $fetchStmt = $db->prepare("SELECT * FROM page_sections WHERE id = ?");
            $fetchStmt->execute([$id]);
            $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
            if ($updated) {
                $updated['id'] = (int)$updated['id'];
                $updated['display_order'] = (int)$updated['display_order'];
                $updated['is_published'] = (int)$updated['is_published'];
            }

            Response::success($updated, 'पृष्ठ विभाग यशस्वीरीत्या अद्ययावत केला. (Page section updated successfully.)', 200);
        } catch (PDOException $e) {
            error_log("Page section update error: " . $e->getMessage());
            Response::error('विभाग अद्ययावत करताना त्रुटी आली.', 500);
        }
    }

    if ($method === 'DELETE') {
        if (!$isAdmin) {
            authenticateAdmin($db);
        }

        $id = (int)($query['id'] ?? ($payload['id'] ?? 0));
        if ($id <= 0) {
            Response::error('विभाग आयडी आवश्यक आहे. (Section ID is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT id FROM page_sections WHERE id = ?");
            $chkStmt->execute([$id]);
            if (!$chkStmt->fetch()) {
                Response::error('विभाग सापडला नाही. (Section not found.)', 404);
            }

            $delStmt = $db->prepare("DELETE FROM page_sections WHERE id = ?");
            $delStmt->execute([$id]);

            Response::success(null, 'विभाग यशस्वीरीत्या हटवला. (Section deleted successfully.)', 200, ['deleted_id' => $id]);
        } catch (PDOException $e) {
            error_log("Section deletion failed: " . $e->getMessage());
            Response::error('विभाग हटवताना त्रुटी आली.', 500);
        }
    }

    Response::error("Method {$method} not allowed for page_sections resource.", 405);
};
