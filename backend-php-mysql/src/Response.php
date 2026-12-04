<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * JSON Response & Request Body Helper
 */

class Response {
    /**
     * Send standardized JSON success response.
     */
    public static function success(mixed $data = null, ?string $message = null, int $code = 200, array $extra = []): void {
        $res = [
            'status'  => 'success',
            'success' => true
        ];

        if ($message !== null && $message !== '') {
            $res['message'] = $message;
        }

        foreach ($extra as $key => $val) {
            $res[$key] = $val;
        }

        if ($data !== null) {
            $res['data'] = $data;
        }

        http_response_code($code);
        if (!headers_sent()) {
            header('Content-Type: application/json; charset=UTF-8');
            header('X-Content-Type-Options: nosniff');
            header('X-Frame-Options: SAMEORIGIN');
            header('Referrer-Policy: strict-origin-when-cross-origin');
        }
        echo json_encode($res, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        exit();
    }

    /**
     * Send standardized JSON error response.
     */
    public static function error(string $message, int $code = 400, array $extra = []): void {
        $res = [
            'status'  => 'error',
            'success' => false,
            'message' => $message
        ];

        foreach ($extra as $key => $val) {
            $res[$key] = $val;
        }

        http_response_code($code);
        if (!headers_sent()) {
            header('Content-Type: application/json; charset=UTF-8');
            header('X-Content-Type-Options: nosniff');
            header('X-Frame-Options: SAMEORIGIN');
            header('Referrer-Policy: strict-origin-when-cross-origin');
        }
        echo json_encode($res, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        exit();
    }

    /**
     * Parse raw JSON request payload safely.
     */
    public static function getJsonPayload(): array {
        $input = file_get_contents('php://input');
        if (empty($input)) {
            return [];
        }
        $decoded = json_decode($input, true);
        return is_array($decoded) ? $decoded : [];
    }
}
