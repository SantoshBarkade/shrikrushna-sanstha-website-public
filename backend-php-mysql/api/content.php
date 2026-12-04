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
