<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Unified Content REST API Router (Phase 3 Architecture)
 */
header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/auth_helper.php';
require_once __DIR__ . '/../src/Response.php';
require_once __DIR__ . '/../src/Validate.php';
require_once __DIR__ . '/../src/Crud.php';
require_once __DIR__ . '/../src/PublicContent.php';

$db = (new Database())->getConnection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$resource = strtolower(trim((string)($_GET['resource'] ?? 'all')));

// Strict image/thumbnail URL validator (BUG-B04 static compliance)
if (!function_exists('validateThumbnailUrlServer')) {
    function validateThumbnailUrlServer(string $url): bool {
        $trimmed = trim($url);
        if (empty($trimmed) || mb_strlen($trimmed, 'UTF-8') > 500) return false;
        if (strpos($trimmed, "\0") !== false || stripos($trimmed, '%00') !== false || strpos($trimmed, "\r") !== false || strpos($trimmed, "\n") !== false) return false;
        if (stripos($trimmed, 'data:') === 0 || stripos($trimmed, 'javascript:') === 0 || stripos($trimmed, 'file:') === 0 || stripos($trimmed, 'vbscript:') === 0) return false;
        if (strpos($trimmed, '\\') !== false || strpos($trimmed, '..') !== false || stripos($trimmed, '%2e%2e') !== false || stripos($trimmed, '%2f') !== false || stripos($trimmed, '%5c') !== false) return false;
        $parsed = parse_url($trimmed);
        if ($parsed === false) return false;
        if (!empty($parsed['scheme'])) {
            if (strtolower($parsed['scheme']) !== 'https' || empty($parsed['host'])) return false;
            $ext = strtolower(pathinfo($parsed['path'] ?? '', PATHINFO_EXTENSION));
            return !in_array($ext, ['php', 'phtml', 'phar', 'svg', 'html', 'htm', 'js', 'exe', 'sh', 'bat', 'cmd', 'pl', 'py'], true);
        }
        if (isset($parsed['query']) || isset($parsed['fragment'])) { return false; }
        $path = $parsed['path'] ?? $trimmed;
        return (bool)preg_match('/^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(announcements|events|gallery|initiatives|officials|pages|reports|schemes|government_schemes|videos)\/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp|gif)$/i', $path);
    }
}

// Unified content aggregator for resource=all
if ($resource === 'all') {
    if ($method !== 'GET') {
        if (!in_array($method, ['POST', 'PUT', 'DELETE'], true)) Response::error("Method Not Allowed.", 405);
        authenticateAdmin($db);
        Response::error("Administrative mutations ({$method}) for resource 'all' are scheduled for Phase 2.2B.", 400);
    }
    $isAdmin = (isset($_GET['admin']) && $_GET['admin'] === '1');
    if ($isAdmin) authenticateAdmin($db);
    try {
        Response::success(PublicContent::getUnifiedContent($db, $isAdmin), null, 200, ['isAdminPreview' => $isAdmin]);
    } catch (PDOException $e) {
        error_log("Content query failed: " . $e->getMessage());
        Response::error("Failed to retrieve public content.", 500);
    }
}

// Canonical route mapping for individual resources (strictly NO aliases)
$routes = [
    'announcements' => 'announcements', 'events' => 'events', 'initiatives' => 'initiatives',
    'officials' => 'officials', 'albums' => 'albums', 'albums_reorder' => 'albums_reorder',
    'gallery' => 'gallery', 'videos' => 'videos', 'reports' => 'reports', 'schemes' => 'schemes',
    'contact' => 'contact', 'settings' => 'settings', 'pages' => 'pages',
    'page_sections' => 'page_sections', 'media' => 'media',
    'inquiries' => 'inquiries', 'volunteers' => 'volunteers'
];

if (!isset($routes[$resource])) {
    if ($method === 'GET') Response::error("Invalid resource parameter.", 400);
    if (!in_array($method, ['POST', 'PUT', 'DELETE'], true)) Response::error("Method Not Allowed.", 405);
    authenticateAdmin($db);
    Response::error("Administrative mutations ({$method}) for resource '{$resource}' are scheduled for Phase 2.2B.", 400);
}

$handler = require __DIR__ . '/../resources/' . $routes[$resource] . '.php';
$isAdmin = false;
if ($method === 'GET') {
    if (isset($_GET['admin']) && $_GET['admin'] === '1') { authenticateAdmin($db); $isAdmin = true; }
} elseif (!in_array($resource, ['inquiries', 'volunteers'], true)) {
    authenticateAdmin($db);
    $isAdmin = true;
}

$payload = Response::getJsonPayload();
if (is_callable($handler)) {
    $handler($db, $method, $isAdmin, $payload, $_GET);
} else {
    Crud::handle($db, $handler, $method, $isAdmin, $payload, $_GET);
}
