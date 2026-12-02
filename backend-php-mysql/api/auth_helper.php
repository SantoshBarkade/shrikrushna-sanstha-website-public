<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Centralized Administrative Authentication and Authorization Helper
 * Enforces database-backed Bearer Token validation (SHA-256 hashed).
 */

require_once __DIR__ . '/../config/database.php';

/**
 * Safely resolves the caller's client IP address.
 * Uses REMOTE_ADDR by default and only reads the first valid IP from HTTP_X_FORWARDED_FOR
 * when REMOTE_ADDR matches an explicitly configured TRUSTED_PROXIES entry.
 */
function getClientIpAddress(): string {
    $remoteAddr = trim((string)($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'));
    if (!filter_var($remoteAddr, FILTER_VALIDATE_IP)) {
        $remoteAddr = '127.0.0.1';
    }

    $trustedProxiesEnv = trim((string)getenv('TRUSTED_PROXIES'));
    if ($trustedProxiesEnv !== '') {
        $trustedProxies = array_filter(
            array_map('trim', explode(',', $trustedProxiesEnv)),
            static fn(string $ip): bool => $ip !== ''
        );

        if (in_array($remoteAddr, $trustedProxies, true) && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
            $forwardedIps = explode(',', (string)$_SERVER['HTTP_X_FORWARDED_FOR']);
            foreach ($forwardedIps as $candidate) {
                $candidateIp = trim($candidate);
                if (filter_var($candidateIp, FILTER_VALIDATE_IP)) {
                    return substr($candidateIp, 0, 45);
                }
            }
        }
    }

    return substr($remoteAddr, 0, 45);
}

/**
 * Extracts and sanitizes the Bearer token from the incoming HTTP request.
 */
function getBearerToken(): ?string {
    $header = null;

    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = trim($_SERVER['HTTP_AUTHORIZATION']);
    } elseif (isset($_SERVER['Authorization'])) {
        $header = trim($_SERVER['Authorization']);
    } elseif (function_exists('apache_request_headers')) {
        $requestHeaders = apache_request_headers();
        $requestHeaders = array_combine(
            array_map('ucwords', array_keys($requestHeaders)),
            array_values($requestHeaders)
        );
        if (isset($requestHeaders['Authorization'])) {
            $header = trim($requestHeaders['Authorization']);
        }
    }

    if (!empty($header) && preg_match('/^Bearer\s+([a-f0-9]{64})$/i', $header, $matches)) {
        return $matches[1];
    }

    return null;
}

/**
 * Authenticates the caller as an authorized administrator.
 * Validates token existence, expiration, and revocation against the database.
 * Terminates execution with HTTP 401 if validation fails.
 *
 * @param PDO $db Active PDO connection
 * @return array Authenticated admin record
 */
function authenticateAdmin(PDO $db): array {
    $token = getBearerToken();

    if (!$token) {
        http_response_code(401);
        echo json_encode([
            "status" => "error",
            "success" => false,
            "message" => "Unauthorized: Valid administrative Bearer token is required."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $tokenHash = hash('sha256', $token);

    try {
        $stmt = $db->prepare("
            SELECT t.id AS token_id, t.admin_id, t.expires_at, t.revoked_at,
                   a.id, a.username, a.full_name, a.email, a.role
            FROM admin_tokens t
            JOIN admins a ON a.id = t.admin_id
            WHERE t.token_hash = :token_hash
            LIMIT 1
        ");
        $stmt->execute([':token_hash' => $tokenHash]);
        $session = $stmt->fetch();

        if (!$session) {
            http_response_code(401);
            echo json_encode([
                "status" => "error",
                "success" => false,
                "message" => "Unauthorized: Invalid or unknown token."
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }

        if (!empty($session['revoked_at'])) {
            http_response_code(401);
            echo json_encode([
                "status" => "error",
                "success" => false,
                "message" => "Unauthorized: Token has been revoked. Please log in again."
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }

        if (strtotime($session['expires_at']) <= time()) {
            http_response_code(401);
            echo json_encode([
                "status" => "error",
                "success" => false,
                "message" => "Unauthorized: Session expired. Please log in again."
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }

        return $session;
    } catch (PDOException $e) {
        error_log("Authentication validation query failed: " . $e->getMessage());
        http_response_code(500);
        echo json_encode([
            "status" => "error",
            "success" => false,
            "message" => "Authentication service failure. Please contact support."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
}
?>
