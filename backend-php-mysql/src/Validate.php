<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Shared Input Validation & Security Guard Utilities
 */

class Validate {
    /**
     * Server-side validation for initiatives and event images.
     */
    public static function imageUrl(string $url): bool {
        $trimmed = trim($url);
        if (empty($trimmed) || mb_strlen($trimmed, 'UTF-8') > 500) {
            return false;
        }

        if (strpos($trimmed, "\0") !== false || stripos($trimmed, '%00') !== false ||
            strpos($trimmed, "\r") !== false || strpos($trimmed, "\n") !== false) {
            return false;
        }

        if (stripos($trimmed, 'data:') === 0 || stripos($trimmed, 'javascript:') === 0 || 
            stripos($trimmed, 'file:') === 0 || stripos($trimmed, 'vbscript:') === 0) {
            return false;
        }

        if (strpos($trimmed, '\\') !== false || strpos($trimmed, '..') !== false ||
            stripos($trimmed, '%2e%2e') !== false || stripos($trimmed, '%2f') !== false || stripos($trimmed, '%5c') !== false) {
            return false;
        }

        $parsed = parse_url($trimmed);
        if ($parsed === false) {
            return false;
        }

        if (!empty($parsed['scheme'])) {
            if (strtolower($parsed['scheme']) !== 'https') {
                return false;
            }
            if (empty($parsed['host'])) {
                return false;
            }
            $ext = strtolower(pathinfo($parsed['path'] ?? '', PATHINFO_EXTENSION));
            if ($ext !== '') {
                $blockedExts = ['php', 'phtml', 'phar', 'svg', 'html', 'htm', 'js', 'exe', 'sh', 'bat', 'cmd', 'pl', 'py'];
                if (in_array($ext, $blockedExts, true)) {
                    return false;
                }
            }
            return true;
        }

        if (isset($parsed['query']) || isset($parsed['fragment'])) {
            return false;
        }

        $path = $parsed['path'] ?? $trimmed;
        return self::isAllowedRelativeUploadImagePath($path);
    }

    /**
     * Validates relative upload image paths against the allowed media subdirectories.
     */
    private static function isAllowedRelativeUploadImagePath(string $path): bool {
        $pattern = '/^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(announcements|events|gallery|initiatives|officials|pages|reports|schemes|government_schemes|videos)\/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp|gif)$/i';

        return (bool)preg_match($pattern, $path);
    }

    /**
     * Server-side validation for thumbnail and cover image URLs.
     */
    public static function thumbnailUrl(string $url): bool {
        $trimmed = trim($url);
        if (empty($trimmed) || mb_strlen($trimmed, 'UTF-8') > 500) {
            return false;
        }

        if (strpos($trimmed, "\0") !== false || stripos($trimmed, '%00') !== false ||
            strpos($trimmed, "\r") !== false || strpos($trimmed, "\n") !== false) {
            return false;
        }

        if (stripos($trimmed, 'data:') === 0 || stripos($trimmed, 'javascript:') === 0 || 
            stripos($trimmed, 'file:') === 0 || stripos($trimmed, 'vbscript:') === 0) {
            return false;
        }

        if (strpos($trimmed, '\\') !== false || strpos($trimmed, '..') !== false ||
            stripos($trimmed, '%2e%2e') !== false || stripos($trimmed, '%2f') !== false || stripos($trimmed, '%5c') !== false) {
            return false;
        }

        $parsed = parse_url($trimmed);
        if ($parsed === false) {
            return false;
        }

        if (!empty($parsed['scheme'])) {
            if (strtolower($parsed['scheme']) !== 'https') {
                return false;
            }
            if (empty($parsed['host'])) {
                return false;
            }
            $ext = strtolower(pathinfo($parsed['path'] ?? '', PATHINFO_EXTENSION));
            if ($ext !== '') {
                $blockedExts = ['php', 'phtml', 'phar', 'svg', 'html', 'htm', 'js', 'exe', 'sh', 'bat', 'cmd', 'pl', 'py'];
                if (in_array($ext, $blockedExts, true)) {
                    return false;
                }
            }
            return true;
        }

        if (isset($parsed['query']) || isset($parsed['fragment'])) {
            return false;
        }

        $path = $parsed['path'] ?? $trimmed;
        return self::isAllowedRelativeUploadImagePath($path);
    }

    /**
     * Server-side validation for report PDF / document URLs or paths.
     */
    public static function pdfUrl(string $url): bool {
        $trimmed = trim($url);
        if (empty($trimmed) || $trimmed === '#') {
            return true;
        }
        if (mb_strlen($trimmed, 'UTF-8') > 1000) {
            return false;
        }
        if (stripos($trimmed, 'data:') === 0 || stripos($trimmed, 'javascript:') === 0 || stripos($trimmed, 'file:') === 0) {
            return false;
        }
        if (preg_match('/^\/?([a-zA-Z0-9_\-]+\/)*[a-zA-Z0-9_\-]+\.pdf$/i', $trimmed)) {
            return true;
        }
        $parsed = parse_url($trimmed);
        if (!$parsed || empty($parsed['scheme']) || empty($parsed['host'])) {
            return false;
        }
        return strtolower($parsed['scheme']) === 'https';
    }

    /**
     * Server-side validation for video URLs (YouTube, direct video formats, and local uploaded MP4s).
     */
    public static function videoUrl(string $url): array {
        $trimmed = trim($url);
        if (empty($trimmed)) {
            return ['isValid' => false, 'error' => 'व्हिडिओ लिंक आवश्यक आहे. (Video URL is required.)'];
        }

        // Null bytes or directory traversal defense
        if (str_contains($trimmed, "\0") || stripos($trimmed, '%00') !== false ||
            str_contains($trimmed, '..') || stripos($trimmed, '%2e%2e') !== false) {
            return ['isValid' => false, 'error' => 'अवैध व्हिडिओ लिंक स्वरूप. (Invalid URL format.)'];
        }

        // Accept our own uploaded video files (32-hex .mp4 in uploads/videos/)
        $pathCandidate = $trimmed;
        if (str_contains($trimmed, '://')) {
            $p = parse_url($trimmed);
            if ($p && !empty($p['path']) && ($p['scheme'] ?? '') === 'https') {
                $pathCandidate = $p['path'];
            }
        }
        if (preg_match('#^(?:/(?:backend-php-mysql/)?|backend-php-mysql/)?uploads/videos/([a-f0-9]{32})\.mp4$#i', $pathCandidate)) {
            return ['isValid' => true, 'source' => 'direct'];
        }

        $parsed = parse_url($trimmed);
        if (!$parsed || empty($parsed['scheme']) || empty($parsed['host'])) {
            return ['isValid' => false, 'error' => 'अवैध व्हिडिओ लिंक स्वरूप. (Invalid URL format.)'];
        }

        $scheme = strtolower($parsed['scheme']);
        if ($scheme !== 'https') {
            return ['isValid' => false, 'error' => 'सुरक्षित HTTPS व्हिडिओ लिंक आवश्यक आहे. (HTTPS URL is required.)'];
        }

        $host = strtolower($parsed['host']);
        $validYoutubeHosts = [
            'youtube.com',
            'www.youtube.com',
            'm.youtube.com',
            'youtu.be',
            'www.youtube-nocookie.com',
        ];

        if (in_array($host, $validYoutubeHosts, true)) {
            $videoId = null;
            if ($host === 'youtu.be') {
                $path = trim($parsed['path'] ?? '', '/');
                $segments = explode('/', $path);
                if (!empty($segments[0])) {
                    $videoId = $segments[0];
                }
            } else {
                $path = $parsed['path'] ?? '';
                if (str_starts_with($path, '/embed/')) {
                    $videoId = substr($path, 7);
                } elseif (str_starts_with($path, '/shorts/')) {
                    $videoId = substr($path, 8);
                } else {
                    parse_str($parsed['query'] ?? '', $queryParams);
                    $videoId = $queryParams['v'] ?? null;
                }
            }

            if ($videoId !== null) {
                foreach (['&', '?', '/'] as $delim) {
                    $pos = strpos($videoId, $delim);
                    if ($pos !== false) {
                        $videoId = substr($videoId, 0, $pos);
                    }
                }
            }

            if (empty($videoId) || !preg_match('/^[a-zA-Z0-9_\-]{11}$/', $videoId)) {
                return ['isValid' => false, 'error' => 'अवैध YouTube व्हिडिओ आयडी. (Invalid YouTube Video ID.)'];
            }

            return ['isValid' => true, 'source' => 'youtube', 'videoId' => $videoId];
        }

        // Direct Video validation
        $path = strtolower($parsed['path'] ?? '');
        $validExts = ['.mp4', '.webm', '.mov', '.m4v'];
        $hasValidExt = false;
        foreach ($validExts as $ext) {
            if (str_ends_with($path, $ext)) {
                $hasValidExt = true;
                break;
            }
        }

        if ($hasValidExt) {
            return ['isValid' => true, 'source' => 'direct'];
        }

        return [
            'isValid' => false,
            'error' => 'केवळ अधिकृत YouTube किंवा थेट .mp4/.webm/.mov/.m4v HTTPS व्हिडिओ लिंक्स समर्थित आहेत. (Only official YouTube or direct HTTPS video links are supported.)'
        ];
    }

    /**
     * Strict boolean casting helper.
     */
    public static function boolean(mixed $val, bool $default = false): int {
        if ($val === null) {
            return $default ? 1 : 0;
        }
        return (bool)$val ? 1 : 0;
    }

    /**
     * Strict integer casting helper.
     */
    public static function integer(mixed $val, int $default = 0): int {
        if ($val === null || $val === '') {
            return $default;
        }
        return (int)$val;
    }

    /**
     * Shared helper for optional English text fields.
     * Trims input, checks maximum length if specified, and returns '' (if column is NOT NULL)
     * or null (if column is nullable) when empty.
     */
    public static function optionalEnglishText(mixed $val, int $maxLength = 0, bool $notNullColumn = true): ?string {
        if ($val === null) {
            return $notNullColumn ? '' : null;
        }
        $trimmed = trim((string)$val);
        if ($maxLength > 0 && mb_strlen($trimmed, 'UTF-8') > $maxLength) {
            Response::error("English text exceeds maximum length of {$maxLength} characters.", 400);
        }
        if ($trimmed === '') {
            return $notNullColumn ? '' : null;
        }
        return $trimmed;
    }
}
