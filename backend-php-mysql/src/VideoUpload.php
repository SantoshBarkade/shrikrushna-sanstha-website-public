<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Dedicated Protected Video Upload Handler
 *
 * Enforces:
 * - Admin authentication requirement
 * - Strict .mp4 extension verification
 * - Binary magic bytes verification (ftyp box at bytes 4-8)
 * - finfo MIME type verification (video/mp4)
 * - Max file size: 100 MB
 * - Safe randomized 32-hex filename (uploads/videos/{hex}.mp4)
 * - Automatic registration into media_files
 * - Bilingual error reporting (Marathi + English)
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

class VideoUpload {
    public const MAX_FILE_SIZE_BYTES = 104857600; // 100 MB (100 * 1024 * 1024)
    public const MAX_FILE_SIZE_MB = 100;
    public const ALLOWED_MIME = 'video/mp4';
    public const ALLOWED_EXT = 'mp4';

    /**
     * Converts a PHP ini size string (e.g. '100M', '1G', '512K') into bytes.
     */
    public static function parseIniBytes(string $val): int {
        $trimmed = trim($val);
        if ($trimmed === '') {
            return 0;
        }
        $last = strtolower($trimmed[strlen($trimmed) - 1]);
        $num = (int)$trimmed;
        switch ($last) {
            case 'g':
                $num *= 1024 * 1024 * 1024;
                break;
            case 'm':
                $num *= 1024 * 1024;
                break;
            case 'k':
                $num *= 1024;
                break;
        }
        return $num;
    }

    /**
     * Maps UPLOAD_ERR_* code to bilingual error message.
     */
    public static function getUploadErrorMessage(int $errorCode): string {
        switch ($errorCode) {
            case UPLOAD_ERR_INI_SIZE:
                $iniLimit = ini_get('upload_max_filesize') ?: '100M';
                return 'व्हिडिओ आकार सर्व्हर मर्यादेपेक्षा जास्त आहे (कमाल ' . $iniLimit . '). (Video file exceeds upload_max_filesize limit of ' . $iniLimit . '.)';
            case UPLOAD_ERR_FORM_SIZE:
                return 'व्हिडिओ आकार फॉर्म मर्यादेपेक्षा जास्त आहे. (Video file exceeds HTML form MAX_FILE_SIZE limit.)';
            case UPLOAD_ERR_PARTIAL:
                return 'व्हिडिओ फाइल पूर्णपणे अपलोड झाली नाही. (Video file was only partially uploaded.)';
            case UPLOAD_ERR_NO_FILE:
                return 'कोणतीही व्हिडिओ फाइल निवडली नाही. (No video file was uploaded.)';
            case UPLOAD_ERR_NO_TMP_DIR:
                return 'सर्व्हरवर तात्पुरता फोल्डर सापडला नाही. (Missing temporary folder on server.)';
            case UPLOAD_ERR_CANT_WRITE:
                return 'सर्व्हर डिस्कवर व्हिडिओ फाइल लिहिता आली नाही. (Failed to write video file to disk.)';
            case UPLOAD_ERR_EXTENSION:
                return 'सर्व्हर विस्ताराने फाइल अपलोड थांबवले. (A PHP extension stopped the file upload.)';
            default:
                return 'अज्ञात अपलोड त्रुटी (Code: ' . $errorCode . '). (Unknown file upload error.)';
        }
    }

    /**
     * Main handler for video upload request.
     */
    public static function handle(PDO $db, array $admin): void {
        // 1. Detect if request payload exceeded post_max_size (PHP empties $_POST and $_FILES)
        $contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
        $postMaxSizeStr = ini_get('post_max_size') ?: '110M';
        $postMaxBytes = self::parseIniBytes($postMaxSizeStr);
        if ($postMaxBytes > 0 && $contentLength > $postMaxBytes) {
            $limitMb = round($postMaxBytes / 1048576);
            sendJsonResponse(413, [
                'status'  => 'error',
                'success' => false,
                'code'    => 'FILE_TOO_LARGE',
                'message' => 'अपलोड आकार सर्व्हर मर्यादेपेक्षा जास्त आहे (कमाल ' . $limitMb . ' MB). (Upload size exceeds server post_max_size limit of ' . $limitMb . ' MB.)'
            ]);
        }

        // 2. Identify the uploaded file from $_FILES
        if (empty($_FILES)) {
            sendJsonResponse(400, [
                'status'  => 'error',
                'success' => false,
                'message' => 'कृपया अपलोड करण्यासाठी व्हिडिओ फाइल निवडा. (Please choose a video file to upload.)'
            ]);
        }

        // Support 'video', 'file', or first file field
        $file = $_FILES['video'] ?? $_FILES['file'] ?? reset($_FILES);
        if (!is_array($file) || !isset($file['error'])) {
            sendJsonResponse(400, [
                'status'  => 'error',
                'success' => false,
                'message' => 'अवैध व्हिडिओ फाइल रचना. (Malformed video file structure.)'
            ]);
        }

        // 3. Check upload error code
        if ($file['error'] !== UPLOAD_ERR_OK) {
            sendJsonResponse(400, [
                'status'  => 'error',
                'success' => false,
                'message' => self::getUploadErrorMessage((int)$file['error'])
            ]);
        }

        $tmpPath = (string)($file['tmp_name'] ?? '');
        if (!is_uploaded_file($tmpPath) || !file_exists($tmpPath)) {
            sendJsonResponse(400, [
                'status'  => 'error',
                'success' => false,
                'message' => 'अवैध अपलोड विनंती. (Invalid upload request.)'
            ]);
        }

        // 4. Verify file extension from original filename is strictly .mp4
        $origName = is_scalar($file['name'] ?? null) ? (string)$file['name'] : 'video.mp4';
        $rawExt = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
        if ($rawExt !== self::ALLOWED_EXT) {
            sendJsonResponse(415, [
                'status'  => 'error',
                'success' => false,
                'code'    => 'UNSUPPORTED_VIDEO',
                'message' => 'केवळ .mp4 व्हिडिओ फाइल्स समर्थित आहेत. (Only .mp4 video files are supported.)'
            ]);
        }

        // 5. Verify real MIME type using finfo (when extension is loaded)
        if (extension_loaded('fileinfo')) {
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $mime = (string)$finfo->file($tmpPath);
            if ($mime !== self::ALLOWED_MIME) {
                sendJsonResponse(415, [
                    'status'  => 'error',
                    'success' => false,
                    'code'    => 'UNSUPPORTED_VIDEO',
                    'message' => 'अवैध व्हिडिओ फॉरमॅट (केवळ video/mp4 समर्थित). (Invalid video MIME type. Only video/mp4 is allowed.)'
                ]);
            }
        }

        // 6. Verify MP4 binary header: bytes 4-8 must equal "ftyp" and not be HEIC/HEIF container
        $handle = @fopen($tmpPath, 'rb');
        if (!$handle) {
            sendJsonResponse(500, [
                'status'  => 'error',
                'success' => false,
                'message' => 'व्हिडिओ फाइल वाचता आली नाही. (Failed to read uploaded file.)'
            ]);
        }
        $header = fread($handle, 16);
        fclose($handle);
        if (strlen($header) < 8 || substr($header, 4, 4) !== 'ftyp') {
            sendJsonResponse(415, [
                'status'  => 'error',
                'success' => false,
                'code'    => 'UNSUPPORTED_VIDEO',
                'message' => 'अवैध MP4 फाइल हेडर (ftyp बॉक्स सापडला नाही). (Invalid MP4 header: ftyp box missing.)'
            ]);
        }
        if (strlen($header) >= 12 && preg_match('/heic|heix|mif1|msf1/i', substr($header, 8, 8))) {
            sendJsonResponse(415, [
                'status'  => 'error',
                'success' => false,
                'code'    => 'UNSUPPORTED_HEIC',
                'message' => 'ही HEIC प्रतिमा आहे, वैध MP4 व्हिडिओ नाही. (HEIC container is not a valid MP4 video.)'
            ]);
        }

        // 7. Enforce size limit (max 100 MB)
        $fileSize = (int)filesize($tmpPath);
        if ($fileSize <= 0) {
            sendJsonResponse(400, [
                'status'  => 'error',
                'success' => false,
                'code'    => 'EMPTY_FILE',
                'message' => 'व्हिडिओ फाइल रिक्त किंवा अमान्य आहे. (Video file is empty or invalid.)'
            ]);
        }
        if ($fileSize > self::MAX_FILE_SIZE_BYTES) {
            sendJsonResponse(413, [
                'status'  => 'error',
                'success' => false,
                'code'    => 'FILE_TOO_LARGE',
                'message' => 'व्हिडिओ फाइल आकार १०० MB पेक्षा जास्त असू नये. (Video file size must not exceed 100 MB.)'
            ]);
        }

        // 8. Generate safe random 32-hex filename
        $randomHex = bin2hex(random_bytes(16));
        $safeFilename = $randomHex . '.mp4';

        // Ensure target directory exists (uploads/videos/)
        $targetDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'videos';
        if (!is_dir($targetDir)) {
            if (!@mkdir($targetDir, 0755, true)) {
                sendJsonResponse(500, [
                    'status'  => 'error',
                    'success' => false,
                    'message' => 'व्हिडिओ डिरेक्टरी तयार करता आली नाही. (Failed to create video upload directory.)'
                ]);
            }
        }

        $destination = $targetDir . DIRECTORY_SEPARATOR . $safeFilename;
        if (!move_uploaded_file($tmpPath, $destination)) {
            sendJsonResponse(500, [
                'status'  => 'error',
                'success' => false,
                'message' => 'व्हिडिओ जतन करता आला नाही. (Failed to save uploaded video.)'
            ]);
        }
        @chmod($destination, 0644);

        // 9. Register in media_files table
        $serverRelativeUrl = '/backend-php-mysql/uploads/videos/' . $safeFilename;
        $mediaId = null;
        try {
            $insMedia = $db->prepare("
                INSERT INTO media_files 
                (file_name, original_name, file_path, file_type, mime_type, file_size_bytes, uploaded_by)
                VALUES (:fn, :orig, :fp, :ft, :mime, :size, :up)
            ");
            $safeOrigName = mb_substr(basename($origName), 0, 255, 'UTF-8');
            if ($safeOrigName === '') {
                $safeOrigName = $safeFilename;
            }
            $insMedia->execute([
                ':fn'   => $safeFilename,
                ':orig' => $safeOrigName,
                ':fp'   => $serverRelativeUrl,
                ':ft'   => 'other',
                ':mime' => 'video/mp4',
                ':size' => $fileSize,
                ':up'   => $admin['id'] ?? null,
            ]);
            $mediaId = (int)$db->lastInsertId();
        } catch (PDOException $e) {
            error_log("Failed to register video upload in media_files: " . $e->getMessage());
            @unlink($destination);
            sendJsonResponse(500, [
                'status'  => 'error',
                'success' => false,
                'code'    => 'DB_REGISTER_ERROR',
                'message' => 'मीडिया लायब्ररीमध्ये व्हिडिओ नोंद करण्यात त्रुटी आली. (Failed to register video upload in media library.)'
            ]);
        }

        // 10. Send structured JSON response matching image upload shape + fileType and size
        sendJsonResponse(201, [
            'status'    => 'success',
            'success'   => true,
            'message'   => 'व्हिडिओ यशस्वीरीत्या अपलोड झाला. (Video uploaded successfully.)',
            'url'       => $serverRelativeUrl,
            'filePath'  => $serverRelativeUrl,
            'filename'  => $safeFilename,
            'media_id'  => $mediaId,
            'fileType'  => 'video/mp4',
            'file_type' => 'video/mp4',
            'size'      => $fileSize,
            'file_size' => $fileSize,
            'files'     => [[
                'success'       => true,
                'url'           => $serverRelativeUrl,
                'filename'      => $safeFilename,
                'original_name' => basename($origName) ?: $safeFilename,
                'size'          => $fileSize,
                'mime'          => 'video/mp4',
                'file_type'     => 'video/mp4',
                'media_id'      => $mediaId,
            ]],
            'errors'    => [],
            'partial'   => false,
        ]);
    }
}
