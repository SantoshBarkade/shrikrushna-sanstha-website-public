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

        // Block protocol-relative URLs (//host/path)
        if (str_starts_with($trimmed, '//')) {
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
            if (empty($parsed['host']) || !self::isValidHostname((string)$parsed['host'])) {
                return false;
            }
            if (preg_match('/[\s<>"\']/', (string)($parsed['path'] ?? '') . (string)($parsed['query'] ?? '') . (string)($parsed['fragment'] ?? ''))) {
                return false;
            }
            $rawPath = (string)($parsed['path'] ?? '');
            $trimmedPath = rtrim($rawPath, '/');
            $ext = strtolower(pathinfo($trimmedPath, PATHINFO_EXTENSION));
            if ($ext !== '') {
                $blockedExts = ['php', 'phtml', 'phar', 'svg', 'svgz', 'html', 'htm', 'js', 'exe', 'sh', 'bat', 'cmd', 'pl', 'py'];
                if (in_array($ext, $blockedExts, true)) {
                    return false;
                }
            }
            if (preg_match('/\.(php|phtml|phar|svg|svgz|html|htm|js|exe|sh|bat|cmd|pl|py)(?:\/|$)/i', $rawPath)) {
                return false;
            }
            return true;
        }

        if (!empty($parsed['host']) || !empty($parsed['user']) || !empty($parsed['port']) || isset($parsed['query']) || isset($parsed['fragment'])) {
            return false;
        }

        $path = $parsed['path'] ?? $trimmed;
        return self::isAllowedRelativeUploadImagePath($path);
    }

    /**
     * Validates relative upload image paths against the allowed media subdirectories.
     */
    private static function isAllowedRelativeUploadImagePath(string $path): bool {
        $pattern = '/^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(announcements|events|gallery|initiatives|officials|pages|reports|schemes|government_schemes|videos|general)\/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp|gif)$/i';

        return (bool)preg_match($pattern, $path);
    }

    public static function isValidHostname(string $host): bool {
        $trimmed = trim($host);
        if ($trimmed === '' || preg_match('/\s/', $trimmed)) {
            return false;
        }
        // Require a domain dot (e.g. example.com) or valid IPv4 address; reject single-label junk like "wrong"
        if (filter_var($trimmed, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
            return true;
        }
        if (!str_contains($trimmed, '.')) {
            return false;
        }
        $ascii = strtolower($trimmed);
        if (str_starts_with($ascii, '.') || str_ends_with($ascii, '.') || str_contains($ascii, '..')) {
            return false;
        }
        return (bool)preg_match('/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i', $ascii);
    }

    public static function externalHttpsUrl(?string $url, int $maxLength = 500, bool $allowHttp = false): bool {
        if ($url === null) {
            return false;
        }
        $trimmed = trim($url);
        if ($trimmed === '' || mb_strlen($trimmed, 'UTF-8') > $maxLength) {
            return false;
        }
        if (preg_match('/[\s<>"\']/', $trimmed)) {
            return false;
        }
        if (!filter_var($trimmed, FILTER_VALIDATE_URL)) {
            return false;
        }
        $parsed = parse_url($trimmed);
        if (!$parsed || empty($parsed['scheme']) || empty($parsed['host'])) {
            return false;
        }
        $scheme = strtolower($parsed['scheme']);
        if ($allowHttp) {
            if ($scheme !== 'https' && $scheme !== 'http') {
                return false;
            }
        } elseif ($scheme !== 'https') {
            return false;
        }
        return self::isValidHostname((string)$parsed['host']);
    }

    public static function email(?string $email, int $maxLength = 150): bool {
        if ($email === null) {
            return false;
        }
        $trimmed = trim($email);
        if ($trimmed === '' || mb_strlen($trimmed, 'UTF-8') > $maxLength) {
            return false;
        }
        return (bool)filter_var($trimmed, FILTER_VALIDATE_EMAIL);
    }

    public static function phone(?string $phone, int $minDigits = 7, int $maxDigits = 15): bool {
        if ($phone === null) {
            return false;
        }
        $trimmed = trim($phone);
        if ($trimmed === '' || !preg_match('/^[+\d\s().-]+$/', $trimmed)) {
            return false;
        }
        $digits = preg_replace('/\D/', '', $trimmed);
        $len = strlen($digits ?? '');
        return $len >= $minDigits && $len <= $maxDigits;
    }

    public static function dateYmd(?string $date): bool {
        if ($date === null) {
            return false;
        }
        $trimmed = trim($date);
        if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $trimmed, $m)) {
            return false;
        }
        return checkdate((int)$m[2], (int)$m[3], (int)$m[1]);
    }

    public static function nonNegativeInt(mixed $value, int $max = 100000): ?int {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_bool($value) || (!is_int($value) && !preg_match('/^-?\d+$/', trim((string)$value)))) {
            return null;
        }
        $num = (int)$value;
        if ($num < 0 || $num > $max) {
            return null;
        }
        return $num;
    }

    /**
     * Server-side validation for thumbnail and cover image URLs.
     */
    public static function thumbnailUrl(string $url): bool {
        return self::imageUrl($url);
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
        if (str_starts_with($trimmed, '//')) {
            return false;
        }
        if (preg_match('/^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(reports|schemes|government_schemes|pages|general)\/[a-zA-Z0-9_\-]+\.pdf$/i', $trimmed)) {
            return true;
        }
        return self::externalHttpsUrl($trimmed, 1000);
    }

    /**
     * Server-side validation for video URLs (YouTube, direct video formats, and local uploaded MP4s).
     */
    public static function videoUrl(string $url): array {
        $trimmed = trim($url);
        if (empty($trimmed)) {
            return ['isValid' => false, 'error' => 'व्हिडिओ लिंक आवश्यक आहे. (Video URL is required.)'];
        }

        // Null bytes, directory traversal, or protocol-relative URL defense
        if (str_contains($trimmed, "\0") || stripos($trimmed, '%00') !== false ||
            str_contains($trimmed, '..') || stripos($trimmed, '%2e%2e') !== false ||
            str_starts_with($trimmed, '//')) {
            return ['isValid' => false, 'error' => 'अवैध व्हिडिओ लिंक स्वरूप. (Invalid URL format.)'];
        }

        // Accept our own uploaded video files (32-hex .mp4 in uploads/videos/)
        $pathCandidate = $trimmed;
        if (str_contains($trimmed, '://')) {
            $p = parse_url($trimmed);
            if ($p && !empty($p['path']) && strtolower((string)($p['scheme'] ?? '')) === 'https' &&
                !empty($p['host']) && self::isValidHostname((string)$p['host'])) {
                $pathCandidate = $p['path'];
            } else {
                $pathCandidate = '';
            }
        }
        if (preg_match('#^(?:/(?:backend-php-mysql/)?|backend-php-mysql/)?uploads/videos/([a-f0-9]{32})\.mp4$#i', $pathCandidate)) {
            return ['isValid' => true, 'source' => 'direct'];
        }

        $parsed = parse_url($trimmed);
        if (!$parsed || empty($parsed['scheme']) || empty($parsed['host']) || !self::isValidHostname((string)$parsed['host'])) {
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
