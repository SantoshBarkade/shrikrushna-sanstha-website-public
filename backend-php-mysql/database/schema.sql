-- ============================================================================
-- SHRIKRUSHNA SANSKRUTIK VA GRAMIN VIKAS SANSTHA, NADARPUR
-- Official MySQL Database Master Schema & Seed Data (UTF8MB4 Marathi & English)
-- Location: At Post Nadarpur, Tahsil Kannad, Dist. Chhatrapati Sambhajinagar, MH
-- Registration No.: Ek 14668 (A) | रजि. नं.: एक 14668 (औ)
-- Promoter & Secretary: Smt. Savita Dilip Nikam
-- Target Engine: MySQL 5.7+ / 8.0+ / 8.4 LTS / MariaDB 10.3+
-- Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- ============================================================================

-- CREATE DATABASE IF NOT EXISTS `shrikrushna_sanstha_db`
--   CHARACTER SET utf8mb4
--   COLLATE utf8mb4_unicode_ci;

-- USE `shrikrushna_sanstha_db`;

-- ============================================================================
-- 1. AUTHORIZED ADMINISTRATORS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(64) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NULL UNIQUE,
  `role` VARCHAR(60) DEFAULT 'Secretary / Super Admin',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default Admin Account: Hardcoded credentials and password hashes are intentionally omitted.
-- The initial administrator password must be created using `backend-php-mysql/bin/set_admin_password.php`:
--   php backend-php-mysql/bin/set_admin_password.php
-- Or generate the SQL INSERT statement offline with:
--   php backend-php-mysql/bin/set_admin_password.php --print-sql

-- ============================================================================
-- 2. OFFICIALS & EXECUTIVE BOARD TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `officials` (
  `id` VARCHAR(64) PRIMARY KEY,
  `name_mr` VARCHAR(150) NOT NULL,
  `name_en` VARCHAR(150) NOT NULL,
  `role_mr` VARCHAR(150) NOT NULL,
  `role_en` VARCHAR(150) NOT NULL,
  `bio_mr` TEXT NULL,
  `bio_en` TEXT NULL,
  `phone` VARCHAR(50) NULL,
  `image_url` VARCHAR(500) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_officials_published` (`published`),
  INDEX `idx_officials_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. PUBLIC REPORTS & PDF DISCLOSURES TABLE
-- (Defined before initiatives to satisfy optional foreign key relationship)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `reports` (
  `id` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `period_mr` VARCHAR(100) NOT NULL,
  `period_en` VARCHAR(100) NOT NULL,
  `report_date` VARCHAR(50) NOT NULL,
  `file_size` VARCHAR(50) DEFAULT '1.8 MB PDF',
  `category_mr` VARCHAR(100) NOT NULL,
  `category_en` VARCHAR(100) NOT NULL,
  `summary_mr` TEXT NOT NULL,
  `summary_en` TEXT NOT NULL,
  `pdf_url` TEXT NOT NULL,
  `cover_image_url` VARCHAR(500) NULL,
  `file_path` VARCHAR(500) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `published` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_reports_published` (`published`),
  INDEX `idx_reports_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. INITIATIVES & CORE ACTIVITIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `initiatives` (
  `id` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `activity_date` VARCHAR(50) NOT NULL,
  `location_mr` VARCHAR(255) DEFAULT 'नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर',
  `location_en` VARCHAR(255) DEFAULT 'Nadarpur, Tahsil Kannad, Dist. Chhatrapati Sambhajinagar',
  `summary_mr` TEXT NOT NULL,
  `summary_en` TEXT NOT NULL,
  `description_mr` LONGTEXT NOT NULL,
  `description_en` LONGTEXT NOT NULL,
  `image_url` VARCHAR(500) NULL,
  `is_govt_scheme` TINYINT(1) DEFAULT 0,
  `published` TINYINT(1) DEFAULT 1,
  `featured` TINYINT(1) DEFAULT 0,
  `related_report_id` VARCHAR(64) NULL,
  `tags` VARCHAR(255) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_initiatives_published` (`published`, `featured`),
  INDEX `idx_initiatives_category` (`category`),
  INDEX `idx_initiatives_scheme` (`is_govt_scheme`),
  INDEX `idx_initiatives_order` (`display_order`),
  CONSTRAINT `fk_initiatives_report`
    FOREIGN KEY (`related_report_id`)
    REFERENCES `reports` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. INITIATIVE PHOTOS TABLE (Multiple Photos per Activity)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `initiative_photos` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `initiative_id` VARCHAR(64) NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `caption_mr` VARCHAR(255) NULL,
  `caption_en` VARCHAR(255) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_init_photos_init` (`initiative_id`),
  INDEX `idx_init_photos_order` (`display_order`),
  CONSTRAINT `fk_initiative_photos_parent`
    FOREIGN KEY (`initiative_id`)
    REFERENCES `initiatives` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. GALLERY ALBUMS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `gallery_albums` (
  `id` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `description_mr` TEXT NULL,
  `description_en` TEXT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'सर्व',
  `cover_image_url` VARCHAR(500) NULL,
  `event_date` VARCHAR(50) NULL,
  `display_mode` ENUM('grid', 'carousel') NOT NULL DEFAULT 'grid',
  `display_order` INT NOT NULL DEFAULT 0,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_albums_category` (`category`),
  INDEX `idx_albums_published` (`published`),
  INDEX `idx_albums_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. GALLERY PHOTOS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `gallery_photos` (
  `id` VARCHAR(64) PRIMARY KEY,
  `album_id` VARCHAR(64) NULL,
  `activity_id` VARCHAR(64) NULL,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `caption_mr` TEXT NOT NULL,
  `caption_en` TEXT NOT NULL,
  `alt_text_mr` VARCHAR(255) NULL,
  `alt_text_en` VARCHAR(255) NULL,
  `category` VARCHAR(100) NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `year` INT DEFAULT 2025,
  `featured_on_home` TINYINT(1) NOT NULL DEFAULT 0,
  `display_order` INT NOT NULL DEFAULT 0,
  `published` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_photos_album` (`album_id`),
  INDEX `idx_photos_activity` (`activity_id`),
  INDEX `idx_photos_home` (`published`, `featured_on_home`),
  INDEX `idx_photos_category` (`category`),
  INDEX `idx_photos_order` (`display_order`),
  CONSTRAINT `fk_gallery_photos_album`
    FOREIGN KEY (`album_id`)
    REFERENCES `gallery_albums` (`id`)
    ON DELETE SET NULL,
  CONSTRAINT `fk_gallery_photos_activity`
    FOREIGN KEY (`activity_id`)
    REFERENCES `initiatives` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. YOUTUBE VIDEO GALLERY TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `videos` (
  `id` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `description_mr` TEXT NOT NULL,
  `description_en` TEXT NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `duration_seconds` INT DEFAULT 180,
  `duration_formatted` VARCHAR(32) DEFAULT '०३:००',
  `duration_formatted_en` VARCHAR(32) DEFAULT '03:00',
  `thumbnail_url` VARCHAR(500) NULL,
  `video_url` VARCHAR(500) NOT NULL,
  `publish_date` VARCHAR(50) NOT NULL,
  `related_activity_title` VARCHAR(255) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `published` TINYINT(1) DEFAULT 1,
  `featured` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_videos_published` (`published`, `featured`),
  INDEX `idx_videos_category` (`category`),
  INDEX `idx_videos_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9. ANNOUNCEMENTS TABLE (News, Circulars, Urgent Notices)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `event_date_mr` VARCHAR(50) NOT NULL,
  `event_date_en` VARCHAR(50) NOT NULL,
  `is_upcoming` TINYINT(1) DEFAULT 1,
  `category` VARCHAR(100) NOT NULL,
  `summary_mr` TEXT NOT NULL,
  `summary_en` TEXT NOT NULL,
  `content_mr` LONGTEXT NOT NULL,
  `content_en` LONGTEXT NOT NULL,
  `cover_image_url` VARCHAR(500) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `published` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_announcements_published` (`published`, `is_upcoming`),
  INDEX `idx_announcements_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9B. ANNOUNCEMENT PHOTOS TABLE (Multiple Slide Photos per News/Notice)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `announcement_photos` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `announcement_id` VARCHAR(64) NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `caption_mr` VARCHAR(255) NULL,
  `caption_en` VARCHAR(255) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_ann_photos_ann` (`announcement_id`),
  INDEX `idx_ann_photos_order` (`display_order`),
  CONSTRAINT `fk_announcement_photos_parent`
    FOREIGN KEY (`announcement_id`)
    REFERENCES `announcements` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 10. CALENDAR EVENTS & EVENT PHOTOS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `events` (
  `id` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'सर्व',
  `start_date` DATE NOT NULL,
  `end_date` DATE NULL,
  `event_date_text_mr` VARCHAR(100) NULL,
  `event_date_text_en` VARCHAR(100) NULL,
  `event_time` VARCHAR(100) NULL,
  `venue_mr` VARCHAR(255) NOT NULL DEFAULT 'नादरपूर, ता. कन्नड',
  `venue_en` VARCHAR(255) NOT NULL DEFAULT 'Nadarpur, Tahsil Kannad',
  `summary_mr` TEXT NOT NULL,
  `summary_en` TEXT NOT NULL,
  `description_mr` LONGTEXT NULL,
  `description_en` LONGTEXT NULL,
  `cover_image_url` VARCHAR(500) NULL,
  `status` ENUM('upcoming', 'ongoing', 'completed', 'cancelled') NOT NULL DEFAULT 'upcoming',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_events_status` (`status`),
  INDEX `idx_events_start` (`start_date`),
  INDEX `idx_events_published` (`published`, `is_featured`),
  INDEX `idx_events_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `event_photos` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `event_id` VARCHAR(64) NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `caption_mr` VARCHAR(255) NULL,
  `caption_en` VARCHAR(255) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_evt_photos_event` (`event_id`),
  INDEX `idx_evt_photos_order` (`display_order`),
  CONSTRAINT `fk_event_photos_parent`
    FOREIGN KEY (`event_id`)
    REFERENCES `events` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 11. GOVERNMENT WELFARE SCHEMES CATALOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `government_schemes` (
  `id` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `department_mr` VARCHAR(255) NULL,
  `department_en` VARCHAR(255) NULL,
  `beneficiary_category_mr` VARCHAR(255) NULL,
  `beneficiary_category_en` VARCHAR(255) NULL,
  `summary_mr` TEXT NOT NULL,
  `summary_en` TEXT NOT NULL,
  `eligibility_mr` TEXT NULL,
  `eligibility_en` TEXT NULL,
  `documents_required_mr` TEXT NULL,
  `documents_required_en` TEXT NULL,
  `benefits_mr` TEXT NULL,
  `benefits_en` TEXT NULL,
  `official_portal_url` VARCHAR(500) NULL,
  `cover_image_url` VARCHAR(500) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `featured` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_schemes_published` (`published`, `featured`),
  INDEX `idx_schemes_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 12. VOLUNTEERS TABLE (Private Administrative Submissions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `volunteers` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `email` VARCHAR(150) NULL,
  `city_village` VARCHAR(100) NOT NULL,
  `taluka` VARCHAR(100) NOT NULL DEFAULT 'कन्नड',
  `district` VARCHAR(100) NOT NULL DEFAULT 'छत्रपती संभाजीनगर',
  `age_bracket` VARCHAR(30) NULL DEFAULT NULL,
  `gender` VARCHAR(30) NULL DEFAULT NULL,
  `availability` VARCHAR(50) NULL DEFAULT NULL,
  `occupation` VARCHAR(100) NULL,
  `areas_of_interest` TEXT NOT NULL,
  `message` TEXT NULL,
  `status` ENUM('new', 'reviewing', 'approved', 'contacted', 'declined', 'rejected', 'archived') NOT NULL DEFAULT 'new',
  `ip_address` VARCHAR(45) NULL DEFAULT NULL,
  `admin_notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_volunteers_status` (`status`),
  INDEX `idx_volunteers_phone` (`phone`),
  INDEX `idx_volunteers_created` (`created_at`),
  INDEX `idx_volunteers_ip_created` (`ip_address`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 13. EDITABLE INFORMATIONAL PAGES & SECTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS `site_pages` (
  `slug` VARCHAR(64) PRIMARY KEY,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `meta_description_mr` VARCHAR(500) NULL,
  `meta_description_en` VARCHAR(500) NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `site_pages` (`slug`, `title_mr`, `title_en`, `meta_description_mr`, `meta_description_en`, `is_published`) VALUES
('home', 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था | नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर', 'Shrikrushna Sanstha | Rural Development & Social Welfare, Nadarpur, Kannad', 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था, नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर. ग्रामीण भागातील शिक्षण, आरोग्य, महिला सक्षमीकरण, पर्यावरण संवर्धन आणि समाजकल्याण उपक्रम.', 'Official portal of Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur, Kannad, Chhatrapati Sambhajinagar. Dedicated to rural education, healthcare, and community empowerment.', 1),
('about', 'संस्थेविषयी परिचय व ध्येय', 'About Sanstha & Mission', 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था नादरपूर, ता. कन्नड — उद्देश, ध्येय आणि कार्यपद्धती.', 'History, mission, and leadership of Shrikrushna Sanstha at Nadarpur, Tahsil Kannad.', 1),
('work', 'कार्यक्षेत्र व सामाजिक उपक्रम', 'Working Areas & Impact', 'नादरपूर, कन्नड व छत्रपती संभाजीनगर जिल्ह्यातील सामाजिक व शैक्षणिक कार्यक्षेत्र.', 'Core working areas and community development impact across rural Maharashtra.', 1),
('privacy', 'गोपनीयता धोरण', 'Privacy Policy', 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्थेचे अधिकृत गोपनीयता धोरण.', 'Official privacy policy and personal data protection principles.', 1)
ON DUPLICATE KEY UPDATE `slug` = `slug`;

CREATE TABLE IF NOT EXISTS `page_sections` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `page_slug` VARCHAR(64) NOT NULL,
  `section_key` VARCHAR(64) NOT NULL,
  `title_mr` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NOT NULL,
  `subtitle_mr` VARCHAR(255) NULL,
  `subtitle_en` VARCHAR(255) NULL,
  `content_mr` LONGTEXT NOT NULL,
  `content_en` LONGTEXT NOT NULL,
  `image_url` VARCHAR(500) NULL,
  `image_alt_mr` VARCHAR(255) NULL,
  `image_alt_en` VARCHAR(255) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_sections_page` (`page_slug`),
  INDEX `idx_sections_lookup` (`page_slug`, `section_key`),
  INDEX `idx_sections_order` (`display_order`),
  CONSTRAINT `fk_page_sections_page`
    FOREIGN KEY (`page_slug`)
    REFERENCES `site_pages` (`slug`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 14. HOMEPAGE CONTENT & GLOBAL WEBSITE SETTINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS `site_settings` (
  `key_name` VARCHAR(64) PRIMARY KEY,
  `category` VARCHAR(50) NOT NULL DEFAULT 'general',
  `value_mr` TEXT NULL,
  `value_en` TEXT NULL,
  `description` VARCHAR(255) NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_settings_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `site_settings` (`key_name`, `category`, `value_mr`, `value_en`, `description`) VALUES
('sanstha_tagline', 'general', 'ग्रामीण भागातील शिक्षण, सांस्कृतिक संवर्धन, आरोग्य व सामाजिक विकासासाठी कटिबद्ध', 'Committed to rural education, cultural heritage, healthcare, and social empowerment', 'Official motto / tagline'),
('hero_badge', 'hero', 'महाराष्ट्र शासन नोंदणीकृत संस्था | रजि. नं. एक 14668 (औ)', 'Govt. of Maharashtra Registered Sanstha | Reg. No. Ek 14668 (A)', 'Badge on top of homepage hero banner'),
('hero_stats_beneficiaries', 'hero', '५०००+ नागरिक व विद्यार्थी लाभार्थ्यांपर्यंत पोहोच', '5000+ Citizens & Students Reached', 'Key statistical metric for homepage'),
('hero_stats_villages', 'hero', '२५+ ग्रामपंचायतींमध्ये थेट उपक्रम विस्तार', '25+ Gram Panchayats Covered', 'Working village coverage metric'),
('social_facebook_url', 'social', '', '', 'Official Facebook page or profile URL'),
('social_youtube_url', 'social', '', '', 'Official YouTube channel URL'),
('social_instagram_url', 'social', '', '', 'Official Instagram profile URL'),
('about_hero_image', 'about', '/about-landscape.jpg', '/about-landscape.jpg', 'About Us page right-side editorial image'),
('about_building_image', 'about', '/sanstha-building.jpg', '/sanstha-building.jpg', 'About Us page institutional building image')
ON DUPLICATE KEY UPDATE `key_name` = `key_name`;

-- ============================================================================
-- 15. INSTITUTIONAL HEADQUARTERS CONTACT INFO TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `contact_info` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `reg_no_mr` VARCHAR(100) DEFAULT 'रजि. नं.: एक 14668 (औ)',
  `reg_no_en` VARCHAR(100) DEFAULT 'Reg. No.: Ek 14668 (A)',
  `secretary_name_mr` VARCHAR(150) DEFAULT 'श्रीमती सविता दिलीप निकम',
  `secretary_name_en` VARCHAR(150) DEFAULT 'Smt. Savita Dilip Nikam',
  `phone` VARCHAR(150) DEFAULT '+91 9923512482, +91 8888684966',
  `email` VARCHAR(150) DEFAULT 'shrikrushnasanstha.nadarpur@gmail.com',
  `address_mr` TEXT NOT NULL,
  `address_en` TEXT NOT NULL,
  `taluka_mr` VARCHAR(100) DEFAULT 'कन्नड (नादरपूर)',
  `taluka_en` VARCHAR(100) DEFAULT 'Kannad (Nadarpur)',
  `district_mr` VARCHAR(100) DEFAULT 'छत्रपती संभाजीनगर (औरंगाबाद)',
  `district_en` VARCHAR(100) DEFAULT 'Chhatrapati Sambhajinagar (Aurangabad)',
  `visiting_hours_mr` VARCHAR(150) DEFAULT 'सोमवार ते शनिवार: सकाळी १०:०० ते सायंकाळी ०६:००',
  `visiting_hours_en` VARCHAR(150) DEFAULT 'Monday to Saturday: 10:00 AM to 06:00 PM',
  `map_embed_url` VARCHAR(500) DEFAULT '',
  `legal_80g_no` VARCHAR(100) DEFAULT '',
  `legal_12a_no` VARCHAR(100) DEFAULT '',
  `darpan_id` VARCHAR(100) DEFAULT '',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `contact_info` (`id`, `address_mr`, `address_en`) VALUES
(1, 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था, मु. पो. नादरपूर, तहसील कन्नड, जिल्हा छत्रपती संभाजीनगर (औरंगाबाद), महाराष्ट्र (रजि. नं.: एक 14668 औ)', 'Shrikrushna Sanskrutik and Gramin Vikas Sanstha, At Post Nadarpur, Tahsil Kannad, District Chhatrapati Sambhajinagar (Aurangabad), Maharashtra (Reg. No.: Ek 14668 A)')
ON DUPLICATE KEY UPDATE `id` = `id`;

-- ============================================================================
-- 16. PUBLIC CONTACT INQUIRIES & ADMINISTRATIVE STATUS TRACKING
-- ============================================================================
CREATE TABLE IF NOT EXISTS `inquiries` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(150) NOT NULL,
  `contact_detail` VARCHAR(150) NOT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `ip_address` VARCHAR(45) NULL DEFAULT NULL,
  `status` ENUM('new', 'read', 'replied', 'archived') NOT NULL DEFAULT 'new',
  `admin_notes` TEXT NULL,
  `replied_at` DATETIME NULL,
  `replied_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_inquiries_status` (`status`),
  INDEX `idx_inquiries_created` (`created_at`),
  INDEX `idx_inquiries_ip_created` (`ip_address`, `created_at`),
  CONSTRAINT `fk_inquiries_replied_admin`
    FOREIGN KEY (`replied_by`)
    REFERENCES `admins` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 17. MEDIA METADATA TABLE (Uploaded Images & Documents Tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `media_files` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `file_name` VARCHAR(255) NOT NULL,
  `original_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(500) NOT NULL,
  `file_type` ENUM('image', 'document', 'other') NOT NULL DEFAULT 'image',
  `mime_type` VARCHAR(100) NOT NULL,
  `file_size_bytes` INT UNSIGNED NOT NULL,
  `alt_text_mr` VARCHAR(255) NULL,
  `alt_text_en` VARCHAR(255) NULL,
  `uploaded_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_media_type` (`file_type`),
  INDEX `idx_media_uploader` (`uploaded_by`),
  INDEX `idx_media_created` (`created_at`),
  CONSTRAINT `fk_media_uploaded_admin`
    FOREIGN KEY (`uploaded_by`)
    REFERENCES `admins` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 18. AUTHORIZED ADMIN BEARER TOKENS TABLE (Hashed via SHA-256)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `admin_tokens` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `admin_id` INT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL UNIQUE,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `revoked_at` DATETIME NULL,
  INDEX `idx_token_hash` (`token_hash`),
  INDEX `idx_admin_id` (`admin_id`),
  INDEX `idx_expires_at` (`expires_at`),
  CONSTRAINT `fk_admin_tokens_admin` 
    FOREIGN KEY (`admin_id`) 
    REFERENCES `admins` (`id`) 
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 19. LOGIN RATE LIMITING TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `ip_address` VARCHAR(45) NOT NULL,
  `username` VARCHAR(64) NOT NULL,
  `attempted_at` DATETIME NOT NULL,
  INDEX `idx_ip_attempted` (`ip_address`, `attempted_at`),
  INDEX `idx_user_attempted` (`username`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
