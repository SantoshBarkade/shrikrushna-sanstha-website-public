<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Official PHP + MySQL PDO Database Configuration (UTF8MB4 Marathi & English Support)
 */

// Pre-load environment if present before evaluating CORS configuration
Database::loadEnv(__DIR__ . '/../.env');

// CORS Configuration: Environment-aware origin handling (missing or empty defaults to production)
$rawEnv = trim((string)getenv('APP_ENV'));
$appEnv = strtolower($rawEnv !== '' ? $rawEnv : 'production');
$isProduction = in_array($appEnv, ['production', 'prod'], true);

if ($isProduction) {
    ini_set('display_errors', '0');
    ini_set('log_errors', '1');
}

$allowedOrigins = [];

// Local development origins are strictly restricted to non-production environments
if (!$isProduction) {
    $allowedOrigins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:3000',
        'http://localhost:8080'
    ];
}

// Safely parse and validate configured production or custom origins from FRONTEND_URL
if ($envOrigin = getenv('FRONTEND_URL')) {
    $parsedUrls = array_map('trim', explode(',', $envOrigin));
    foreach ($parsedUrls as $singleUrl) {
        if (!empty($singleUrl)) {
            $cleaned = rtrim($singleUrl, '/');
            // Origin must be a valid HTTP or HTTPS origin (scheme + host + optional port; no paths, wildcards, or query strings)
            if (filter_var($cleaned, FILTER_VALIDATE_URL) && preg_match('#^https?://[a-zA-Z0-9.\-]+(:[0-9]+)?$#', $cleaned)) {
                $allowedOrigins[] = $cleaned;
            }
        }
    }
}

$allowedOrigins = array_values(array_unique($allowedOrigins));

$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (!headers_sent()) {
    header("Vary: Origin");
    // Only reflect origin and grant credentials when the origin is affirmatively allowlisted (never wildcard with credentials)
    if (!empty($requestOrigin) && in_array($requestOrigin, $allowedOrigins, true)) {
        header("Access-Control-Allow-Origin: {$requestOrigin}");
        header("Access-Control-Allow-Credentials: true");
    }

    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
    header("Content-Type: application/json; charset=UTF-8");
    header("X-Content-Type-Options: nosniff");
    header("X-Frame-Options: SAMEORIGIN");
    header("Referrer-Policy: strict-origin-when-cross-origin");
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit();
}

class Database {
    private string $host;
    private int $port;
    private string $db_name;
    private string $username;
    private string $password;
    private string $charset;
    public ?PDO $conn = null;

    public function __construct() {
        self::loadEnv(__DIR__ . '/../.env');

        $rawHost = getenv('DB_HOST');
        $rawDbName = getenv('DB_NAME');
        $rawUser = getenv('DB_USER');
        $rawPass = getenv('DB_PASS');

        if ($rawHost === false || trim((string)$rawHost) === '' ||
            $rawDbName === false || trim((string)$rawDbName) === '' ||
            $rawUser === false || trim((string)$rawUser) === '' ||
            $rawPass === false) {
            error_log("Database configuration error: Missing required database environment variables (DB_HOST, DB_NAME, DB_USER, or DB_PASS).");
            http_response_code(500);
            if (!headers_sent()) {
                header('Content-Type: application/json; charset=UTF-8');
            }
            echo json_encode([
                "status" => "error",
                "success" => false,
                "message" => "Database service is currently unavailable. Please try again later."
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }

        $this->host = trim((string)$rawHost);

        $portVal = getenv('DB_PORT') ?: '3306';
        $portInt = filter_var($portVal, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 1, 'max_range' => 65535]
        ]);
        $this->port = $portInt !== false ? $portInt : 3306;

        $this->db_name = trim((string)$rawDbName);
        $this->username = trim((string)$rawUser);
        $this->password = (string)$rawPass;

        $charsetVal = getenv('DB_CHARSET') ?: 'utf8mb4';
        $this->charset = preg_match('/^[a-zA-Z0-9_-]+$/', $charsetVal) ? $charsetVal : 'utf8mb4';
    }

    /**
     * Minimal, dependency-free .env file loader for backend configuration.
     * Does not overwrite variables already provided by the process environment.
     */
    public static function loadEnv(string $filePath): void {
        if (!file_exists($filePath) || !is_readable($filePath)) {
            return;
        }

        $lines = file($filePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return;
        }

        foreach ($lines as $line) {
            $line = trim($line);
            // Skip comments and blank lines
            if ($line === '' || $line[0] === '#' || $line[0] === ';') {
                continue;
            }

            // Find key=value delimiter
            $pos = strpos($line, '=');
            if ($pos === false) {
                continue;
            }

            $key = trim(substr($line, 0, $pos));
            $value = trim(substr($line, $pos + 1));

            // Strip surrounding quotes if present
            if (strlen($value) >= 2) {
                $first = $value[0];
                $last = $value[strlen($value) - 1];
                if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
                    $value = substr($value, 1, -1);
                }
            }

            // Do not overwrite variables already provided by the process environment
            if (getenv($key) === false) {
                putenv("{$key}={$value}");
                $_ENV[$key] = $value;
                $_SERVER[$key] = $value;
            }
        }
    }

    public function getConnection(): ?PDO {
        $this->conn = null;
        try {
            $dsn = "mysql:host={$this->host};port={$this->port};dbname={$this->db_name};charset={$this->charset}";
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ];
            $this->conn = new PDO($dsn, $this->username, $this->password, $options);
            // Pin DB session timezone to UTC so NOW(), CURRENT_TIMESTAMP, and DATETIME comparisons stay consistent regardless of host OS timezone
            $this->conn->exec("SET time_zone = '+00:00'");
        } catch (PDOException $exception) {
            // Log full technical details to server log without leaking to client
            error_log("Database Connection Error: " . $exception->getMessage());
            http_response_code(500);
            echo json_encode([
                "status" => "error",
                "success" => false,
                "message" => "Database service is currently unavailable. Please try again later."
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }
        return $this->conn;
    }
}
?>
