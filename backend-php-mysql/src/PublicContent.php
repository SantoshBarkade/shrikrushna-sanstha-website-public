<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Public Content Unified Aggregator (resource=all)
 */

class PublicContent {
    /**
     * Retrieve all public website content in a single unified payload.
     */
    public static function getUnifiedContent(PDO $db, bool $isAdmin): array {
        $publishedClause = $isAdmin ? "1=1" : "published = 1";
        $pagePublishedClause = $isAdmin ? "1=1" : "is_published = 1";

        // 1. Officials
        $officials = $db->query("
            SELECT id, name_mr, name_en, role_mr, role_en, bio_mr, bio_en,
                   phone, image_url, display_order, published
            FROM officials 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 2. Initiatives with child photos
        $stmt = $db->query("
            SELECT id, title_mr, title_en, category, activity_date,
                   location_mr, location_en, summary_mr, summary_en,
                   description_mr, description_en, image_url,
                   is_govt_scheme, published, featured, related_report_id,
                   tags, display_order, created_at, updated_at
            FROM initiatives 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ");
        $initiatives = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (!empty($initiatives)) {
            $initIds = array_column($initiatives, 'id');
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
            foreach ($initiatives as &$init) {
                $init['photos'] = $photosByInit[$init['id']] ?? [];
            }
            unset($init);
        }

        // 3. Events with child photos
        $stmt = $db->query("
            SELECT id, title_mr, title_en, category, start_date, end_date,
                   event_date_text_mr, event_date_text_en, event_time,
                   venue_mr, venue_en, summary_mr, summary_en,
                   description_mr, description_en, cover_image_url,
                   status, is_featured, published, display_order,
                   created_at, updated_at
            FROM events 
            WHERE {$publishedClause} 
            ORDER BY start_date DESC, display_order ASC, created_at DESC
        ");
        $events = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (!empty($events)) {
            $eventIds = array_column($events, 'id');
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
            foreach ($events as &$evt) {
                $evt['photos'] = $photosByEvent[$evt['id']] ?? [];
            }
            unset($evt);
        }

        // 4. Albums
        $albums = $db->query("
            SELECT id, title_mr, title_en, description_mr, description_en, category,
                   cover_image_url, event_date, display_mode, display_order, published
            FROM gallery_albums 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 5. Gallery Photos
        $photos = $db->query("
            SELECT id, album_id, activity_id, title_mr, title_en, caption_mr, caption_en,
                   alt_text_mr, alt_text_en, category, image_url, year, featured_on_home,
                   display_order, published
            FROM gallery_photos 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 6. Videos
        $videos = $db->query("
            SELECT id, title_mr, title_en, description_mr, description_en, category,
                   duration_seconds, duration_formatted, duration_formatted_en,
                   thumbnail_url, video_url, publish_date, related_activity_title,
                   display_order, published, featured
            FROM videos 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 7. Reports
        $reports = $db->query("
            SELECT id, title_mr, title_en, period_mr, period_en, report_date,
                   file_size, category_mr, category_en, summary_mr, summary_en,
                   pdf_url, cover_image_url, display_order, published
            FROM reports 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 8. Announcements
        $announcements = $db->query("
            SELECT id, title_mr, title_en, event_date_mr, event_date_en,
                   is_upcoming, category, summary_mr, summary_en,
                   content_mr, content_en, cover_image_url,
                   display_order, published
            FROM announcements 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 9. Government Schemes
        $schemes = $db->query("
            SELECT id, title_mr, title_en, department_mr, department_en,
                   beneficiary_category_mr, beneficiary_category_en,
                   summary_mr, summary_en, eligibility_mr, eligibility_en,
                   documents_required_mr, documents_required_en,
                   benefits_mr, benefits_en, official_portal_url,
                   cover_image_url, display_order, published, featured
            FROM government_schemes 
            WHERE {$publishedClause} 
            ORDER BY display_order ASC, created_at DESC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 10. Contact Info
        $contact = $db->query("
            SELECT id, reg_no_mr, reg_no_en, secretary_name_mr, secretary_name_en,
                   phone, email, address_mr, address_en, taluka_mr, taluka_en,
                   district_mr, district_en, visiting_hours_mr, visiting_hours_en,
                   map_embed_url, legal_80g_no, legal_12a_no, darpan_id
            FROM contact_info 
            WHERE id = 1 
            LIMIT 1
        ")->fetch(PDO::FETCH_ASSOC);

        // 11. Site Settings
        $settings = $db->query("
            SELECT key_name, category, value_mr, value_en, description 
            FROM site_settings 
            ORDER BY category, key_name
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 12. Site Pages
        $sitePages = $db->query("
            SELECT slug, title_mr, title_en, meta_description_mr, meta_description_en, is_published, updated_at 
            FROM site_pages 
            WHERE {$pagePublishedClause}
            ORDER BY slug ASC
        ")->fetchAll(PDO::FETCH_ASSOC);

        // 13. Page Sections
        $pageSections = $db->query("
            SELECT id, page_slug, section_key, title_mr, title_en, subtitle_mr, subtitle_en,
                   content_mr, content_en, image_url, image_alt_mr, image_alt_en,
                   display_order, is_published, updated_at 
            FROM page_sections 
            WHERE {$pagePublishedClause}
            ORDER BY page_slug ASC, display_order ASC, id ASC
        ")->fetchAll(PDO::FETCH_ASSOC);

        return [
            "officials"         => $officials,
            "initiatives"       => $initiatives,
            "events"            => $events,
            "albums"            => $albums,
            "gallery"           => $photos,
            "videos"            => $videos,
            "reports"           => $reports,
            "announcements"     => $announcements,
            "governmentSchemes" => $schemes,
            "contactInfo"       => $contact ?: null,
            "siteSettings"      => $settings,
            "sitePages"         => $sitePages,
            "pageSections"      => $pageSections
        ];
    }

    /**
     * Idempotently ensures the canonical 'home' page exists in site_pages.
     * Supports pre-upgrade databases where schema.sql only seeded about/work/privacy.
     */
    public static function ensureHomepageExists(PDO $db): void {
        $stmt = $db->prepare("
            INSERT INTO site_pages (slug, title_mr, title_en, meta_description_mr, meta_description_en, is_published)
            VALUES (:slug, :title_mr, :title_en, :meta_mr, :meta_en, 1)
            ON DUPLICATE KEY UPDATE slug = slug
        ");
        $stmt->execute([
            ':slug'     => 'home',
            ':title_mr' => 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था | नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर',
            ':title_en' => 'Shrikrushna Sanstha | Rural Development & Social Welfare, Nadarpur, Kannad',
            ':meta_mr'  => 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था, नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर. ग्रामीण भागातील शिक्षण, आरोग्य, महिला सक्षमीकरण, पर्यावरण संवर्धन आणि समाजकल्याण उपक्रम.',
            ':meta_en'  => 'Official portal of Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur, Kannad, Chhatrapati Sambhajinagar. Dedicated to rural education, healthcare, and community empowerment.',
        ]);
    }
}
