<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Upload Helper & Validation Service
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

class UploadHelper {
    public const MAX_IMAGE_SIZE_BYTES = 5242880; // 5 MB
    public const MAX_IMAGE_SIZE_MB = 5;
    public const MAX_PDF_SIZE_BYTES = 15728640; // 15 MB
    public const MAX_PDF_SIZE_MB = 15;
    public const MAX_VIDEO_SIZE_BYTES = 104857600; // 100 MB
    public const MAX_VIDEO_SIZE_MB = 100;
    public const MAX_UPLOAD_FILES_PER_REQUEST = 20;
    public const MAX_IMAGE_MEGAPIXELS = 40; // 40 Megapixels

    public const ALLOWED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'jfif', 'gif'];
    public const ALLOWED_PDF_EXTS = ['pdf'];

    public const FOLDERS_CONFIG = [
        'officials'     => ['prefix' => 'off_', 'sub' => 'officials'],
        'gallery'       => ['prefix' => 'gal_', 'sub' => 'gallery'],
        'announcements' => ['prefix' => 'ann_', 'sub' => 'announcements'],
        'events'        => ['prefix' => 'evt_', 'sub' => 'events'],
        'initiatives'   => ['prefix' => 'ini_', 'sub' => 'initiatives'],
        'reports'       => ['prefix' => 'rep_', 'sub' => 'reports'],
        'pages'         => ['prefix' => 'pag_', 'sub' => 'pages'],
        'schemes'       => ['prefix' => 'sch_', 'sub' => 'schemes'],
        'videos'        => ['prefix' => 'vid_', 'sub' => 'videos'],
        'general'       => ['prefix' => 'med_', 'sub' => 'pages'],
    ];

    public static function parseIniBytes(string $val): int {
        $trimmed = trim($val);
        if ($trimmed === '') return 0;
        $last = strtolower($trimmed[strlen($trimmed) - 1]);
        $num = (int)$trimmed;
        switch ($last) {
            case 'g': return $num * 1024 * 1024 * 1024;
            case 'm': return $num * 1024 * 1024;
            case 'k': return $num * 1024;
            default:  return $num;
        }
    }

    public static function checkPostMaxSizeExceeded(): bool {
        if (!empty($_FILES)) return false;
        $contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
        if ($contentLength <= 0) return false;
        $postMax = self::parseIniBytes((string)ini_get('post_max_size'));
        return ($postMax > 0 && $contentLength > $postMax);
    }

    public static function findPdfMagicOffset(string $sample): int {
        $pos = strpos($sample, '%PDF-');
        return ($pos !== false && $pos <= 1024) ? $pos : -1;
    }

    public static function processSingleUpload(
        array $file,
        string $targetDir,
        string $filePrefix,
        string $targetSubdir
    ): array {
        $origName = is_scalar($file['name'] ?? null) ? (string)$file['name'] : 'unknown';

        if (!isset($file['error']) || !empty($file['is_malformed'])) {
            return ['success' => false, 'status' => 400, 'error' => 'अवैध किंवा विकृत फाइल रचना.', 'original_name' => $origName];
        }

        switch ($file['error']) {
            case UPLOAD_ERR_OK: break;
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                return ['success' => false, 'status' => 413, 'error' => 'फाइल आकार सर्व्हर मर्यादेपेक्षा जास्त आहे.', 'original_name' => $origName];
            case UPLOAD_ERR_PARTIAL:
                return ['success' => false, 'status' => 400, 'error' => 'फाइल पूर्णपणे अपलोड झाली नाही.', 'original_name' => $origName];
            case UPLOAD_ERR_NO_FILE:
                return ['success' => false, 'status' => 400, 'error' => 'कोणतीही फाइल पाठवली नाही.', 'original_name' => $origName];
            default:
                return ['success' => false, 'status' => 500, 'error' => 'फाइल अपलोड त्रुटी (Code: ' . $file['error'] . ').', 'original_name' => $origName];
        }

        $tmpPath = $file['tmp_name'];
        if (!is_uploaded_file($tmpPath) || !file_exists($tmpPath)) {
            return ['success' => false, 'status' => 400, 'error' => 'अवैध अपलोड विनंती.', 'original_name' => $origName];
        }

        $rawExt = strtolower(pathinfo($origName, PATHINFO_EXTENSION));

        // Detect HEIC by extension immediately
        if (in_array($rawExt, ['heic', 'heif'], true)) {
            return [
                'success'       => false,
                'status'        => 415,
                'code'          => 'UNSUPPORTED_HEIC',
                'error'         => 'HEIC फोटो थेट अपलोड करता येत नाही. फोटो JPG म्हणून सेव्ह करा किंवा कॅमेरा सेटिंग्जमध्ये \'Most Compatible\' निवडा. (HEIC photos cannot be uploaded directly. Save the photo as JPG, or set Camera formats to \'Most Compatible\'.)',
                'original_name' => $origName,
            ];
        }

        if (in_array($rawExt, ['svg', 'svgz'], true)) {
            return [
                'success'       => false,
                'status'        => 415,
                'code'          => 'UNSUPPORTED_SVG',
                'error'         => 'SVG फाइल सुरक्षिततेच्या कारणास्तव अपलोड करता येत नाही. कृपया JPG, PNG, WebP किंवा GIF फोटो निवडा. (SVG images are not supported for security reasons. Choose a JPG, PNG, WebP, or GIF image.)',
                'original_name' => $origName,
            ];
        }

        $isPdfTarget = in_array($targetSubdir, ['reports', 'schemes'], true) || in_array($filePrefix, ['rep_', 'sch_', 'med_'], true);
        $allowedExts = $isPdfTarget ? array_merge(self::ALLOWED_IMAGE_EXTS, self::ALLOWED_PDF_EXTS) : self::ALLOWED_IMAGE_EXTS;

        if (!in_array($rawExt, $allowedExts, true)) {
            $allowedMsg = $isPdfTarget
                ? 'ही फाईल समर्थित नाही. PDF, JPG, PNG, WebP किंवा GIF निवडा. (This file is not supported. Please choose PDF, JPG, PNG, WebP, or GIF.)'
                : 'ही फाईल समर्थित नाही. JPG, PNG, WebP किंवा GIF फोटो निवडा. (iPhone: कॅमेरा सेटिंग्जमध्ये \'Most Compatible\' निवडा.) (This file is not supported. Please choose JPG, PNG, WebP, or GIF. iPhone: set Camera formats to \'Most Compatible\'.)';
            return ['success' => false, 'status' => 415, 'code' => 'UNSUPPORTED_FORMAT', 'error' => $allowedMsg, 'original_name' => $origName];
        }

        $isPdf = ($rawExt === 'pdf');
        $maxSizeBytes = $isPdf ? self::MAX_PDF_SIZE_BYTES : self::MAX_IMAGE_SIZE_BYTES;

        if ($file['size'] <= 0) {
            return ['success' => false, 'status' => 400, 'code' => 'EMPTY_FILE', 'error' => 'फाइल रिक्त किंवा अमान्य आहे. (File is empty or invalid.)', 'original_name' => $origName];
        }

        if ($file['size'] > $maxSizeBytes) {
            $limitMsg = $isPdf
                ? 'PDF फाइल आकार १५MB पेक्षा जास्त असू शकत नाही. (PDF size exceeds 15MB.)'
                : 'फाइल आकार ५MB पेक्षा जास्त असू शकत नाही. (Image size exceeds 5MB.)';
            return ['success' => false, 'status' => 413, 'code' => 'FILE_TOO_LARGE', 'error' => $limitMsg, 'original_name' => $origName];
        }

        $handle = @fopen($tmpPath, 'rb');
        if (!$handle) {
            return ['success' => false, 'status' => 500, 'code' => 'READ_ERROR', 'error' => 'फाइल वाचता आली नाही.', 'original_name' => $origName];
        }
        $headerBytes = fread($handle, 32);
        $fileContentSample = $headerBytes . fread($handle, 4096);
        fclose($handle);

        // Detect HEIC by ftyp brand in first 32 bytes (even if renamed to .jpg)
        if (strlen($headerBytes) >= 12 && substr($headerBytes, 4, 4) === 'ftyp' && preg_match('/heic|heix|mif1|msf1/i', substr($fileContentSample, 4, 32))) {
            return [
                'success'       => false,
                'status'        => 415,
                'code'          => 'UNSUPPORTED_HEIC',
                'error'         => 'HEIC फोटो थेट अपलोड करता येत नाही. फोटो JPG म्हणून सेव्ह करा किंवा कॅमेरा सेटिंग्जमध्ये \'Most Compatible\' निवडा. (HEIC photos cannot be uploaded directly. Save the photo as JPG, or set Camera formats to \'Most Compatible\'.)',
                'original_name' => $origName,
            ];
        }

        if (!$isPdf && preg_match('/<svg\b/i', $fileContentSample)) {
            return ['success' => false, 'status' => 415, 'code' => 'UNSUPPORTED_SVG', 'error' => 'SVG फाइल सुरक्षिततेच्या कारणास्तव अपलोड करता येत नाही. कृपया JPG, PNG, WebP किंवा GIF फोटो निवडा. (SVG images are not supported for security reasons. Choose JPG, PNG, WebP, or GIF.)', 'original_name' => $origName];
        }

        if (preg_match('/<\?(?:php|=)/i', $fileContentSample) ||
            preg_match('/<script\b/i', $fileContentSample)) {
            return ['success' => false, 'status' => 400, 'code' => 'UNSAFE_CONTENT', 'error' => 'अवैध किंवा असुरक्षित फाइल सामग्री आढळली.', 'original_name' => $origName];
        }

        if ($isPdf) {
            if (self::findPdfMagicOffset($fileContentSample) === -1) {
                return ['success' => false, 'status' => 415, 'code' => 'UNREADABLE_PDF', 'error' => 'ही PDF फाईल वाचता आली नाही. दुसरी PDF निवडा किंवा फाईल पुन्हा सेव्ह करून पाहा. (This PDF could not be read. Choose another PDF or save the file again.)', 'original_name' => $origName];
            }
            if (extension_loaded('fileinfo')) {
                $finfo = new finfo(FILEINFO_MIME_TYPE);
                $detectedMime = (string)$finfo->file($tmpPath);
                $allowedPdfMimes = ['application/pdf', 'application/x-pdf', 'application/acrobat', 'application/vnd.pdf'];
                if (!in_array($detectedMime, $allowedPdfMimes, true)) {
                    return ['success' => false, 'status' => 415, 'code' => 'UNREADABLE_PDF', 'error' => 'ही PDF फाईल वाचता आली नाही. दुसरी PDF निवडा किंवा फाईल पुन्हा सेव्ह करून पाहा.', 'original_name' => $origName];
                }
            }

            $safeFilename = $filePrefix . bin2hex(random_bytes(10)) . '.pdf';
            $destinationPath = $targetDir . DIRECTORY_SEPARATOR . $safeFilename;
            if (!@move_uploaded_file($tmpPath, $destinationPath)) {
                return ['success' => false, 'status' => 500, 'code' => 'STORAGE_ERROR', 'error' => 'PDF फाइल साठवण्यात त्रुटी.', 'original_name' => $origName];
            }
            @chmod($destinationPath, 0644);

            return [
                'success'       => true,
                'status'        => 201,
                'url'           => '/backend-php-mysql/uploads/' . $targetSubdir . '/' . $safeFilename,
                'filename'      => $safeFilename,
                'size'          => $file['size'],
                'width'         => null,
                'height'        => null,
                'mime'          => 'application/pdf',
                'original_name' => $origName,
            ];
        }

        $isJpeg = (strncmp($headerBytes, "\xFF\xD8\xFF", 3) === 0);
        $isPng  = (strncmp($headerBytes, "\x89PNG\r\n\x1a\n", 8) === 0);
        $isWebp = (strlen($headerBytes) >= 12 && strncmp($headerBytes, 'RIFF', 4) === 0 && substr($headerBytes, 8, 4) === 'WEBP');
        $isGif  = (strncmp($headerBytes, 'GIF87a', 6) === 0 || strncmp($headerBytes, 'GIF89a', 6) === 0);
        if (!$isJpeg && !$isPng && !$isWebp && !$isGif) {
            return ['success' => false, 'status' => 415, 'code' => 'UNSUPPORTED_IMAGE', 'error' => 'ही फाईल समर्थित नाही. JPG, PNG, WebP किंवा GIF फोटो निवडा. (iPhone: कॅमेरा सेटिंग्जमध्ये \'Most Compatible\' निवडा.) (This file is not supported. Please choose JPG, PNG, WebP, or GIF. iPhone: set Camera formats to \'Most Compatible\'.)', 'original_name' => $origName];
        }

        if (extension_loaded('fileinfo')) {
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $detectedMime = (string)$finfo->file($tmpPath);
            if (!in_array($detectedMime, ['image/jpeg', 'image/pjpeg', 'image/png', 'image/webp', 'image/gif'], true)) {
                return ['success' => false, 'status' => 415, 'code' => 'UNSUPPORTED_IMAGE', 'error' => 'ही फाईल समर्थित नाही. JPG, PNG, WebP किंवा GIF फोटो निवडा. (iPhone: कॅमेरा सेटिंग्जमध्ये \'Most Compatible\' निवडा.)', 'original_name' => $origName];
            }
        }

        $imageSize = @getimagesize($tmpPath);
        if (!$imageSize || empty($imageSize[0]) || empty($imageSize[1])) {
            return ['success' => false, 'status' => 415, 'error' => 'चित्र वाचता आले नाही किंवा फाइल भ्रष्ट आहे.', 'original_name' => $origName];
        }

        $width = (int)$imageSize[0];
        $height = (int)$imageSize[1];
        if (($width * $height) > (self::MAX_IMAGE_MEGAPIXELS * 1000 * 1000)) {
            return ['success' => false, 'status' => 413, 'error' => 'प्रतिमा रिझोल्यूशन मर्यादा (कमाल ४० मेगापिक्सेल) ओलांडली.', 'original_name' => $origName];
        }

        $imageType = $imageSize[2];
        $cleanExt = 'jpg';
        if ($imageType === IMAGETYPE_PNG && $isPng) {
            $cleanExt = 'png';
        } elseif ($imageType === IMAGETYPE_WEBP && $isWebp) {
            $cleanExt = 'webp';
        } elseif ($imageType === IMAGETYPE_GIF && $isGif) {
            $cleanExt = 'gif';
        } elseif ($imageType === IMAGETYPE_JPEG && $isJpeg) {
            $cleanExt = 'jpg';
        } else {
            return ['success' => false, 'status' => 415, 'error' => 'इमेज प्रकार विसंगती आढळली.', 'original_name' => $origName];
        }

        $safeFilename = $filePrefix . bin2hex(random_bytes(10)) . '.' . $cleanExt;
        $destinationPath = $targetDir . DIRECTORY_SEPARATOR . $safeFilename;
        if (!@move_uploaded_file($tmpPath, $destinationPath)) {
            return ['success' => false, 'status' => 500, 'error' => 'इमेज फाइल साठवण्यात त्रुटी.', 'original_name' => $origName];
        }
        @chmod($destinationPath, 0644);

        $resolvedMime = $cleanExt === 'png'
            ? 'image/png'
            : ($cleanExt === 'webp'
                ? 'image/webp'
                : ($cleanExt === 'gif' ? 'image/gif' : 'image/jpeg'));

        return [
            'success'       => true,
            'status'        => 201,
            'url'           => '/backend-php-mysql/uploads/' . $targetSubdir . '/' . $safeFilename,
            'filename'      => $safeFilename,
            'size'          => $file['size'],
            'width'         => $width,
            'height'        => $height,
            'mime'          => $resolvedMime,
            'original_name' => $origName,
        ];
    }
}
