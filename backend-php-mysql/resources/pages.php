<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Site Pages Resource Handler
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query): void {
    $publishedClause = $isAdmin ? "1=1" : "is_published = 1";

    if ($method === 'GET') {
        try {
            $pagesList = $db->query("
                SELECT slug, title_mr, title_en, meta_description_mr, meta_description_en, is_published, updated_at 
                FROM site_pages 
                WHERE {$publishedClause}
                ORDER BY slug ASC
            ")->fetchAll(PDO::FETCH_ASSOC);

            // Cast is_published
            foreach ($pagesList as &$p) {
                $p['is_published'] = (int)$p['is_published'];
            }
            unset($p);

            $targetSlug = trim((string)($query['slug'] ?? ($query['id'] ?? '')));
            if (!empty($targetSlug)) {
                $matched = null;
                foreach ($pagesList as $p) {
                    if ($p['slug'] === $targetSlug) {
                        $matched = $p;
                        break;
                    }
                }
                if ($matched) {
                    $secStmt = $db->prepare("
                        SELECT id, page_slug, section_key, title_mr, title_en, subtitle_mr, subtitle_en,
                               content_mr, content_en, image_url, image_alt_mr, image_alt_en, display_order, is_published, updated_at
                        FROM page_sections
                        WHERE page_slug = ? AND ({$publishedClause})
                        ORDER BY display_order ASC
                    ");
                    $secStmt->execute([$targetSlug]);
                    $secs = $secStmt->fetchAll(PDO::FETCH_ASSOC);
                    foreach ($secs as &$s) {
                        $s['id'] = (int)$s['id'];
                        $s['display_order'] = (int)$s['display_order'];
                        $s['is_published'] = (int)$s['is_published'];
                    }
                    unset($s);
                    $matched['sections'] = $secs;
                    $resourceData = $matched;
                } else {
                    $resourceData = null;
                }
            } else {
                $resourceData = $pagesList;
            }

            Response::success($resourceData, null, 200, ['isAdminPreview' => $isAdmin, 'data' => $resourceData]);
        } catch (PDOException $e) {
            error_log("Pages GET error: " . $e->getMessage());
            Response::error('Failed to retrieve site pages.', 500);
        }
    }

    if ($method === 'PUT') {
        if (!$isAdmin) {
            authenticateAdmin($db);
        }

        $slug = trim((string)($query['slug'] ?? ($query['id'] ?? ($payload['slug'] ?? ''))));
        if (empty($slug)) {
            Response::error('पृष्ठ स्लग आवश्यक आहे. (Page slug is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT * FROM site_pages WHERE slug = ? LIMIT 1");
            $chkStmt->execute([$slug]);
            $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing && $slug === 'home') {
                PublicContent::ensureHomepageExists($db);
                $chkStmt->execute([$slug]);
                $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);
            }

            if (!$existing) {
                Response::error('पृष्ठ आढळले नाही. (Page not found.)', 404);
            }

            $updates = [];
            $params = [':slug' => $slug];

            if (array_key_exists('title_mr', $payload)) {
                $val = trim((string)$payload['title_mr']);
                if (empty($val)) {
                    Response::error('मराठी शीर्षक आवश्यक आहे. (Marathi title is required.)', 400);
                }
                $updates[] = "title_mr = :title_mr";
                $params[':title_mr'] = $val;
            }

            if (array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)) {
                $updates[] = "title_en = :title_en";
                $params[':title_en'] = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
            }

            if (array_key_exists('meta_description_mr', $payload) || array_key_exists('metaDescriptionMr', $payload)) {
                $updates[] = "meta_description_mr = :meta_mr";
                $params[':meta_mr'] = trim((string)($payload['meta_description_mr'] ?? ($payload['metaDescriptionMr'] ?? ''))) ?: null;
            }

            if (array_key_exists('meta_description_en', $payload) || array_key_exists('metaDescriptionEn', $payload)) {
                $updates[] = "meta_description_en = :meta_en";
                $params[':meta_en'] = Validate::optionalEnglishText($payload['meta_description_en'] ?? ($payload['metaDescriptionEn'] ?? null), 500, false);
            }

            if (array_key_exists('is_published', $payload)) {
                $updates[] = "is_published = :is_pub";
                $params[':is_pub'] = (bool)$payload['is_published'] ? 1 : 0;
            }

            if (!empty($updates)) {
                $sql = "UPDATE site_pages SET " . implode(', ', $updates) . " WHERE slug = :slug";
                $upStmt = $db->prepare($sql);
                $upStmt->execute($params);
            }

            $fetchStmt = $db->prepare("SELECT * FROM site_pages WHERE slug = ? LIMIT 1");
            $fetchStmt->execute([$slug]);
            $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
            if ($updated) {
                $updated['is_published'] = (int)$updated['is_published'];
            }

            Response::success($updated, 'पृष्ठ यशस्वीरीत्या अद्ययावत केले. (Page updated successfully.)', 200);
        } catch (PDOException $e) {
            error_log("Page PUT error: " . $e->getMessage());
            Response::error('Failed to update page.', 500);
        }
    }

    if ($method === 'DELETE') {
        if (!$isAdmin) {
            authenticateAdmin($db);
        }

        $slug = trim((string)($query['slug'] ?? ($query['id'] ?? ($payload['slug'] ?? ''))));
        if (empty($slug)) {
            Response::error('पृष्ठ स्लग आवश्यक आहे. (Page slug is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT slug FROM site_pages WHERE slug = ? LIMIT 1");
            $chkStmt->execute([$slug]);
            if (!$chkStmt->fetch()) {
                Response::error('पृष्ठ आढळले नाही. (Page not found.)', 404);
            }

            // Deleting a page cascades to page_sections via DB FK ON DELETE CASCADE
            $delStmt = $db->prepare("DELETE FROM site_pages WHERE slug = ?");
            $delStmt->execute([$slug]);

            Response::success(null, 'पृष्ठ यशस्वीरीत्या हटवले. (Page deleted successfully.)', 200, ['deleted_slug' => $slug]);
        } catch (PDOException $e) {
            error_log("Page DELETE error: " . $e->getMessage());
            Response::error('Failed to delete page.', 500);
        }
    }

    Response::error("Method {$method} not allowed for pages resource.", 405);
};
