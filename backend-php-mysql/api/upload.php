<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Dedicated Protected Upload Endpoint
 *
 * Security & Reliability Enforcements:
 * - Requires active, unrevoked administrative Bearer token
 * - Shutdown handler prevents silent fatal OOM or execution termination
 * - post_max_size overflow detection returns HTTP 413
 * - Extension and magic bytes verification (JPEG, JFIF, PNG, WebP, GIF, PDF)
 * - 40 Megapixel limit before heavy image decoding
 * - Isolated storage with cryptographically safe randomized filenames
 * - Persistent server-relative URL returned for database storage
 * - Supports GET ?action=limits for administrative diagnostic health check
 */

ini_set('display_errors', '0');
error_reporting(E_ALL & ~E_DEPRECATED & ~E_NOTICE);

ob_start();

/**
 * Cleanly sends a JSON response with proper headers and status code.
 */
function sendJsonResponse(int $statusCode, array $data): void {
    while (ob_get_level()) {
        ob_end_clean();
    }
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=UTF-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit();
}

// Emergency shutdown handler to capture uncaught fatal errors (e.g. OOM or timeout)
register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err['type'], [E_ERROR, E_CORE_ERROR, E_COMPILE_ERROR, E_PARSE], true)) {
        error_log("Upload fatal shutdown error: " . ($err['message'] ?? 'Unknown fatal error'));
        while (ob_get_level()) {
            ob_end_clean();
        }
        http_response_code(500);
        if (!headers_sent()) {
            header('Content-Type: application/json; charset=UTF-8');
            header('X-Content-Type-Options: nosniff');
            header('X-Frame-Options: SAMEORIGIN');
        }
        echo json_encode([
            'status'  => 'error',
            'success' => false,
            'message' => 'सर्व्हर अंतर्गत त्रुटी आली. (Internal server error processing file.)'
        ], JSON_UNESCAPED_UNICODE);
    }
});

// Load environment-aware CORS and database configuration before handling preflight OPTIONS
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../src/UploadHelper.php';
require_once __DIR__ . '/auth_helper.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    // Enforce administrative authentication
    $admin = authenticateAdmin($db);
} catch (Exception $e) {
    sendJsonResponse(500, [
        'status'  => 'error',
        'success' => false,
        'message' => 'डेटाबेस प्रमाणीकरण त्रुटी. (Database authentication error.)'
    ]);
}

// Diagnostic server check endpoint: GET /upload.php?action=limits
if ($_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['action'] ?? '') === 'limits') {
    $baseUploadDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads';
    $dirChecks = [];
    foreach (UploadHelper::FOLDERS_CONFIG as $folderKey => $cfg) {
        $fullPath = $baseUploadDir . DIRECTORY_SEPARATOR . $cfg['sub'];
        $exists = is_dir($fullPath);
        $writable = $exists && is_writable($fullPath);
        $dirChecks[$folderKey] = [
            'folder'   => $cfg['sub'],
            'exists'   => $exists,
            'writable' => $writable,
        ];
    }
    // Also check videos folder
    $videosDir = $baseUploadDir . DIRECTORY_SEPARATOR . 'videos';
    $dirChecks['videos'] = [
        'folder'   => 'videos',
        'exists'   => is_dir($videosDir),
        'writable' => is_dir($videosDir) && is_writable($videosDir),
    ];

    sendJsonResponse(200, [
        'status'  => 'success',
        'success' => true,
        'server'  => [
            'php_version' => PHP_VERSION,
        ],
        'limits'  => [
            'upload_max_filesize'     => ini_get('upload_max_filesize'),
            'post_max_size'           => ini_get('post_max_size'),
            'memory_limit'            => ini_get('memory_limit'),
            'max_execution_time'      => (int)ini_get('max_execution_time'),
            'max_input_time'          => (int)ini_get('max_input_time'),
            'max_image_mb'            => UploadHelper::MAX_IMAGE_SIZE_MB,
            'max_pdf_mb'              => UploadHelper::MAX_PDF_SIZE_MB,
            'max_video_mb'            => UploadHelper::MAX_VIDEO_SIZE_MB,
            'max_batch_files'         => UploadHelper::MAX_UPLOAD_FILES_PER_REQUEST,
            'max_image_megapixels'    => UploadHelper::MAX_IMAGE_MEGAPIXELS,
            'directories'             => $dirChecks,
        ]
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(405, [
        'status'  => 'error',
        'success' => false,
        'message' => 'केवळ POST विनंत्या समर्थित आहेत. (Only POST requests are supported.)'
    ]);
}

// Check for post_max_size overflow (PHP drops $_POST and $_FILES on overflow)
if (UploadHelper::checkPostMaxSizeExceeded()) {
    sendJsonResponse(413, [
        'status'  => 'error',
        'success' => false,
        'message' => 'फाइल आकार सर्व्हर पोस्ट मर्यादेपेक्षा जास्त आहे (' . ini_get('post_max_size') . '). (Request body exceeds post_max_size.)'
    ]);
}

// Delegate video upload requests to dedicated VideoUpload handler (do not hijack cover images sent under image/images fields)
$isVideoRequest = (
    ($_POST['type'] ?? '') === 'video' ||
    ($_GET['type'] ?? '') === 'video' ||
    isset($_FILES['video']) ||
    (
        (($_POST['folder'] ?? '') === 'videos' || ($_GET['folder'] ?? '') === 'videos') &&
        !isset($_FILES['image']) &&
        !isset($_FILES['images'])
    )
);

if ($isVideoRequest) {
    require_once __DIR__ . '/../src/VideoUpload.php';
    VideoUpload::handle($db, $admin);
    exit();
}

// Resolve target folder and security prefix
$rawFolder = trim((string)($_POST['folder'] ?? $_GET['folder'] ?? $_POST['type'] ?? $_GET['type'] ?? 'officials'));
if ($rawFolder === 'news') {
    $rawFolder = 'announcements';
}
$requestedFolder = $rawFolder;
$allowedFolders = UploadHelper::FOLDERS_CONFIG;
if (!isset($allowedFolders[$requestedFolder])) {
    $requestedFolder = 'officials';
}
$folderConfig = $allowedFolders[$requestedFolder];
$targetSubdir = $folderConfig['sub'];
$filePrefix = $folderConfig['prefix'];

// Ensure target upload directory exists
$targetDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . $targetSubdir;
if (!is_dir($targetDir)) {
    if (!@mkdir($targetDir, 0755, true)) {
        sendJsonResponse(500, [
            'status'  => 'error',
            'success' => false,
            'message' => 'अपलोड डिरेक्टरी तयार करता आली नाही. (Failed to create upload destination.)'
        ]);
    }
}

// Parse uploaded files from $_FILES (both single-file and multi-file arrays)
$filesToProcess = [];
$multiFields = [];
$singleFields = [];

foreach ($_FILES as $fieldName => $fieldData) {
    if (!is_array($fieldData)) continue;
    if (isset($fieldData['name']) && is_array($fieldData['name'])) {
        $multiFields[$fieldName] = $fieldData;
    } elseif (isset($fieldData['error']) || isset($fieldData['name'])) {
        $err = $fieldData['error'] ?? UPLOAD_ERR_NO_FILE;
        if ($err !== UPLOAD_ERR_NO_FILE || !empty($fieldData['name'])) {
            $singleFields[$fieldName] = $fieldData;
        }
    }
}

const MAX_UPLOAD_FILES_PER_REQUEST = 20;

// Combined file count check
$totalCandidateCount = count($singleFields);
foreach ($multiFields as $fData) {
    $rawNames = $fData['name'];
    $totalCandidateCount += is_countable($rawNames) ? count($rawNames) : 0;
}

if ($totalCandidateCount > MAX_UPLOAD_FILES_PER_REQUEST) {
    sendJsonResponse(400, [
        'status'  => 'error',
        'success' => false,
        'message' => 'एकाच वेळी कमाल ' . MAX_UPLOAD_FILES_PER_REQUEST . ' फाइल्स अपलोड करण्याची अनुमती आहे. (Maximum ' . MAX_UPLOAD_FILES_PER_REQUEST . ' files allowed per request.)'
    ]);
}

foreach ($multiFields as $fieldName => $fData) {
    $rawNames = $fData['name'];
    $rawTypes = is_array($fData['type'] ?? null) ? $fData['type'] : [];
    $rawTmpNames = is_array($fData['tmp_name'] ?? null) ? $fData['tmp_name'] : [];
    $rawErrors = is_array($fData['error'] ?? null) ? $fData['error'] : [];
    $rawSizes = is_array($fData['size'] ?? null) ? $fData['size'] : [];

    foreach ($rawNames as $key => $nameItem) {
        $filesToProcess[] = [
            'name'         => is_scalar($nameItem) ? (string)$nameItem : 'malformed_file',
            'type'         => isset($rawTypes[$key]) && is_scalar($rawTypes[$key]) ? (string)$rawTypes[$key] : '',
            'tmp_name'     => isset($rawTmpNames[$key]) && is_scalar($rawTmpNames[$key]) ? (string)$rawTmpNames[$key] : '',
            'error'        => isset($rawErrors[$key]) && is_numeric($rawErrors[$key]) ? (int)$rawErrors[$key] : UPLOAD_ERR_NO_FILE,
            'size'         => isset($rawSizes[$key]) && is_numeric($rawSizes[$key]) ? (int)$rawSizes[$key] : 0,
            'is_malformed' => is_array($nameItem),
        ];
    }
}

foreach ($singleFields as $fieldName => $singleFile) {
    $nameVal = $singleFile['name'] ?? 'unknown';
    $filesToProcess[] = [
        'name'         => is_scalar($nameVal) ? (string)$nameVal : 'malformed_file',
        'type'         => isset($singleFile['type']) && is_scalar($singleFile['type']) ? (string)$singleFile['type'] : '',
        'tmp_name'     => isset($singleFile['tmp_name']) && is_scalar($singleFile['tmp_name']) ? (string)$singleFile['tmp_name'] : '',
        'error'        => isset($singleFile['error']) && is_numeric($singleFile['error']) ? (int)$singleFile['error'] : UPLOAD_ERR_NO_FILE,
        'size'         => isset($singleFile['size']) && is_numeric($singleFile['size']) ? (int)$singleFile['size'] : 0,
        'is_malformed' => is_array($nameVal),
    ];
}

if (empty($filesToProcess)) {
    sendJsonResponse(400, [
        'status'  => 'error',
        'success' => false,
        'message' => 'कृपया अपलोड करण्यासाठी फाइल निवडा. (Please choose a file to upload.)'
    ]);
}

$uploadedResults = [];
$failedResults = [];

// Process and securely store files (delegates to move_uploaded_file inside UploadHelper)
foreach ($filesToProcess as $fileItem) {
    $res = UploadHelper::processSingleUpload($fileItem, $targetDir, $filePrefix, $targetSubdir);
    if ($res['success']) {
        // Register in media_files
        try {
            $isPdf = str_ends_with(strtolower($res['filename']), '.pdf');
            $fileType = $isPdf ? 'document' : 'image';
            $mime = $res['mime'] ?? ($isPdf ? 'application/pdf' : 'image/jpeg');
            $insMedia = $db->prepare("
                INSERT INTO media_files 
                (file_name, original_name, file_path, file_type, mime_type, file_size_bytes, uploaded_by)
                VALUES (:fn, :orig, :fp, :ft, :mime, :size, :up)
            ");
            $safeOrigName = mb_substr(basename((string)$res['original_name']), 0, 255, 'UTF-8');
            if ($safeOrigName === '') {
                $safeOrigName = $res['filename'];
            }
            $insMedia->execute([
                ':fn'   => $res['filename'],
                ':orig' => $safeOrigName,
                ':fp'   => $res['url'],
                ':ft'   => $fileType,
                ':mime' => $mime,
                ':size' => $res['size'],
                ':up'   => $admin['id'] ?? null
            ]);
            $res['media_id'] = (int)$db->lastInsertId();
            $uploadedResults[] = $res;
        } catch (PDOException $e) {
            error_log("Failed to register upload in media_files: " . $e->getMessage());
            @unlink($targetDir . DIRECTORY_SEPARATOR . $res['filename']);
            $failedResults[] = [
                'success'       => false,
                'status'        => 500,
                'code'          => 'DB_REGISTER_ERROR',
                'error'         => 'मीडिया लायब्ररीमध्ये नोंद करण्यात त्रुटी आली. (Failed to register uploaded file in media library.)',
                'original_name' => $res['original_name'],
            ];
        }
    } else {
        $failedResults[] = $res;
    }
}

if (empty($uploadedResults)) {
    // Determine the most fitting HTTP status code for failure
    $firstFailure = $failedResults[0] ?? [];
    $failStatus = (int)($firstFailure['status'] ?? 400);
    sendJsonResponse($failStatus, [
        'status'  => 'error',
        'success' => false,
        'code'    => $firstFailure['code'] ?? 'UPLOAD_ERROR',
        'message' => $firstFailure['error'] ?? 'सर्व फाइल्सचे अपलोड अयशस्वी झाले. (All file uploads failed.)',
        'errors'  => $failedResults
    ]);
}

$firstSuccess = $uploadedResults[0];
$isPartial = !empty($failedResults);
$isPdfSuccess = (isset($firstSuccess['mime']) && $firstSuccess['mime'] === 'application/pdf') ||
                str_ends_with(strtolower((string)($firstSuccess['url'] ?? '')), '.pdf');
$successMessage = $isPdfSuccess
    ? 'PDF दस्तऐवज यशस्वीरीत्या अपलोड झाला. (PDF document uploaded successfully.)'
    : (count($uploadedResults) . ' फाइल यशस्वीरीत्या अपलोड झाली. (' . count($uploadedResults) . ' file(s) uploaded successfully.)');

sendJsonResponse(201, [
    'status'   => 'success',
    'success'  => true,
    'message'  => $successMessage,
    'url'      => $firstSuccess['url'],
    'filename' => $firstSuccess['filename'],
    'media_id' => $firstSuccess['media_id'] ?? null,
    'size'     => $firstSuccess['size'],
    'width'    => $firstSuccess['width'],
    'height'   => $firstSuccess['height'],
    'files'    => $uploadedResults,
    'errors'   => $failedResults,
    'partial'  => $isPartial
]);
