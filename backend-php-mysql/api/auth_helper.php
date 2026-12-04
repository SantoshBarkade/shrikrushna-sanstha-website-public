<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Centralized Administrative Authentication and Authorization Helper
 * Enforces database-backed Bearer Token validation (SHA-256 hashed).
 */

if (PHP_SAPI !== 'cli') {
    $scriptFilename = (string)($_SERVER['SCRIPT_FILENAME'] ?? '');
    $scriptBase = $scriptFilename !== '' ? basename($scriptFilename) : '';
    $scriptReal = $scriptFilename !== '' ? realpath($scriptFilename) : false;
    if (
        $scriptFilename === '' ||
        $scriptBase === basename(__FILE__) ||
        $scriptReal === __FILE__
    ) {
        http_response_code(403);
        header('Content-Type: text/plain; charset=UTF-8');
        exit('Access Denied');
    }
}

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
 *
 * Checks standard HTTP_AUTHORIZATION first, then REDIRECT_HTTP_AUTHORIZATION
 * (populated by Apache mod_rewrite E=HTTP_AUTHORIZATION on shared CGI/FastCGI/cPanel hosts
 * where CGIPassAuth On may be restricted by AllowOverride), then Authorization / apache_request_headers().
 */
function getBearerToken(): ?string {
    $header = null;

    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = trim((string) $_SERVER['HTTP_AUTHORIZATION']);
    } elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $header = trim((string) $_SERVER['REDIRECT_HTTP_AUTHORIZATION']);
    } elseif (isset($_SERVER['Authorization'])) {
        $header = trim((string) $_SERVER['Authorization']);
    } elseif (function_exists('apache_request_headers')) {
        $requestHeaders = apache_request_headers();
        $requestHeaders = is_array($requestHeaders)
            ? array_combine(
                array_map('ucwords', array_keys($requestHeaders)),
                array_values($requestHeaders)
            )
            : [];
        if (isset($requestHeaders['Authorization'])) {
            $header = trim((string) $requestHeaders['Authorization']);
        }
    }

    if (!empty($header) && preg_match('/^Bearer\s+([a-f0-9]{64})$/i', $header, $matches)) {
        return $matches[1];
    }

    return null;
}

/**
 * Checks whether a UTC 'Y-m-d H:i:s' session expiry timestamp has elapsed.
 * Parses explicitly in UTC so host php.ini date.timezone settings cannot skew checks.
 */
function isUtcSessionExpired(?string $expiresAt, ?int $nowTs = null): bool {
    $trimmed = trim((string)$expiresAt);
    if ($trimmed === '') {
        return true;
    }

    $utc = new DateTimeZone('UTC');
    $parsed = DateTimeImmutable::createFromFormat('!Y-m-d H:i:s', $trimmed, $utc);
    if (!$parsed instanceof DateTimeImmutable || $parsed->format('Y-m-d H:i:s') !== $trimmed) {
        return true;
    }

    return $parsed->getTimestamp() <= ($nowTs ?? time());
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

        if (isUtcSessionExpired(isset($session['expires_at']) ? (string)$session['expires_at'] : null)) {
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
