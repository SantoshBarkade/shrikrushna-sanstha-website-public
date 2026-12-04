<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Resource configuration and handlers for Government Schemes
 */

return [
    'table' => 'government_schemes',
    'select_columns' => [
        'id', 'title_mr', 'title_en', 'department_mr', 'department_en',
        'beneficiary_category_mr', 'beneficiary_category_en',
        'summary_mr', 'summary_en', 'eligibility_mr', 'eligibility_en',
        'documents_required_mr', 'documents_required_en',
        'benefits_mr', 'benefits_en', 'official_portal_url',
        'cover_image_url', 'display_order', 'published', 'featured'
    ],
    'order_by' => 'display_order ASC, created_at DESC',
    'published_column' => 'published',
    'casts' => [
        'display_order' => 'int',
        'published'     => 'int',
        'featured'      => 'int'
    ],
    'messages' => [
        'not_found'   => 'शासकीय योजना सापडली नाही. (Scheme not found.)',
        'id_required' => 'शासकीय योजना आयडी आवश्यक आहे. (Scheme ID is required.)',
        'created'     => 'शासकीय योजना यशस्वीरीत्या जतन केली. (Government scheme successfully created.)',
        'updated'     => 'शासकीय योजना अद्ययावत केली. (Scheme successfully updated.)',
        'deleted'     => 'शासकीय योजना यशस्वीरीत्या हटवली. (Scheme successfully deleted.)',
    ],
    'beforeCreate' => function (array $payload): array {
        $titleMr = trim((string)($payload['title_mr'] ?? ($payload['title'] ?? '')));
        $titleEn = Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true);
        $deptMr = trim((string)($payload['department_mr'] ?? ($payload['department'] ?? '')));
        $deptEn = Validate::optionalEnglishText($payload['department_en'] ?? ($payload['departmentEn'] ?? null), 150, true);
        $benCatMr = trim((string)($payload['beneficiary_category_mr'] ?? ($payload['beneficiaryCategory'] ?? '')));
        $benCatEn = Validate::optionalEnglishText($payload['beneficiary_category_en'] ?? ($payload['beneficiaryCategoryEn'] ?? null), 100, true);
        $summaryMr = trim((string)($payload['summary_mr'] ?? ($payload['summary'] ?? '')));
        $summaryEn = Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true);
        $eligMr = trim((string)($payload['eligibility_mr'] ?? ($payload['eligibility'] ?? '')));
        $eligEn = Validate::optionalEnglishText($payload['eligibility_en'] ?? ($payload['eligibilityEn'] ?? null), 0, true);
        $docsMr = trim((string)($payload['documents_required_mr'] ?? ($payload['documentsRequired'] ?? '')));
        $docsEn = Validate::optionalEnglishText($payload['documents_required_en'] ?? ($payload['documentsRequiredEn'] ?? null), 0, true);
        $benefitsMr = trim((string)($payload['benefits_mr'] ?? ($payload['benefits'] ?? '')));
        $benefitsEn = Validate::optionalEnglishText($payload['benefits_en'] ?? ($payload['benefitsEn'] ?? null), 0, true);
        $portalUrl = trim((string)($payload['official_portal_url'] ?? ($payload['officialPortalUrl'] ?? '')));
        $coverUrl = trim((string)($payload['cover_image_url'] ?? ($payload['coverImageUrl'] ?? '')));
        $dispOrd = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : 0);
        $pub = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : 1;
        $feat = isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : 0;

        if (empty($titleMr)) {
            Response::error('शासकीय योजनेचे नाव (मराठी) आवश्यक आहे. (Scheme title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('शासकीय योजनेचा सारांश (मराठी) आवश्यक आहे. (Scheme summary is required.)', 400);
        }

        if (!empty($portalUrl)) {
            if (!Validate::externalHttpsUrl($portalUrl, 500)) {
                Response::error('अधिकृत पोर्टलसाठी वैध HTTPS लिंक आवश्यक आहे (उदा. https://example.gov.in). (Valid HTTPS portal URL <= 500 chars required.)', 400);
            }
        } else {
            $portalUrl = null;
        }

        if (empty($deptMr)) $deptMr = 'शासकीय विभाग';
        if (empty($benCatMr)) $benCatMr = 'सर्व लाभार्थी';
        if (empty($eligMr)) $eligMr = $summaryMr;
        if (empty($docsMr)) $docsMr = 'आधार कार्ड, रहिवासी दाखला';
        if (empty($benefitsMr)) $benefitsMr = $summaryMr;

        if (!empty($coverUrl)) {
            if (!Validate::thumbnailUrl($coverUrl)) {
                Response::error('कव्हर फोटोसाठी वैध HTTPS लिंक आवश्यक आहे. (Valid HTTPS cover URL required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        $newId = trim((string)($payload['id'] ?? ''));
        if (empty($newId) || !preg_match('/^[a-zA-Z0-9_\-]{3,64}$/', $newId)) {
            $newId = 'sch-' . time() . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
        }

        return [
            'id'                      => $newId,
            'title_mr'                => mb_substr($titleMr, 0, 255, 'UTF-8'),
            'title_en'                => mb_substr($titleEn, 0, 255, 'UTF-8'),
            'department_mr'           => mb_substr($deptMr, 0, 150, 'UTF-8'),
            'department_en'           => mb_substr($deptEn, 0, 150, 'UTF-8'),
            'beneficiary_category_mr' => mb_substr($benCatMr, 0, 100, 'UTF-8'),
            'beneficiary_category_en' => mb_substr($benCatEn, 0, 100, 'UTF-8'),
            'summary_mr'              => $summaryMr,
            'summary_en'              => $summaryEn,
            'eligibility_mr'          => $eligMr,
            'eligibility_en'          => $eligEn,
            'documents_required_mr'   => $docsMr,
            'documents_required_en'   => $docsEn,
            'benefits_mr'             => $benefitsMr,
            'benefits_en'             => $benefitsEn,
            'official_portal_url'     => $portalUrl,
            'cover_image_url'         => $coverUrl,
            'display_order'           => $dispOrd,
            'published'               => $pub,
            'featured'                => $feat,
        ];
    },
    'beforeUpdate' => function (array $payload, array $existing): array {
        $titleMr = isset($payload['title_mr']) ? trim((string)$payload['title_mr']) : (isset($payload['title']) ? trim((string)$payload['title']) : $existing['title_mr']);
        $titleEn = array_key_exists('title_en', $payload) || array_key_exists('titleEn', $payload)
            ? Validate::optionalEnglishText($payload['title_en'] ?? ($payload['titleEn'] ?? null), 255, true)
            : $existing['title_en'];
        $deptMr = isset($payload['department_mr']) ? trim((string)$payload['department_mr']) : (isset($payload['department']) ? trim((string)$payload['department']) : $existing['department_mr']);
        $deptEn = array_key_exists('department_en', $payload) || array_key_exists('departmentEn', $payload)
            ? Validate::optionalEnglishText($payload['department_en'] ?? ($payload['departmentEn'] ?? null), 150, true)
            : $existing['department_en'];
        $benCatMr = isset($payload['beneficiary_category_mr']) ? trim((string)$payload['beneficiary_category_mr']) : (isset($payload['beneficiaryCategory']) ? trim((string)$payload['beneficiaryCategory']) : $existing['beneficiary_category_mr']);
        $benCatEn = array_key_exists('beneficiary_category_en', $payload) || array_key_exists('beneficiaryCategoryEn', $payload)
            ? Validate::optionalEnglishText($payload['beneficiary_category_en'] ?? ($payload['beneficiaryCategoryEn'] ?? null), 100, true)
            : $existing['beneficiary_category_en'];
        $summaryMr = isset($payload['summary_mr']) ? trim((string)$payload['summary_mr']) : (isset($payload['summary']) ? trim((string)$payload['summary']) : $existing['summary_mr']);
        $summaryEn = array_key_exists('summary_en', $payload) || array_key_exists('summaryEn', $payload)
            ? Validate::optionalEnglishText($payload['summary_en'] ?? ($payload['summaryEn'] ?? null), 0, true)
            : $existing['summary_en'];
        $eligMr = isset($payload['eligibility_mr']) ? trim((string)$payload['eligibility_mr']) : (isset($payload['eligibility']) ? trim((string)$payload['eligibility']) : $existing['eligibility_mr']);
        $eligEn = array_key_exists('eligibility_en', $payload) || array_key_exists('eligibilityEn', $payload)
            ? Validate::optionalEnglishText($payload['eligibility_en'] ?? ($payload['eligibilityEn'] ?? null), 0, true)
            : $existing['eligibility_en'];
        $docsMr = isset($payload['documents_required_mr']) ? trim((string)$payload['documents_required_mr']) : (isset($payload['documentsRequired']) ? trim((string)$payload['documentsRequired']) : $existing['documents_required_mr']);
        $docsEn = array_key_exists('documents_required_en', $payload) || array_key_exists('documentsRequiredEn', $payload)
            ? Validate::optionalEnglishText($payload['documents_required_en'] ?? ($payload['documentsRequiredEn'] ?? null), 0, true)
            : $existing['documents_required_en'];
        $benefitsMr = isset($payload['benefits_mr']) ? trim((string)$payload['benefits_mr']) : (isset($payload['benefits']) ? trim((string)$payload['benefits']) : $existing['benefits_mr']);
        $benefitsEn = array_key_exists('benefits_en', $payload) || array_key_exists('benefitsEn', $payload)
            ? Validate::optionalEnglishText($payload['benefits_en'] ?? ($payload['benefitsEn'] ?? null), 0, true)
            : $existing['benefits_en'];
        $portalUrl = array_key_exists('official_portal_url', $payload)
            ? trim((string)($payload['official_portal_url'] ?? ''))
            : (array_key_exists('officialPortalUrl', $payload)
                ? trim((string)($payload['officialPortalUrl'] ?? ''))
                : ($existing['official_portal_url'] ?? ''));
        $coverUrl = array_key_exists('cover_image_url', $payload)
            ? trim((string)($payload['cover_image_url'] ?? ''))
            : (array_key_exists('coverImageUrl', $payload)
                ? trim((string)($payload['coverImageUrl'] ?? ''))
                : ($existing['cover_image_url'] ?? ''));
        $dispOrd = isset($payload['display_order']) ? (int)$payload['display_order'] : (isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : (int)$existing['display_order']);
        $pub = isset($payload['published']) ? ((bool)$payload['published'] ? 1 : 0) : (int)$existing['published'];
        $feat = isset($payload['featured']) ? ((bool)$payload['featured'] ? 1 : 0) : (int)$existing['featured'];

        if (empty($titleMr)) {
            Response::error('शासकीय योजनेचे नाव (मराठी) आवश्यक आहे. (Scheme title is required.)', 400);
        }
        if (mb_strlen($titleMr, 'UTF-8') > 255) {
            Response::error('शीर्षक २५५ अक्षरांपेक्षा लहान असावे. (Title must be <= 255 characters.)', 400);
        }
        if (empty($summaryMr)) {
            Response::error('शासकीय योजनेचा सारांश (मराठी) आवश्यक आहे. (Scheme summary is required.)', 400);
        }

        if (!empty($portalUrl)) {
            if (!Validate::externalHttpsUrl($portalUrl, 500)) {
                Response::error('अधिकृत पोर्टलसाठी वैध HTTPS लिंक आवश्यक आहे (उदा. https://example.gov.in). (Valid HTTPS portal URL <= 500 chars required.)', 400);
            }
        } else {
            $portalUrl = null;
        }

        if (!empty($coverUrl)) {
            if (!Validate::thumbnailUrl($coverUrl)) {
                Response::error('कव्हर फोटोसाठी वैध HTTPS लिंक आवश्यक आहे. (Valid HTTPS cover URL required.)', 400);
            }
        } else {
            $coverUrl = null;
        }

        return [
            'title_mr'                => mb_substr($titleMr, 0, 255, 'UTF-8'),
            'title_en'                => mb_substr($titleEn, 0, 255, 'UTF-8'),
            'department_mr'           => mb_substr($deptMr, 0, 150, 'UTF-8'),
            'department_en'           => mb_substr($deptEn, 0, 150, 'UTF-8'),
            'beneficiary_category_mr' => mb_substr($benCatMr, 0, 100, 'UTF-8'),
            'beneficiary_category_en' => mb_substr($benCatEn, 0, 100, 'UTF-8'),
            'summary_mr'              => $summaryMr,
            'summary_en'              => $summaryEn,
            'eligibility_mr'          => $eligMr,
            'eligibility_en'          => $eligEn,
            'documents_required_mr'   => $docsMr,
            'documents_required_en'   => $docsEn,
            'benefits_mr'             => $benefitsMr,
            'benefits_en'             => $benefitsEn,
            'official_portal_url'     => $portalUrl,
            'cover_image_url'         => $coverUrl,
            'display_order'           => $dispOrd,
            'published'               => $pub,
            'featured'                => $feat,
        ];
    }
];
