<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Resource configuration and handlers for Annual & Academic Reports
 */

return [
    'table' => 'reports',
    'select_columns' => [
        'id', 'title_mr', 'title_en', 'period_mr', 'period_en', 'report_date',
        'file_size', 'category_mr', 'category_en', 'summary_mr', 'summary_en',
        'pdf_url', 'cover_image_url', 'display_order', 'published'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'casts' => [
        'display_order' => 'int',
        'published'     => 'int'
    ],
    'delete_returns_id' => true,
    'messages' => [
        'not_found'   => 'अहवाल सापडला नाही. (Report not found.)',
        'id_required' => 'अहवाल आयडी आवश्यक आहे. (Report ID is required.)',
        'created'     => 'अहवाल यशस्वीरीत्या जतन केला. (Report successfully created.)',
        'updated'     => 'अहवाल अद्ययावत केला. (Report successfully updated.)',
        'deleted'     => 'अहवाल यशस्वीरीत्या हटवला. (Report successfully deleted.)',
    ],
    'beforeCreate' => function (array $payload): array {
        $titleMr = trim((string)($payload['title_mr'] ?? ($payload['title'] ?? '')));
        $titleEn = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $periodMr = trim((string)($payload['period_mr'] ?? ($payload['period'] ?? '')));
        $periodEn = Validate::optionalEnglishText($payload['period_en'] ?? ($payload['periodEn'] ?? null), 100, true);
        $reportDate = trim((string)($payload['report_date'] ?? ($payload['date'] ?? date('Y-m-d'))));
        if ($reportDate === '') {
            $reportDate = date('Y-m-d');
        }
        $fileSize = trim((string)($payload['file_size'] ?? ($payload['fileSize'] ?? 'PDF')));
        $catMr = trim((string)($payload['category_mr'] ?? ($payload['category'] ?? 'वार्षिक अहवाल')));
        $catEn = Validate::optionalEnglishText($payload['category_en'] ?? ($payload['categoryEn'] ?? 'Annual Report'), 100, true);
        $summaryMr = trim((string)($payload['summary_mr'] ?? ($payload['summary'] ?? '')));
        $summaryEn = Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true);
        $pdfUrl = trim((string)($payload['pdf_url'] ?? ($payload['pdfPlaceholderUrl'] ?? '#')));
        $coverUrl = trim((string)($payload['cover_image_url'] ?? ($payload['coverImageUrl'] ?? '')));
        $hasDispOrd = array_key_exists('display_order', $payload) || array_key_exists('displayOrder', $payload);
        $rawDispOrd = array_key_exists('display_order', $payload) ? $payload['display_order'] : ($payload['displayOrder'] ?? null);
        if ($hasDispOrd && $rawDispOrd !== null && $rawDispOrd !== '') {
            $dispOrd = Validate::nonNegativeInt($rawDispOrd);
            if ($dispOrd === null) {
                Response::error('क्रम क्रमांक ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
            }
        } else {
            $dispOrd = 0;
        }
        $pub = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;

        if (!Validate::dateYmd($reportDate)) {
            Response::error('अहवाल दिनांक वैध (YYYY-MM-DD) असावा. (Report date must be a valid YYYY-MM-DD date.)', 400);
        }

        if (empty($titleMr)) {
            Response::error('अहवाल शीर्षक (मराठी) आवश्यक आहे. (Marathi report title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('अहवाल शीर्षक २५५ अक्षरांपेक्षा लहान असावे. (Report title must be <= 255 characters.)', 400);
        }
        if (empty($periodMr)) {
            Response::error('आर्थिक वर्ष / कालावधी (मराठी) आवश्यक आहे. (Period/year is required.)', 400);
        }
        if (mb_strlen($periodMr, 'UTF-8') > 100) {
            Response::error('कालावधी १०० अक्षरांपेक्षा लहान असावा. (Period must be <= 100 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('अहवाल सारांश (मराठी) आवश्यक आहे. (Report summary is required.)', 400);
        }

        if (!empty($pdfUrl) && $pdfUrl !== '#') {
            if (!Validate::pdfUrl($pdfUrl)) {
                Response::error('वैध PDF फाइल लिंक आवश्यक आहे. (Valid PDF link or server path is required.)', 400);
            }
        } else {
            $pdfUrl = '#';
        }

        if (!empty($coverUrl)) {
            if (!Validate::imageUrl($coverUrl)) {
                Response::error('कव्हर फोटोसाठी वैध इमेज लिंक आवश्यक आहे. (Valid cover image URL is required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        $newId = trim((string)($payload['id'] ?? ''));
        if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{3,64}$/', $newId)) {
            $newId = 'rep-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
        }

        return [
            'id'              => $newId,
            'title_mr'        => $titleMr,
            'title_en'        => $titleEn,
            'period_mr'       => $periodMr,
            'period_en'       => $periodEn,
            'report_date'     => $reportDate,
            'file_size'       => $fileSize,
            'category_mr'     => $catMr,
            'category_en'     => $catEn,
            'summary_mr'      => $summaryMr,
            'summary_en'      => $summaryEn,
            'pdf_url'         => $pdfUrl,
            'cover_image_url' => $coverUrl,
            'display_order'   => $dispOrd,
            'published'       => $pub,
        ];
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $titleMr = array_key_exists('title_mr', $payload) ? trim((string)$payload['title_mr']) : (array_key_exists('title', $payload) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $periodMr = array_key_exists('period_mr', $payload) ? trim((string)$payload['period_mr']) : (array_key_exists('period', $payload) ? trim((string)$payload['period']) : $existing['period_mr']);
        $periodEn = array_key_exists('period_en', $payload) || array_key_exists('periodEn', $payload)
            ? Validate::optionalEnglishText($payload['period_en'] ?? ($payload['periodEn'] ?? null), 100, true)
            : $existing['period_en'];
        $hasReportDate = array_key_exists('report_date', $payload) || array_key_exists('date', $payload);
        $reportDate = array_key_exists('report_date', $payload) ? trim((string)$payload['report_date']) : (array_key_exists('date', $payload) ? trim((string)$payload['date']) : $existing['report_date']);
        if ($hasReportDate && $reportDate !== '' && !Validate::dateYmd($reportDate)) {
            Response::error('अहवाल दिनांक वैध (YYYY-MM-DD) असावा. (Report date must be a valid YYYY-MM-DD date.)', 400);
        }
        $fileSize = array_key_exists('file_size', $payload) ? trim((string)$payload['file_size']) : (array_key_exists('fileSize', $payload) ? trim((string)$payload['fileSize']) : $existing['file_size']);
        $catMr = array_key_exists('category_mr', $payload) ? trim((string)$payload['category_mr']) : (array_key_exists('category', $payload) ? trim((string)$payload['category']) : $existing['category_mr']);
        $catEn = array_key_exists('category_en', $payload) || array_key_exists('categoryEn', $payload)
            ? Validate::optionalEnglishText($payload['category_en'] ?? ($payload['categoryEn'] ?? null), 100, true)
            : $existing['category_en'];
        $summaryMr = array_key_exists('summary_mr', $payload) ? trim((string)$payload['summary_mr']) : (array_key_exists('summary', $payload) ? trim((string)$payload['summary']) : $existing['summary_mr']);
        $summaryEn = array_key_exists('summary_en', $payload) || array_key_exists('summaryEn', $payload)
            ? Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true)
            : $existing['summary_en'];
        $pdfUrl = array_key_exists('pdf_url', $payload) ? trim((string)$payload['pdf_url']) : (array_key_exists('pdfPlaceholderUrl', $payload) ? trim((string)$payload['pdfPlaceholderUrl']) : $existing['pdf_url']);
        $coverUrl = array_key_exists('cover_image_url', $payload) ? trim((string)$payload['cover_image_url']) : (array_key_exists('coverImageUrl', $payload) ? trim((string)$payload['coverImageUrl']) : $existing['cover_image_url']);
        $hasDispOrd = array_key_exists('display_order', $payload) || array_key_exists('displayOrder', $payload);
        $rawDispOrd = array_key_exists('display_order', $payload) ? $payload['display_order'] : ($payload['displayOrder'] ?? null);
        if ($hasDispOrd && $rawDispOrd !== null && $rawDispOrd !== '') {
            $dispOrd = Validate::nonNegativeInt($rawDispOrd);
            if ($dispOrd === null) {
                Response::error('क्रम क्रमांक ० किंवा त्यापेक्षा मोठा पूर्णांक असावा. (Display order must be a non-negative integer.)', 400);
            }
        } else {
            $dispOrd = (int)$existing['display_order'];
        }
        $pub = array_key_exists('published', $payload) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];

        if (empty($titleMr)) {
            Response::error('अहवाल शीर्षक (मराठी) आवश्यक आहे. (Marathi report title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('अहवाल शीर्षक २५५ अक्षरांपेक्षा लहान असावे.', 400);
        }
        if (empty($periodMr)) {
            Response::error('कालावधी (मराठी) आवश्यक आहे. (Period/year is required.)', 400);
        }
        if (mb_strlen($periodMr, 'UTF-8') > 100) {
            Response::error('कालावधी १०० अक्षरांपेक्षा लहान असावा.', 400);
        }
        if (empty($summaryMr)) {
            Response::error('अहवाल सारांश (मराठी) आवश्यक आहे.', 400);
        }

        if (!empty($pdfUrl) && $pdfUrl !== '#') {
            if (!Validate::pdfUrl($pdfUrl)) {
                Response::error('वैध PDF फाइल लिंक आवश्यक आहे. (Valid PDF link or server path is required.)', 400);
            }
        } else {
            $pdfUrl = '#';
        }

        if (!empty($coverUrl)) {
            if (!Validate::imageUrl($coverUrl)) {
                Response::error('कव्हर फोटोसाठी वैध इमेज लिंक आवश्यक आहे. (Valid cover image URL is required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        return [
            'title_mr'        => $titleMr,
            'title_en'        => $titleEn,
            'period_mr'       => $periodMr,
            'period_en'       => $periodEn,
            'report_date'     => $reportDate,
            'file_size'       => $fileSize,
            'category_mr'     => $catMr,
            'category_en'     => $catEn,
            'summary_mr'      => $summaryMr,
            'summary_en'      => $summaryEn,
            'pdf_url'         => $pdfUrl,
            'cover_image_url' => $coverUrl,
            'display_order'   => $dispOrd,
            'published'       => $pub,
        ];
    }
];
