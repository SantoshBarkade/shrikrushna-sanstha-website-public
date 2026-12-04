<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * P0-01: Automated Regression Test Suite for Fail-Closed Media Reference Scanning
 * Second Pass - Comprehensive Verification
 *
 * Test Groups:
 * F1: Successful complete scan (with and without references, exclude logic)
 * F2: Failure in individual reference sources (first, middle, final, settings, partial results)
 * F3: Missing required column
 * F4: Strict media identity validation (traversal, separators, null bytes, absolute paths, Unicode)
 * F5: Critical deletion regression: scan failure halts deletion before DB delete and unlink()
 * F6: Referenced media deletion blocked with 409 and preserved
 * F7: Unreferenced media deletion succeeds with 200 and unlinks physical file
 * F8: API response stability and data leakage prevention (no internal SQL leaked, 503 on scan failure)
 * F9: MySQL/MariaDB live compatibility verification (disposable test schema)
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('Access Denied: Tests can only be executed via CLI.');
}

require_once __DIR__ . '/../src/MediaHelper.php';

// -----------------------------------------------------------------------------
// Portable PHP Executable & SQLite Environment Resolution
// -----------------------------------------------------------------------------

function resolvePhpBinary(): string {
    $envPhp = getenv('PHP_EXE') ?: getenv('PHP_BINARY');
    if ($envPhp && is_file($envPhp) && is_executable($envPhp)) {
        return $envPhp;
    }
    if (defined('PHP_BINARY') && PHP_BINARY && is_file(PHP_BINARY)) {
        return PHP_BINARY;
    }
    $whichCmd = strtoupper(substr(PHP_OS, 0, 3)) === 'WIN' ? 'where php 2>nul' : 'which php 2>/dev/null';
    $output = trim((string)@shell_exec($whichCmd));
    if ($output !== '') {
        $lines = explode("\n", str_replace("\r", "", $output));
        if (!empty($lines[0]) && is_file($lines[0])) {
            return $lines[0];
        }
    }
    throw new RuntimeException("Could not resolve PHP executable. Please ensure PHP is in PATH or set PHP_EXE.");
}

function verifySqliteExtension(string $phpExe): void {
    $cmd = "\"{$phpExe}\" -d extension=pdo_sqlite -r \"exit(extension_loaded('pdo_sqlite') ? 0 : 1);\"";
    $code = 1;
    @exec($cmd, $out, $code);
    if ($code !== 0) {
        throw new RuntimeException("Required extension 'pdo_sqlite' is unavailable in resolved PHP: {$phpExe}");
    }
}

$PHP_EXECUTABLE = resolvePhpBinary();
verifySqliteExtension($PHP_EXECUTABLE);

// -----------------------------------------------------------------------------
// Test Framework Helpers & Assertions
// -----------------------------------------------------------------------------

class TestSkippedException extends RuntimeException {}

class TestRunner {
    private int $passed = 0;
    private int $failed = 0;
    private int $skipped = 0;
    private array $failures = [];

    public function runTest(string $name, callable $test): void {
        echo "[RUN] {$name} ... ";
        try {
            $test();
            echo "PASSED\n";
            $this->passed++;
        } catch (TestSkippedException $e) {
            echo "SKIPPED (" . $e->getMessage() . ")\n";
            $this->skipped++;
        } catch (Throwable $e) {
            echo "FAILED\n";
            $this->failed++;
            $this->failures[] = [
                'name'    => $name,
                'message' => $e->getMessage(),
                'trace'   => $e->getTraceAsString(),
            ];
        }
    }

    public function summary(): bool {
        echo "\n================================================================\n";
        echo "TEST SUMMARY: {$this->passed} passed, {$this->failed} failed, {$this->skipped} skipped\n";
        echo "================================================================\n";
        if ($this->failed > 0) {
            echo "\nFailures:\n";
            foreach ($this->failures as $f) {
                echo "[-] {$f['name']}: {$f['message']}\n";
            }
            return false;
        }
        return true;
    }
}

/**
 * Safely resolves test-only database configuration from dedicated environment variables.
 *
 * STRICT ISOLATION SAFEGUARDS:
 * - NEVER reads normal application .env or DB_* variables.
 * - Requires explicit TEST_DB_HOST, TEST_DB_PORT, TEST_DB_USER, and TEST_DB_PASS.
 * - Requires single explicit confirmation TEST_DB_CONFIRM_DESTRUCTIVE='true'.
 * - Restricts host to loopback only (127.0.0.1, localhost, ::1) unless explicitly allowlisted.
 * - Refuses execution without connection if partially configured or confirmation is missing/invalid.
 * - Returns null when test database has not been enabled/configured.
 */
function getTestDbConfig(): ?array {
    $envHost = getenv('TEST_DB_HOST');
    $envPort = getenv('TEST_DB_PORT');
    $envUser = getenv('TEST_DB_USER');
    $envPass = getenv('TEST_DB_PASS');
    $envConfirm = getenv('TEST_DB_CONFIRM_DESTRUCTIVE');

    $hasAnySetting = ($envHost !== false && $envHost !== '')
        || ($envPort !== false && $envPort !== '')
        || ($envUser !== false && $envUser !== '')
        || ($envPass !== false)
        || ($envConfirm !== false && $envConfirm !== '');

    // If completely unconfigured, test is not enabled; skip safely
    if (!$hasAnySetting) {
        return null;
    }

    // Require all 4 database settings explicitly (no silent defaulting)
    if ($envHost === false || trim($envHost) === '') {
        throw new RuntimeException("Missing required test configuration: TEST_DB_HOST must be explicitly set.");
    }
    if ($envPort === false || trim($envPort) === '') {
        throw new RuntimeException("Missing required test configuration: TEST_DB_PORT must be explicitly set.");
    }
    if (!ctype_digit(trim($envPort)) || (int)$envPort <= 0 || (int)$envPort > 65535) {
        throw new RuntimeException("Invalid test configuration: TEST_DB_PORT must be a valid port number between 1 and 65535.");
    }
    if ($envUser === false || trim($envUser) === '') {
        throw new RuntimeException("Missing required test configuration: TEST_DB_USER must be explicitly set.");
    }
    if ($envPass === false) {
        throw new RuntimeException("Missing required test configuration: TEST_DB_PASS must be explicitly provided (can be empty string).");
    }

    // Require single explicit confirmation variable
    if ($envConfirm !== 'true') {
        throw new RuntimeException("TEST_DB_CONFIRM_DESTRUCTIVE must be explicitly set to 'true' to permit disposable database operations.");
    }

    // Restrict host to loopback addresses only by default
    $host = trim($envHost);
    $allowedHosts = ['127.0.0.1', 'localhost', '::1'];
    $extraAllowed = getenv('TEST_DB_ALLOWED_HOSTS');
    if ($extraAllowed !== false && trim($extraAllowed) !== '') {
        $allowedHosts = array_merge($allowedHosts, array_map('trim', explode(',', $extraAllowed)));
    }

    $lowerHost = strtolower($host);
    $lowerAllowed = array_map('strtolower', $allowedHosts);
    if (!in_array($lowerHost, $lowerAllowed, true)) {
        throw new RuntimeException("Test database host '{$host}' is rejected. Only loopback hosts (127.0.0.1, localhost, ::1) or hosts explicitly listed in TEST_DB_ALLOWED_HOSTS are permitted.");
    }

    return [
        'host' => $host,
        'port' => trim($envPort),
        'user' => trim($envUser),
        'pass' => $envPass,
    ];
}

/**
 * Safely executes disposable database cleanup with strict creation guard verification.
 * Drops the database only if successfully created by this test, PDO is connected,
 * and the database name matches strict disposable naming format.
 *
 * @param bool $databaseCreated Whether CREATE DATABASE succeeded.
 * @param object|null $pdo Active PDO connection or mock for testing.
 * @param string $dbName Name of the disposable test database.
 * @param callable|null $dropExecutor Optional callback for drop execution (for testing).
 * @return bool True if drop was executed, false if skipped by guard.
 */
function cleanupDisposableDatabase(bool $databaseCreated, ?object $pdo, string $dbName, ?callable $dropExecutor = null): bool {
    if ($databaseCreated === true && $pdo !== null && preg_match('/^p0_01_test_[0-9a-f]{8}$/', $dbName)) {
        if ($dropExecutor !== null) {
            $dropExecutor($dbName);
        } else {
            try {
                @$pdo->exec("DROP DATABASE IF EXISTS `{$dbName}`");
            } catch (Throwable $e) {}
        }
        return true;
    }
    return false;
}

/**
 * Reliably writes all bytes of a string to a stream pipe, handling partial writes and tracking deadline.
 * Throws RuntimeException if writing fails, pipe breaks, zero-byte write limit is exceeded, or timeout occurs.
 * Does not include payload data in error messages to prevent credential leakage.
 *
 * @param resource $pipe Stream resource (write end)
 * @param string $data Data to write
 * @param float $deadline Monotonic deadline timestamp (0.0 for no deadline)
 * @param resource|null $process Optional process resource to verify child liveness
 * @return int Total bytes written
 */
function writeAllToPipe($pipe, string $data, float $deadline = 0.0, $process = null): int {
    if (!is_resource($pipe)) {
        throw new RuntimeException("Cannot write to invalid or closed pipe resource");
    }

    // Attempt non-blocking mode if supported by the OS stream wrapper
    $isNonBlocking = @stream_set_blocking($pipe, false);

    $total = strlen($data);
    $written = 0;
    $zeroWrites = 0;

    while ($written < $total) {
        if ($deadline > 0.0 && microtime(true) >= $deadline) {
            throw new RuntimeException("Timed out while writing payload to child process pipe");
        }

        // Check if child process has terminated prematurely before attempting write
        if ($process !== null && is_resource($process)) {
            $procStatus = @proc_get_status($process);
            if ($procStatus && !$procStatus['running']) {
                throw new RuntimeException("Child process terminated prematurely before pipe write completed");
            }
        }

        // If non-blocking mode is supported on this platform, select on writeability
        if ($isNonBlocking) {
            $w = [$pipe];
            $r = null;
            $e = null;
            $remaining = $deadline > 0.0 ? max(0.005, $deadline - microtime(true)) : 0.05;
            $sec = (int)$remaining;
            $usec = (int)(($remaining - $sec) * 1000000);
            $sel = @stream_select($r, $w, $e, $sec, $usec);
            if ($sel === false) {
                throw new RuntimeException("stream_select failed while waiting for pipe writeability");
            }
            if ($sel === 0 || empty($w)) {
                if ($deadline > 0.0 && microtime(true) >= $deadline) {
                    throw new RuntimeException("Timed out while waiting to write payload to child process pipe");
                }
                continue;
            }
        }

        $chunk = substr($data, $written, 8192);
        $result = @fwrite($pipe, $chunk);

        if ($result === false) {
            throw new RuntimeException("Failed writing data to child process pipe (stream error or broken pipe)");
        }

        if ($result === 0) {
            $zeroWrites++;
            if ($zeroWrites >= 10) {
                throw new RuntimeException("Failed writing data to child process pipe (zero bytes written repeatedly)");
            }
            usleep(10000); // 10ms backoff
            continue;
        }

        $zeroWrites = 0;
        $written += $result;
    }

    return $written;
}

/**
 * Safely runs a child process with deadlock-free stream draining (stream_select),
 * complete execution timeout coverage (STDIN write, stream read, and process reaping),
 * and guaranteed cleanup without indefinite waits in proc_close.
 *
 * @param string $cmd Command line to execute
 * @param string|null $stdinPayload Optional payload to transmit via STDIN pipe
 * @param float $timeoutSeconds Maximum execution timeout in seconds
 * @return array{exit_code: int, stdout: string, stderr: string}
 */
function runChildProcessSafe(string $cmd, ?string $stdinPayload = null, float $timeoutSeconds = 10.0): array {
    $descriptors = [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ];

    $pipes = [];
    $process = @proc_open($cmd, $descriptors, $pipes);
    if (!is_resource($process)) {
        throw new RuntimeException("Failed to spawn child process");
    }

    $startTime = microtime(true);
    $deadline = $startTime + $timeoutSeconds;
    $stdout = '';
    $stderr = '';
    $capturedExitCode = -1;
    $timedOut = false;
    $streamError = null;

    try {
        if ($stdinPayload !== null) {
            writeAllToPipe($pipes[0], $stdinPayload, $deadline, $process);
        }
        if (isset($pipes[0]) && is_resource($pipes[0])) {
            @fclose($pipes[0]);
            unset($pipes[0]);
        }

        $readPipes = [
            'stdout' => $pipes[1],
            'stderr' => $pipes[2],
        ];

        while (!empty($readPipes)) {
            if (microtime(true) >= $deadline) {
                $timedOut = true;
                break;
            }

            $r = array_values($readPipes);
            $w = null;
            $e = null;
            // Tick interval for stream_select to check overall deadline
            $changed = @stream_select($r, $w, $e, 0, 50000);

            if ($changed === false) {
                $streamError = "stream_select failed during child process execution";
                break;
            }

            if ($changed > 0) {
                foreach ($readPipes as $name => $pipe) {
                    if (in_array($pipe, $r, true)) {
                        $chunk = @fread($pipe, 8192);
                        if ($chunk !== false && strlen($chunk) > 0) {
                            if ($name === 'stdout') {
                                $stdout .= $chunk;
                            } else {
                                $stderr .= $chunk;
                            }
                        }
                        if (@feof($pipe)) {
                            @fclose($pipe);
                            unset($readPipes[$name]);
                        }
                    }
                }
            } else {
                $status = @proc_get_status($process);
                if ($status && !$status['running']) {
                    if ($capturedExitCode === -1 && $status['exitcode'] !== -1) {
                        $capturedExitCode = $status['exitcode'];
                    }
                    foreach ($readPipes as $name => $pipe) {
                        $remaining = @stream_get_contents($pipe);
                        if ($remaining !== false && strlen($remaining) > 0) {
                            if ($name === 'stdout') {
                                $stdout .= $remaining;
                            } else {
                                $stderr .= $remaining;
                            }
                        }
                        @fclose($pipe);
                        unset($readPipes[$name]);
                    }
                    break;
                }
            }
        }

        if ($streamError !== null) {
            @proc_terminate($process);
            throw new RuntimeException($streamError);
        }

        // Output streams closed, but child process may still be running; enforce bounded wait
        if (!$timedOut) {
            while (true) {
                $status = @proc_get_status($process);
                if (!$status || !$status['running']) {
                    if ($status && $capturedExitCode === -1 && $status['exitcode'] !== -1) {
                        $capturedExitCode = $status['exitcode'];
                    }
                    break;
                }
                if (microtime(true) >= $deadline) {
                    $timedOut = true;
                    break;
                }
                usleep(10000); // 10ms
            }
        }

        if ($timedOut) {
            @proc_terminate($process);
            throw new RuntimeException("Child process timed out after {$timeoutSeconds}s");
        }
    } finally {
        if (isset($pipes[0]) && is_resource($pipes[0])) {
            @fclose($pipes[0]);
        }
        if (isset($pipes[1]) && is_resource($pipes[1])) {
            @fclose($pipes[1]);
        }
        if (isset($pipes[2]) && is_resource($pipes[2])) {
            @fclose($pipes[2]);
        }
        if (is_resource($process)) {
            $status = @proc_get_status($process);
            if ($status && $status['running']) {
                @proc_terminate($process);
                $graceDeadline = microtime(true) + 0.5;
                $termSuccess = false;
                while (microtime(true) < $graceDeadline) {
                    $st = @proc_get_status($process);
                    if (!$st || !$st['running']) {
                        $termSuccess = true;
                        if ($capturedExitCode === -1 && isset($st['exitcode']) && $st['exitcode'] !== -1) {
                            $capturedExitCode = $st['exitcode'];
                        }
                        break;
                    }
                    usleep(5000);
                }
                if (!$termSuccess) {
                    @proc_terminate($process);
                }
            }
            $closeResult = @proc_close($process);
            if ($capturedExitCode === -1) {
                $capturedExitCode = $closeResult;
            }
        }
    }

    return [
        'exit_code' => $capturedExitCode,
        'stdout'    => $stdout,
        'stderr'    => $stderr,
    ];
}

/**
 * Creates a temporary PHP script file with complete byte verification,
 * restrictive file permissions (0600 on POSIX), and readability validation.
 *
 * @param string $prefix File prefix for temporary script.
 * @param string $code PHP source code (with or without opening tag).
 * @return string Absolute path to created temporary script.
 */
function createSecureTempScript(string $prefix, string $code): string {
    $cleanPrefix = preg_replace('/[^a-zA-Z0-9_-]/', '', $prefix) ?: 'tmp_test';
    $tmpPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . $cleanPrefix . '_' . bin2hex(random_bytes(8)) . '.php';

    $content = str_starts_with(ltrim($code), '<?php') ? $code : "<?php\n" . $code;
    $expectedBytes = strlen($content);

    $written = @file_put_contents($tmpPath, $content, LOCK_EX);
    if ($written !== $expectedBytes) {
        if (file_exists($tmpPath)) {
            @unlink($tmpPath);
        }
        throw new RuntimeException("Failed to write full contents to temporary script: expected {$expectedBytes} bytes, wrote " . var_export($written, true));
    }

    @chmod($tmpPath, 0600);

    // On POSIX platforms, verify that chmod(0600) succeeded and permissions are exactly 0600
    if (PHP_OS_FAMILY !== 'Windows') {
        $actualPerms = @fileperms($tmpPath) & 0777;
        if ($actualPerms !== 0600) {
            @unlink($tmpPath);
            throw new RuntimeException(sprintf("Temporary script permissions verification failed: expected 0600, got 0%o", $actualPerms));
        }
    }

    if (!is_readable($tmpPath)) {
        @unlink($tmpPath);
        throw new RuntimeException("Created temporary script is not readable");
    }

    return $tmpPath;
}

function assertStrict(mixed $actual, mixed $expected, string $msg = ''): void {
    if ($actual !== $expected) {
        $exportActual = var_export($actual, true);
        $exportExpected = var_export($expected, true);
        throw new RuntimeException("Assertion failed: {$msg}\nExpected: {$exportExpected}\nActual: {$exportActual}");
    }
}

function assertTrue(bool $condition, string $msg = ''): void {
    if (!$condition) {
        throw new RuntimeException("Assertion failed: expected true, got false. {$msg}");
    }
}

function assertFalse(bool $condition, string $msg = ''): void {
    if ($condition) {
        throw new RuntimeException("Assertion failed: expected false, got true. {$msg}");
    }
}

function createTestDatabase(?string $filePath = null): PDO {
    $dsn = $filePath ? "sqlite:{$filePath}" : 'sqlite::memory:';
    $db = new PDO($dsn, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    $schema = "
        CREATE TABLE officials (id TEXT PRIMARY KEY, name_mr TEXT, image_url TEXT);
        CREATE TABLE initiatives (id TEXT PRIMARY KEY, title_mr TEXT, image_url TEXT);
        CREATE TABLE initiative_photos (id TEXT PRIMARY KEY, caption_mr TEXT, image_url TEXT);
        CREATE TABLE gallery_albums (id TEXT PRIMARY KEY, title_mr TEXT, cover_image_url TEXT);
        CREATE TABLE gallery_photos (id TEXT PRIMARY KEY, caption_mr TEXT, image_url TEXT);
        CREATE TABLE events (id TEXT PRIMARY KEY, title_mr TEXT, cover_image_url TEXT);
        CREATE TABLE event_photos (id TEXT PRIMARY KEY, caption_mr TEXT, image_url TEXT);
        CREATE TABLE reports (id TEXT PRIMARY KEY, title_mr TEXT, pdf_url TEXT, cover_image_url TEXT, file_path TEXT);
        CREATE TABLE page_sections (id TEXT PRIMARY KEY, title_mr TEXT, image_url TEXT);
        CREATE TABLE announcements (id TEXT PRIMARY KEY, title_mr TEXT, cover_image_url TEXT);
        CREATE TABLE announcement_photos (id TEXT PRIMARY KEY, caption_mr TEXT, image_url TEXT);
        CREATE TABLE government_schemes (id TEXT PRIMARY KEY, title_mr TEXT, cover_image_url TEXT);
        CREATE TABLE videos (id TEXT PRIMARY KEY, title_mr TEXT, video_url TEXT, thumbnail_url TEXT);
        CREATE TABLE site_settings (key_name TEXT PRIMARY KEY, value_mr TEXT, value_en TEXT, description TEXT);
        CREATE TABLE media_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_name TEXT NOT NULL,
            original_name TEXT NOT NULL,
            file_path TEXT NOT NULL,
            file_type TEXT NOT NULL DEFAULT 'image',
            mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
            file_size_bytes INTEGER NOT NULL DEFAULT 1024,
            alt_text_mr TEXT,
            alt_text_en TEXT,
            uploaded_by INTEGER,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE delete_audit_log (id INTEGER, deleted_at TEXT);
        CREATE TRIGGER trg_audit_media_delete BEFORE DELETE ON media_files
        BEGIN
            INSERT INTO delete_audit_log (id, deleted_at) VALUES (OLD.id, datetime('now'));
        END;
    ";
    $db->exec($schema);
    return $db;
}

function runMediaEndpointSubprocess(string $dbPath, string $method, array $payload = [], array $query = []): array {
    global $PHP_EXECUTABLE;
    $payloadB64 = base64_encode(json_encode($payload));
    $queryB64 = base64_encode(json_encode($query));

    $trackerFile = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'unlink_trg_' . bin2hex(random_bytes(6)) . '.tmp';
    $code = '
        require_once "' . addslashes(__DIR__ . '/../src/Response.php') . '";
        require_once "' . addslashes(__DIR__ . '/../src/MediaHelper.php') . '";
        $handler = require "' . addslashes(__DIR__ . '/../resources/media.php') . '";

        $db = new PDO("sqlite:' . addslashes($dbPath) . '", null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);

        $method = "' . $method . '";
        $payload = json_decode(base64_decode("' . $payloadB64 . '"), true) ?: [];
        $query = json_decode(base64_decode("' . $queryB64 . '"), true) ?: [];

        $trackerFile = "' . addslashes($trackerFile) . '";
        $spyUnlinker = function(string $path) use ($trackerFile): bool {
            file_put_contents($trackerFile, "UNLINKED:" . $path);
            return @unlink($path);
        };

        register_shutdown_function(function() use ($trackerFile) {
            if (file_exists($trackerFile)) {
                echo "\n__UNLINK_SPY_INVOKED__\n";
                @unlink($trackerFile);
            }
        });

        $handler($db, $method, true, $payload, $query, $spyUnlinker);
    ';

    $tempScript = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'media_route_test_' . bin2hex(random_bytes(8)) . '.php';
    try {
        file_put_contents($tempScript, "<?php\n" . $code);

        $cmd = "\"{$PHP_EXECUTABLE}\" -d extension=pdo_sqlite \"{$tempScript}\"";
        $output = [];
        $returnVar = 0;
        exec($cmd, $output, $returnVar);

        $rawOutput = implode("\n", $output);
        $unlinkInvoked = str_contains($rawOutput, '__UNLINK_SPY_INVOKED__');
        $cleanOutput = trim(str_replace('__UNLINK_SPY_INVOKED__', '', $rawOutput));
        $json = json_decode($cleanOutput, true);

        return [
            'raw'            => $cleanOutput,
            'json'           => $json,
            'exit_code'      => $returnVar,
            'unlink_invoked' => $unlinkInvoked,
        ];
    } finally {
        if (file_exists($tempScript)) @unlink($tempScript);
        if (file_exists($trackerFile)) @unlink($trackerFile);
    }
}

$runner = new TestRunner();

// -----------------------------------------------------------------------------
// F1. Successful Complete Scan
// -----------------------------------------------------------------------------

$runner->runTest('F1: Complete scan with references found across multiple tables', function () {
    $db = createTestDatabase();
    $db->exec("INSERT INTO officials (id, name_mr, image_url) VALUES ('off_1', 'अध्यक्ष', '/uploads/banner_2026.jpg')");
    $db->exec("INSERT INTO page_sections (id, title_mr, image_url) VALUES ('sec_1', 'मुखपृष्ठ', '/uploads/banner_2026.jpg')");

    $result = MediaHelper::scan($db, 'banner_2026.jpg', '/uploads/banner_2026.jpg');

    assertTrue($result->isComplete(), 'Scan must be marked complete');
    assertTrue($result->hasReferences(), 'Scan must have references');
    assertStrict($result->getReferenceCount(), 2, 'Should find exactly 2 references');
    assertStrict($result->getFailedSource(), null, 'Failed source must be null');

    $refs = $result->getReferences();
    assertStrict($refs[0]['table'], 'officials');
    assertStrict($refs[0]['column'], 'image_url');
    assertStrict($refs[0]['id'], 'off_1');
    assertStrict($refs[0]['title'], 'अध्यक्ष');

    assertStrict($refs[1]['table'], 'page_sections');
    assertStrict($refs[1]['id'], 'sec_1');

    $legacyRefs = MediaHelper::getReferences($db, 'banner_2026.jpg', '/uploads/banner_2026.jpg');
    assertStrict($legacyRefs, $refs);
});

$runner->runTest('F1: Complete scan when no references exist returns empty list', function () {
    $db = createTestDatabase();
    $result = MediaHelper::scan($db, 'unused_asset.png', '/uploads/unused_asset.png');

    assertTrue($result->isComplete(), 'Scan must be complete');
    assertFalse($result->hasReferences(), 'Must not have references');
    assertStrict($result->getReferenceCount(), 0, 'Reference count must be 0');
    assertStrict($result->getReferences(), [], 'References list must be empty array');

    $legacyRefs = MediaHelper::getReferences($db, 'unused_asset.png', '/uploads/unused_asset.png');
    assertStrict($legacyRefs, []);
});

$runner->runTest('F1: Exclude table and ID logic works correctly with fixed operator precedence', function () {
    $db = createTestDatabase();
    $db->exec("INSERT INTO site_settings (key_name, value_mr, value_en, description) VALUES ('hero_banner', 'banner.jpg', 'banner.jpg', 'Hero Banner')");

    $result1 = MediaHelper::scan($db, 'banner.jpg', '/uploads/banner.jpg');
    assertTrue($result1->hasReferences());
    assertStrict($result1->getReferenceCount(), 1);

    $result2 = MediaHelper::scan($db, 'banner.jpg', '/uploads/banner.jpg', 'site_settings', 'hero_banner');
    assertFalse($result2->hasReferences());
    assertStrict($result2->getReferenceCount(), 0);
});

// -----------------------------------------------------------------------------
// F2. Failure in Individual Reference Sources
// -----------------------------------------------------------------------------

$runner->runTest('F2: Failure in first required source (officials) fails closed', function () {
    $db = createTestDatabase();
    $db->exec("DROP TABLE officials");

    $result = MediaHelper::scan($db, 'photo.jpg', '/uploads/photo.jpg');

    assertFalse($result->isComplete(), 'Scan must be incomplete');
    assertStrict($result->getFailedSource(), 'officials.image_url');
    assertTrue($result->getException() instanceof PDOException, 'Underlying exception must be PDOException');

    $threw = false;
    try {
        $result->hasReferences();
    } catch (MediaScanException $e) {
        $threw = true;
        assertStrict($e->getFailedSource(), 'officials.image_url');
    }
    assertTrue($threw, 'hasReferences must throw MediaScanException');

    $threwDirect = false;
    try {
        MediaHelper::getReferences($db, 'photo.jpg', '/uploads/photo.jpg');
    } catch (MediaScanException $e) {
        $threwDirect = true;
        assertStrict($e->getFailedSource(), 'officials.image_url');
    }
    assertTrue($threwDirect, 'getReferences must throw MediaScanException');
});

$runner->runTest('F2: Failure in middle required source (reports) fails closed', function () {
    $db = createTestDatabase();
    $db->exec("DROP TABLE reports");

    $result = MediaHelper::scan($db, 'annual_report.pdf', '/uploads/annual_report.pdf');

    assertFalse($result->isComplete(), 'Scan must be incomplete');
    assertTrue(str_starts_with($result->getFailedSource() ?? '', 'reports.'), 'Failed source must be in reports table');

    $threw = false;
    try {
        MediaHelper::getReferences($db, 'annual_report.pdf', '/uploads/annual_report.pdf');
    } catch (MediaScanException $e) {
        $threw = true;
        assertTrue(str_starts_with($e->getFailedSource(), 'reports.'));
    }
    assertTrue($threw, 'getReferences must throw MediaScanException');
});

$runner->runTest('F2: Failure in final required relational source (videos) fails closed', function () {
    $db = createTestDatabase();
    $db->exec("DROP TABLE videos");

    $result = MediaHelper::scan($db, 'event.mp4', '/uploads/event.mp4');

    assertFalse($result->isComplete(), 'Scan must be incomplete');
    assertTrue(str_starts_with($result->getFailedSource() ?? '', 'videos.'), 'Failed source must be in videos table');

    $threw = false;
    try {
        MediaHelper::getReferences($db, 'event.mp4', '/uploads/event.mp4');
    } catch (MediaScanException $e) {
        $threw = true;
    }
    assertTrue($threw, 'getReferences must throw MediaScanException');
});

$runner->runTest('F2: Failure in site_settings source fails closed', function () {
    $db = createTestDatabase();
    $db->exec("DROP TABLE site_settings");

    $result = MediaHelper::scan($db, 'logo.png', '/uploads/logo.png');

    assertFalse($result->isComplete(), 'Scan must be incomplete');
    assertStrict($result->getFailedSource(), 'site_settings');

    $threw = false;
    try {
        MediaHelper::getReferences($db, 'logo.png', '/uploads/logo.png');
    } catch (MediaScanException $e) {
        $threw = true;
        assertStrict($e->getFailedSource(), 'site_settings');
    }
    assertTrue($threw, 'getReferences must throw MediaScanException');
});

$runner->runTest('F2: Partial results before failure are NOT represented as complete', function () {
    $db = createTestDatabase();
    $db->exec("INSERT INTO officials (id, name_mr, image_url) VALUES ('off_1', 'अध्यक्ष', '/uploads/doc.pdf')");
    $db->exec("DROP TABLE reports");

    $result = MediaHelper::scan($db, 'doc.pdf', '/uploads/doc.pdf');

    assertFalse($result->isComplete(), 'Incomplete scan must not be marked complete despite finding references in first table');
    $threw = false;
    try {
        $result->getReferences();
    } catch (MediaScanException $e) {
        $threw = true;
    }
    assertTrue($threw, 'Retrieving references on incomplete scan must throw');

    $threwHelper = false;
    try {
        MediaHelper::getReferences($db, 'doc.pdf', '/uploads/doc.pdf');
    } catch (MediaScanException $e) {
        $threwHelper = true;
    }
    assertTrue($threwHelper, 'MediaHelper::getReferences must throw MediaScanException on partial scan');
});

// -----------------------------------------------------------------------------
// F3. Missing Required Column
// -----------------------------------------------------------------------------

$runner->runTest('F3: Missing required column causes scan to fail closed', function () {
    $db = createTestDatabase();
    $db->exec("DROP TABLE events");
    $db->exec("CREATE TABLE events (id TEXT PRIMARY KEY, title_mr TEXT, wrong_col TEXT)");

    $result = MediaHelper::scan($db, 'event.jpg', '/uploads/event.jpg');

    assertFalse($result->isComplete(), 'Scan must be incomplete when required column is missing');
    assertStrict($result->getFailedSource(), 'events.cover_image_url');

    $threw = false;
    try {
        MediaHelper::getReferences($db, 'event.jpg', '/uploads/event.jpg');
    } catch (MediaScanException $e) {
        $threw = true;
        assertStrict($e->getFailedSource(), 'events.cover_image_url');
    }
    assertTrue($threw, 'getReferences must throw on missing column');
});

// -----------------------------------------------------------------------------
// F4. Media Identity Validation (Second Pass Thorough Checks)
// -----------------------------------------------------------------------------

$runner->runTest('F4: Reject directory traversal in file_name (../secret.jpg)', function () {
    $db = createTestDatabase();
    $result = MediaHelper::scan($db, '../secret.jpg', '/uploads/secret.jpg');
    assertFalse($result->isComplete());
    assertStrict($result->getFailedSource(), 'input');

    $threw = false;
    try {
        MediaHelper::getReferences($db, '../secret.jpg', '/uploads/secret.jpg');
    } catch (MediaScanException $e) {
        $threw = true;
        assertStrict($e->getFailedSource(), 'input');
    }
    assertTrue($threw);
});

$runner->runTest('F4: Reject Windows directory traversal in file_name (..\\secret.jpg)', function () {
    $db = createTestDatabase();
    $result = MediaHelper::scan($db, '..\\secret.jpg', '/uploads/secret.jpg');
    assertFalse($result->isComplete());
    assertStrict($result->getFailedSource(), 'input');

    $threw = false;
    try {
        MediaHelper::getReferences($db, '..\\secret.jpg', '/uploads/secret.jpg');
    } catch (MediaScanException $e) {
        $threw = true;
    }
    assertTrue($threw);
});

$runner->runTest('F4: Reject absolute path values where invalid (Windows drive letter and Unix root)', function () {
    $db = createTestDatabase();

    // Absolute Windows path in file_name
    $res1 = MediaHelper::scan($db, 'C:\\boot.ini', '/uploads/boot.ini');
    assertFalse($res1->isComplete());
    assertStrict($res1->getFailedSource(), 'input');

    // Absolute Windows path in file_path
    $res2 = MediaHelper::scan($db, 'secret.jpg', 'C:\\inetpub\\wwwroot\\secret.jpg');
    assertFalse($res2->isComplete());
    assertStrict($res2->getFailedSource(), 'input');

    // Unix system root path in file_path
    $res3 = MediaHelper::scan($db, 'passwd', '/etc/passwd');
    assertFalse($res3->isComplete());
    assertStrict($res3->getFailedSource(), 'input');
});

$runner->runTest('F4: Reject embedded traversal components in file_path', function () {
    $db = createTestDatabase();

    $res1 = MediaHelper::scan($db, 'secret.jpg', '/uploads/../secret.jpg');
    assertFalse($res1->isComplete());
    assertStrict($res1->getFailedSource(), 'input');

    $res2 = MediaHelper::scan($db, 'secret.jpg', 'uploads/sub/..\\secret.jpg');
    assertFalse($res2->isComplete());
    assertStrict($res2->getFailedSource(), 'input');
});

$runner->runTest('F4: Reject null bytes in both file_name and file_path', function () {
    $db = createTestDatabase();

    $res1 = MediaHelper::scan($db, "image\0.jpg", "/uploads/image.jpg");
    assertFalse($res1->isComplete());
    assertStrict($res1->getFailedSource(), 'input');

    $res2 = MediaHelper::scan($db, "image.jpg", "/uploads/image\0.jpg");
    assertFalse($res2->isComplete());
    assertStrict($res2->getFailedSource(), 'input');
});

$runner->runTest('F4: Reject empty or whitespace-only filename with valid-looking path', function () {
    $db = createTestDatabase();

    $res1 = MediaHelper::scan($db, '', '/uploads/banner.jpg');
    assertFalse($res1->isComplete());
    assertStrict($res1->getFailedSource(), 'input');

    $res2 = MediaHelper::scan($db, '   ', '/uploads/banner.jpg');
    assertFalse($res2->isComplete());
    assertStrict($res2->getFailedSource(), 'input');

    $res3 = MediaHelper::scan($db, 'banner.jpg', '');
    assertFalse($res3->isComplete());
    assertStrict($res3->getFailedSource(), 'input');
});

$runner->runTest('F4: Accept valid filename and valid path', function () {
    $db = createTestDatabase();
    $result = MediaHelper::scan($db, 'banner.jpg', '/uploads/banner.jpg');
    assertTrue($result->isComplete());
    assertStrict($result->getFailedSource(), null);
});

$runner->runTest('F4: Accept legitimate filenames containing spaces and supported Unicode characters', function () {
    $db = createTestDatabase();

    // Space in English filename
    $res1 = MediaHelper::scan($db, 'annual report 2026.pdf', '/uploads/reports/annual report 2026.pdf');
    assertTrue($res1->isComplete(), 'Filename with space must be valid');

    // Marathi Unicode filename
    $res2 = MediaHelper::scan($db, 'वार्षिक अहवाल 2026.pdf', '/uploads/reports/वार्षिक अहवाल 2026.pdf');
    assertTrue($res2->isComplete(), 'Marathi Unicode filename must be valid');

    // Marathi Unicode with reference match check
    $db->exec("INSERT INTO reports (id, title_mr, pdf_url) VALUES ('rep_10', 'अहवाल', '/uploads/reports/वार्षिक अहवाल 2026.pdf')");
    $res3 = MediaHelper::scan($db, 'वार्षिक अहवाल 2026.pdf', '/uploads/reports/वार्षिक अहवाल 2026.pdf');
    assertTrue($res3->isComplete());
    assertTrue($res3->hasReferences());
    assertStrict($res3->getReferenceCount(), 1);
});

// -----------------------------------------------------------------------------
// F5. CRITICAL DELETION REGRESSION: Strengthened Invocation Verification
// -----------------------------------------------------------------------------

$runner->runTest('F5: CRITICAL: Scan failure halts deletion; DB delete & filesystem unlink NOT invoked', function () {
    $uniqueId = bin2hex(random_bytes(6));
    $tempDbPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . "p0_01_f5_{$uniqueId}.sqlite";
    $uploadsDir = realpath(__DIR__ . '/../uploads');
    $testFileName = "p0_01_fixture_{$uniqueId}.jpg";
    $physicalFilePath = $uploadsDir . DIRECTORY_SEPARATOR . $testFileName;

    try {
        $db = createTestDatabase($tempDbPath);

        // Create physical fixture file
        file_put_contents($physicalFilePath, 'DUMMY_IMAGE_BINARY_DATA');
        assertTrue(file_exists($physicalFilePath), 'Fixture file must exist');

        // Register media in database
        $relPath = '/backend-php-mysql/uploads/' . $testFileName;
        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path) VALUES (501, '{$testFileName}', 'orig.jpg', '{$relPath}')");

        // INJECT SCAN FAILURE: Drop table reports so that reference scanning fails!
        $db->exec("DROP TABLE reports");
        unset($db); // close connection before subprocess

        // Execute DELETE endpoint on media ID 501
        $res = runMediaEndpointSubprocess($tempDbPath, 'DELETE', ['id' => 501], ['id' => 501]);

        // 1. Verify API response
        assertTrue($res['json'] !== null, "Output must be valid JSON: {$res['raw']}");
        assertStrict($res['json']['status'], 'error', 'Status must be error');
        assertStrict($res['json']['success'], false, 'Success must be false');
        assertStrict($res['json']['error_code'], 'MEDIA_SCAN_UNAVAILABLE', 'Error code must be MEDIA_SCAN_UNAVAILABLE');

        // 2. STRENGTHENED VERIFICATION: Database delete operation was NOT invoked (trigger log has 0 rows)
        $verifyDb = new PDO("sqlite:{$tempDbPath}");
        $triggerCount = (int)$verifyDb->query("SELECT COUNT(*) FROM delete_audit_log")->fetchColumn();
        assertStrict($triggerCount, 0, 'CRITICAL: Database DELETE query must NOT have been executed!');

        // 3. STRENGTHENED VERIFICATION: Filesystem deletion operation was NOT invoked (spy callback was NOT called)
        assertFalse($res['unlink_invoked'], 'CRITICAL: Filesystem unlinker must NOT have been invoked!');

        // 4. Verify database row still exists
        $row = $verifyDb->query("SELECT * FROM media_files WHERE id = 501")->fetch(PDO::FETCH_ASSOC);
        assertTrue($row !== false, 'CRITICAL: Database row 501 must still exist in media_files!');

        // 5. Verify physical file still exists on disk
        assertTrue(file_exists($physicalFilePath), 'CRITICAL: Physical file on disk must NOT have been unlinked!');

        unset($verifyDb);
    } finally {
        if (file_exists($tempDbPath)) @unlink($tempDbPath);
        if (file_exists($physicalFilePath)) @unlink($physicalFilePath);
    }
});

// -----------------------------------------------------------------------------
// F6. Referenced Media Deletion Blocked with 409
// -----------------------------------------------------------------------------

$runner->runTest('F6: Referenced media deletion blocked with 409 and preserved in DB and on disk', function () {
    $uniqueId = bin2hex(random_bytes(6));
    $tempDbPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . "p0_01_f6_{$uniqueId}.sqlite";
    $uploadsDir = realpath(__DIR__ . '/../uploads');
    $testFileName = "p0_01_f6_{$uniqueId}.jpg";
    $physicalFilePath = $uploadsDir . DIRECTORY_SEPARATOR . $testFileName;

    try {
        $db = createTestDatabase($tempDbPath);

        file_put_contents($physicalFilePath, 'DUMMY_IMAGE_BINARY_DATA');
        $relPath = '/backend-php-mysql/uploads/' . $testFileName;
        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path) VALUES (502, '{$testFileName}', 'orig.jpg', '{$relPath}')");
        $db->exec("INSERT INTO page_sections (id, title_mr, image_url) VALUES ('sec_header', 'शीर्षक', '{$relPath}')");
        unset($db);

        $res = runMediaEndpointSubprocess($tempDbPath, 'DELETE', ['id' => 502], ['id' => 502]);

        assertTrue($res['json'] !== null, "Output must be valid JSON: {$res['raw']}");
        assertStrict($res['json']['error_code'], 'MEDIA_IN_USE');

        // Verify DB delete was not invoked
        $verifyDb = new PDO("sqlite:{$tempDbPath}");
        $triggerCount = (int)$verifyDb->query("SELECT COUNT(*) FROM delete_audit_log")->fetchColumn();
        assertStrict($triggerCount, 0, 'Database DELETE must not have been executed on active reference');
        assertFalse($res['unlink_invoked'], 'Filesystem unlink must not have been called');

        $row = $verifyDb->query("SELECT * FROM media_files WHERE id = 502")->fetch(PDO::FETCH_ASSOC);
        assertTrue($row !== false, 'Database row must still exist');
        assertTrue(file_exists($physicalFilePath), 'Physical file must still exist');

        unset($verifyDb);
    } finally {
        if (file_exists($tempDbPath)) @unlink($tempDbPath);
        if (file_exists($physicalFilePath)) @unlink($physicalFilePath);
    }
});

// -----------------------------------------------------------------------------
// F7. Unreferenced Media Deletion Succeeds with 200
// -----------------------------------------------------------------------------

$runner->runTest('F7: Unreferenced media deletion succeeds with 200, executes DB delete and unlinks file', function () {
    $uniqueId = bin2hex(random_bytes(6));
    $tempDbPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . "p0_01_f7_{$uniqueId}.sqlite";
    $uploadsDir = realpath(__DIR__ . '/../uploads');
    $testFileName = "p0_01_f7_{$uniqueId}.jpg";
    $physicalFilePath = $uploadsDir . DIRECTORY_SEPARATOR . $testFileName;

    try {
        $db = createTestDatabase($tempDbPath);

        file_put_contents($physicalFilePath, 'DUMMY_IMAGE_BINARY_DATA');
        $relPath = '/backend-php-mysql/uploads/' . $testFileName;
        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path) VALUES (503, '{$testFileName}', 'orig.jpg', '{$relPath}')");
        unset($db);

        $res = runMediaEndpointSubprocess($tempDbPath, 'DELETE', ['id' => 503], ['id' => 503]);

        assertTrue($res['json'] !== null, "Output must be valid JSON: {$res['raw']}");
        assertStrict($res['json']['status'], 'success');
        assertStrict($res['json']['deleted_id'], 503);
        assertStrict($res['json']['file_unlinked'], true);

        // Verify DB delete WAS invoked
        $verifyDb = new PDO("sqlite:{$tempDbPath}");
        $triggerCount = (int)$verifyDb->query("SELECT COUNT(*) FROM delete_audit_log WHERE id = 503")->fetchColumn();
        assertStrict($triggerCount, 1, 'Database DELETE trigger must record exactly 1 deletion');
        assertTrue($res['unlink_invoked'], 'Filesystem unlinker must be invoked');

        $row = $verifyDb->query("SELECT * FROM media_files WHERE id = 503")->fetch(PDO::FETCH_ASSOC);
        assertStrict($row, false, 'Database row must be deleted');
        assertFalse(file_exists($physicalFilePath), 'Physical file must be unlinked');

        unset($verifyDb);
    } finally {
        if (file_exists($tempDbPath)) @unlink($tempDbPath);
        if (file_exists($physicalFilePath)) @unlink($physicalFilePath);
    }
});

// -----------------------------------------------------------------------------
// F8. API Response Stability & Safe Diagnostics (GET and PUT)
// -----------------------------------------------------------------------------

$runner->runTest('F8: GET inventory scan failure returns controlled 503 MEDIA_SCAN_UNAVAILABLE without false zero counts', function () {
    $uniqueId = bin2hex(random_bytes(6));
    $tempDbPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . "p0_01_f8_get_{$uniqueId}.sqlite";

    try {
        $db = createTestDatabase($tempDbPath);
        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path) VALUES (504, 'img.jpg', 'img.jpg', '/uploads/img.jpg')");
        $db->exec("DROP TABLE events");
        unset($db);

        $res = runMediaEndpointSubprocess($tempDbPath, 'GET');

        assertTrue($res['json'] !== null, "Output must be JSON: {$res['raw']}");
        assertStrict($res['json']['status'], 'error');
        assertStrict($res['json']['error_code'], 'MEDIA_SCAN_UNAVAILABLE');
        assertFalse(isset($res['json']['data']), 'Must not return data array with false zero references');

        assertFalse(str_contains($res['raw'], 'SQLSTATE'), 'Must not leak SQLSTATE');
        assertFalse(str_contains($res['raw'], 'no such table'), 'Must not leak SQLite error details');
    } finally {
        if (file_exists($tempDbPath)) @unlink($tempDbPath);
    }
});

$runner->runTest('F8: PUT metadata update scan failure returns controlled 503 and aborts update', function () {
    $uniqueId = bin2hex(random_bytes(6));
    $tempDbPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . "p0_01_f8_put_{$uniqueId}.sqlite";

    try {
        $db = createTestDatabase($tempDbPath);
        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path, alt_text_mr) VALUES (505, 'img.jpg', 'img.jpg', '/uploads/img.jpg', 'मूळ मजकूर')");
        $db->exec("DROP TABLE initiatives");
        unset($db);

        $res = runMediaEndpointSubprocess($tempDbPath, 'PUT', [
            'id'          => 505,
            'alt_text_mr' => 'नवीन मजकूर',
            'alt_text_en' => 'New Alt Text',
        ], ['id' => 505]);

        assertTrue($res['json'] !== null, "Output must be JSON: {$res['raw']}");
        assertStrict($res['json']['status'], 'error');
        assertStrict($res['json']['error_code'], 'MEDIA_SCAN_UNAVAILABLE');

        $verifyDb = new PDO("sqlite:{$tempDbPath}");
        $row = $verifyDb->query("SELECT * FROM media_files WHERE id = 505")->fetch(PDO::FETCH_ASSOC);
        assertStrict($row['alt_text_mr'], 'मूळ मजकूर', 'DB record must not be modified when scan fails');
        unset($verifyDb);
    } finally {
        if (file_exists($tempDbPath)) @unlink($tempDbPath);
    }
});

// -----------------------------------------------------------------------------
// F9. MySQL / MariaDB Live Schema Compatibility Tests (Strictly Isolated)
// -----------------------------------------------------------------------------

$runner->runTest('F9: Live MySQL/MariaDB Compatibility: disposable schema scan and failure injection', function () {
    $cfg = getTestDbConfig();
    if ($cfg === null) {
        throw new TestSkippedException('Dedicated test database not configured (requires TEST_DB_HOST, TEST_DB_PORT, TEST_DB_USER, TEST_DB_PASS, TEST_DB_CONFIRM_DESTRUCTIVE=true)');
    }

    $host = $cfg['host'];
    $port = $cfg['port'];
    $user = $cfg['user'];
    $pass = $cfg['pass'];

    $dbName = 'p0_01_test_' . bin2hex(random_bytes(4));
    if (!preg_match('/^p0_01_test_[0-9a-f]{8}$/', $dbName)) {
        throw new RuntimeException('Disposable test database name validation failed');
    }

    $myPdo = null;
    $fullPath = null;
    $tmpScript = null;
    $trackerFile = null;
    $databaseCreated = false;

    try {
        $myPdo = new PDO("mysql:host={$host};port={$port};charset=utf8mb4", $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $myPdo->exec("CREATE DATABASE `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $databaseCreated = true;
        $myPdo->exec("USE `{$dbName}`");

        // Execute real schema.sql
        $schemaSql = file_get_contents(__DIR__ . '/../database/schema.sql');
        $lines = explode("\n", $schemaSql);
        $cleanLines = [];
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if (str_starts_with($trimmed, '--') || str_starts_with($trimmed, '/*') || empty($trimmed)) continue;
            $cleanLines[] = $line;
        }
        $statements = array_filter(array_map('trim', explode(';', implode("\n", $cleanLines))));
        foreach ($statements as $stmt) {
            if (!empty($stmt)) $myPdo->exec($stmt);
        }

        // Test 1: Complete scan on real MySQL with zero references
        $resEmpty = MediaHelper::scan($myPdo, 'unused.jpg', '/uploads/unused.jpg');
        assertTrue($resEmpty->isComplete(), 'MySQL scan must be complete');
        assertFalse($resEmpty->hasReferences(), 'MySQL scan must have no references');

        // Test 2: Complete scan on real MySQL with references found
        $myPdo->exec("INSERT INTO officials (id, name_mr, name_en, role_mr, role_en, image_url) VALUES ('off-test', 'अध्यक्ष', 'President', 'मार्गदर्शक', 'Mentor', '/uploads/active_leader.jpg')");
        $resFound = MediaHelper::scan($myPdo, 'active_leader.jpg', '/uploads/active_leader.jpg');
        assertTrue($resFound->isComplete(), 'MySQL scan must find references');
        assertTrue($resFound->hasReferences(), 'MySQL scan must have references');
        assertStrict($resFound->getReferenceCount(), 1);

        // Test 3: Failure injection on real MySQL (disable FK checks, drop reports table)
        $myPdo->exec("SET FOREIGN_KEY_CHECKS = 0; DROP TABLE reports; SET FOREIGN_KEY_CHECKS = 1;");
        $resFail = MediaHelper::scan($myPdo, 'active_leader.jpg', '/uploads/active_leader.jpg');
        assertFalse($resFail->isComplete(), 'MySQL scan must be incomplete on dropped table');
        assertTrue(str_starts_with($resFail->getFailedSource() ?? '', 'reports.'));

        $threw = false;
        try {
            $resFail->hasReferences();
        } catch (MediaScanException $e) {
            $threw = true;
        }
        assertTrue($threw, 'Calling hasReferences on incomplete MySQL scan must throw');

        // Test 4: MySQL DELETE endpoint safety with failed scan
        $uploadsDir = realpath(__DIR__ . '/../uploads');
        $testFile = 'mysql_fixture_' . bin2hex(random_bytes(6)) . '.jpg';
        $fullPath = $uploadsDir . DIRECTORY_SEPARATOR . $testFile;
        file_put_contents($fullPath, 'MYSQL_DUMMY_IMAGE');

        $relPath = '/backend-php-mysql/uploads/' . $testFile;
        $myPdo->exec("INSERT INTO media_files (id, file_name, original_name, file_path, file_type, mime_type, file_size_bytes) VALUES (901, '{$testFile}', 'orig.jpg', '{$relPath}', 'image', 'image/jpeg', 1024)");

        // Unique per-run tracker file
        $trackerFile = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'mysql_unlink_' . bin2hex(random_bytes(6)) . '.tmp';

        // Execute media handler in child process connected to MySQL while reports table is dropped
        // NOTE: The temporary PHP script contains NO credentials; credentials are sent via STDIN pipe.
        $phpCode = '
            require_once "' . addslashes(__DIR__ . '/../src/Response.php') . '";
            require_once "' . addslashes(__DIR__ . '/../src/MediaHelper.php') . '";
            $handler = require "' . addslashes(__DIR__ . '/../resources/media.php') . '";

            // Receive database configuration through STDIN pipe
            $rawInput = stream_get_contents(STDIN);
            $config = json_decode((string)$rawInput, true);
            unset($rawInput);

            if (!is_array($config) || empty($config["dsn"]) || !array_key_exists("user", $config) || !array_key_exists("pass", $config)) {
                http_response_code(500);
                echo json_encode(["status" => "error", "message" => "Child process received invalid database configuration from STDIN pipe."]);
                exit(1);
            }

            $db = new PDO($config["dsn"], $config["user"], $config["pass"], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
            ]);
            unset($config); // Release configuration variable reference

            $trackerFile = "' . addslashes($trackerFile) . '";
            $spy = function($p) use ($trackerFile) {
                file_put_contents($trackerFile, "INVOKED");
                return @unlink($p);
            };
            register_shutdown_function(function() use ($trackerFile) {
                if (file_exists($trackerFile)) {
                    echo "\n__MYSQL_UNLINK_INVOKED__\n";
                    @unlink($trackerFile);
                }
            });
            $handler($db, "DELETE", true, ["id" => 901], ["id" => 901], $spy);
        ';

        $tmpScript = createSecureTempScript('mysql_route_test', $phpCode);

        // Explicit security verification: temporary script on disk must NOT contain credentials
        $scriptOnDisk = file_get_contents($tmpScript);
        if (str_contains($scriptOnDisk, $user) || ($pass !== '' && str_contains($scriptOnDisk, $pass))) {
            throw new RuntimeException("Security violation: temporary script on disk must not contain database credentials");
        }

        global $PHP_EXECUTABLE;
        $cmd = "\"{$PHP_EXECUTABLE}\" \"{$tmpScript}\"";

        // Transmit configuration JSON directly through standard input pipe using runChildProcessSafe
        $configPayload = json_encode([
            'dsn'  => "mysql:host={$host};port={$port};dbname={$dbName};charset=utf8mb4",
            'user' => $user,
            'pass' => $pass,
        ], JSON_THROW_ON_ERROR);

        $res = runChildProcessSafe($cmd, $configPayload, 15.0);
        unset($configPayload); // Release configuration payload reference

        $stdout = $res['stdout'];
        $stderr = $res['stderr'];
        $exitCode = $res['exit_code'];

        $unlinkInvoked = str_contains($stdout, '__MYSQL_UNLINK_INVOKED__');
        $cleanOutput = trim(str_replace('__MYSQL_UNLINK_INVOKED__', '', $stdout));
        $resJson = json_decode($cleanOutput, true);

        // Explicit credential protection: child output must never expose credentials
        assertFalse(str_contains($stdout, $user), 'Child STDOUT must not expose database username');
        assertFalse(str_contains($stderr, $user), 'Child STDERR must not expose database username');
        if ($pass !== '') {
            assertFalse(str_contains($stdout, $pass), 'Child STDOUT must not expose database password');
            assertFalse(str_contains($stderr, $pass), 'Child STDERR must not expose database password');
        }

        // Assertions on child process exit and output (without exposing raw output in failure messages)
        assertStrict($exitCode, 0, "Child process failed with non-zero exit code: {$exitCode}");
        assertTrue(is_array($resJson), 'Expected valid JSON response from child process');
        assertStrict($resJson['status'], 'error', 'Response status must be error');
        assertStrict($resJson['error_code'], 'MEDIA_SCAN_UNAVAILABLE', 'Error code must be MEDIA_SCAN_UNAVAILABLE');
        assertFalse($unlinkInvoked, 'MySQL unlinker must not be called on failed scan');

        // Check media_files row 901 STILL exists in real MySQL!
        $chkRow = $myPdo->query("SELECT * FROM media_files WHERE id = 901")->fetch(PDO::FETCH_ASSOC);
        assertTrue($chkRow !== false, 'MySQL media_files row 901 must not be deleted!');

        // Check physical file still exists!
        assertTrue(file_exists($fullPath), 'Physical file must not be deleted on MySQL scan failure');
    } finally {
        if ($fullPath && file_exists($fullPath)) {
            @unlink($fullPath);
        }
        if ($tmpScript && file_exists($tmpScript)) {
            @unlink($tmpScript);
        }
        if ($trackerFile && file_exists($trackerFile)) {
            @unlink($trackerFile);
        }
        cleanupDisposableDatabase($databaseCreated, $myPdo, $dbName ?? '');
    }
});

// -----------------------------------------------------------------------------
// F10. Filesystem Containment Verification (Uploads Directory Protection)
// -----------------------------------------------------------------------------

$runner->runTest('F10: Filesystem Containment: directory boundary enforcement and sibling rejection', function () {
    $tempBase = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'p0_01_containment_' . bin2hex(random_bytes(6));
    $uploadsDir = $tempBase . DIRECTORY_SEPARATOR . 'uploads';
    $siblingDir = $tempBase . DIRECTORY_SEPARATOR . 'uploads_backup';
    $nestedDir = $uploadsDir . DIRECTORY_SEPARATOR . 'gallery';
    $outsideDir = $tempBase . DIRECTORY_SEPARATOR . 'outside';

    @mkdir($uploadsDir, 0777, true);
    @mkdir($siblingDir, 0777, true);
    @mkdir($nestedDir, 0777, true);
    @mkdir($outsideDir, 0777, true);

    $validDirectFile = $uploadsDir . DIRECTORY_SEPARATOR . 'photo.jpg';
    $validNestedFile = $nestedDir . DIRECTORY_SEPARATOR . 'pic.jpg';
    $siblingFile = $siblingDir . DIRECTORY_SEPARATOR . 'photo.jpg';
    $outsideFile = $outsideDir . DIRECTORY_SEPARATOR . 'secret.txt';

    file_put_contents($validDirectFile, 'VALID_IMAGE');
    file_put_contents($validNestedFile, 'NESTED_IMAGE');
    file_put_contents($siblingFile, 'SIBLING_DATA');
    file_put_contents($outsideFile, 'OUTSIDE_DATA');

    try {
        // 1. Valid file directly inside uploads is accepted
        assertTrue(MediaHelper::isPathWithinUploads($validDirectFile, $uploadsDir), 'Direct file in uploads must be accepted');

        // 2. Valid file inside legitimate nested directory is accepted
        assertTrue(MediaHelper::isPathWithinUploads($validNestedFile, $uploadsDir), 'Nested file in uploads/gallery must be accepted');

        // 3. Sibling directory (uploads_backup) sharing string prefix is strictly REJECTED
        assertFalse(MediaHelper::isPathWithinUploads($siblingFile, $uploadsDir), 'Sibling directory uploads_backup must be rejected');

        // 4. Target outside uploads root is strictly REJECTED
        assertFalse(MediaHelper::isPathWithinUploads($outsideFile, $uploadsDir), 'Outside target must be rejected');

        // 5. Missing / unresolvable uploads root fails safely
        assertFalse(MediaHelper::isPathWithinUploads($validDirectFile, null), 'Null uploads root must fail safely');
        assertFalse(MediaHelper::isPathWithinUploads($validDirectFile, ''), 'Empty uploads root must fail safely');
        assertFalse(MediaHelper::isPathWithinUploads($validDirectFile, $tempBase . '/non_existent_folder'), 'Non-existent uploads root must fail safely');

        // 6. Non-existent target file fails safely
        assertFalse(MediaHelper::isPathWithinUploads($uploadsDir . '/does_not_exist.jpg', $uploadsDir), 'Non-existent file must fail safely');

        // 7. Uploads directory itself is NOT treated as a deletable file
        assertFalse(MediaHelper::isPathWithinUploads($uploadsDir, $uploadsDir), 'Uploads directory itself must never be accepted as a file');

        // 8. Symlink pointing outside uploads directory cannot escape containment
        if (function_exists('symlink')) {
            $symlinkPath = $uploadsDir . DIRECTORY_SEPARATOR . 'symlink_outside.txt';
            $linkCreated = @symlink($outsideFile, $symlinkPath);
            if ($linkCreated && file_exists($symlinkPath)) {
                assertFalse(
                    MediaHelper::isPathWithinUploads($symlinkPath, $uploadsDir),
                    'Symlink pointing outside uploads directory must be rejected by realpath resolution'
                );
                @unlink($symlinkPath);
            }
        }
    } finally {
        @unlink($validDirectFile);
        @unlink($validNestedFile);
        @unlink($siblingFile);
        @unlink($outsideFile);
        @rmdir($nestedDir);
        @rmdir($uploadsDir);
        @rmdir($siblingDir);
        @rmdir($outsideDir);
        @rmdir($tempBase);
    }
});

$runner->runTest('F10: Route-level DELETE containment: sibling directory file is not unlinked', function () {
    $uniqueId = bin2hex(random_bytes(6));
    $tempDbPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . "p0_01_contain_{$uniqueId}.sqlite";

    // Create a sibling directory 'uploads_backup' next to backend-php-mysql/uploads
    $siblingDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads_backup';
    @mkdir($siblingDir, 0777, true);
    $siblingFile = $siblingDir . DIRECTORY_SEPARATOR . "sibling_{$uniqueId}.jpg";
    file_put_contents($siblingFile, 'MUST_NOT_BE_UNLINKED');

    try {
        $db = createTestDatabase($tempDbPath);

        // Register media record whose file_path points to sibling directory without traversal
        $relPath = '/backend-php-mysql/uploads_backup/' . basename($siblingFile);
        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path) VALUES (777, 'sibling_{$uniqueId}.jpg', 'orig.jpg', '{$relPath}')");
        unset($db);

        $res = runMediaEndpointSubprocess($tempDbPath, 'DELETE', ['id' => 777], ['id' => 777]);

        assertTrue($res['json'] !== null, "Output must be JSON: {$res['raw']}");
        assertStrict($res['json']['status'], 'success');
        assertStrict($res['json']['deleted_id'], 777);
        // CRITICAL: file_unlinked must be false because uploads_backup is a sibling, not inside uploads!
        assertStrict($res['json']['file_unlinked'], false, 'Sibling file must NOT be unlinked');
        assertFalse($res['unlink_invoked'], 'Unlinker must not be invoked for sibling directory file');

        // Verify sibling file is still intact on disk
        assertTrue(file_exists($siblingFile), 'Sibling file must remain intact on disk');
    } finally {
        if (file_exists($tempDbPath)) @unlink($tempDbPath);
        if (file_exists($siblingFile)) @unlink($siblingFile);
        @rmdir($siblingDir);
    }
});

// -----------------------------------------------------------------------------
// F11. MySQL Integration Test Isolation and Environment Safeguards
// -----------------------------------------------------------------------------

$runner->runTest('F11: MySQL Integration Test Isolation: dedicated test env enforcement and refusal', function () {
    // Save current environment
    $origTestHost = getenv('TEST_DB_HOST');
    $origTestPort = getenv('TEST_DB_PORT');
    $origTestUser = getenv('TEST_DB_USER');
    $origTestPass = getenv('TEST_DB_PASS');
    $origTestConfirm = getenv('TEST_DB_CONFIRM_DESTRUCTIVE');
    $origTestAllowed = getenv('TEST_DB_ALLOWED_HOSTS');
    $origDbHost = getenv('DB_HOST');
    $origDbPort = getenv('DB_PORT');
    $origDbUser = getenv('DB_USER');
    $origDbPass = getenv('DB_PASS');

    try {
        // Clear all test environment variables initially
        putenv('TEST_DB_HOST');
        putenv('TEST_DB_PORT');
        putenv('TEST_DB_USER');
        putenv('TEST_DB_PASS');
        putenv('TEST_DB_CONFIRM_DESTRUCTIVE');
        putenv('TEST_DB_ALLOWED_HOSTS');

        // Assertion 9: Normal application DB_* values cannot activate F9
        putenv('DB_HOST=192.168.1.100');
        putenv('DB_PORT=3306');
        putenv('DB_USER=production_admin');
        putenv('DB_PASS=production_secret');

        $cfgUnconfigured = getTestDbConfig();
        assertStrict($cfgUnconfigured, null, 'Normal DB_* environment variables must never activate test config');

        // Helper to assert that getTestDbConfig() refuses execution and throws RuntimeException
        $assertRefusal = function (string $expectedSubstr, string $assertionMsg): void {
            $threw = false;
            try {
                getTestDbConfig();
            } catch (RuntimeException $e) {
                $threw = true;
                assertTrue(str_contains($e->getMessage(), $expectedSubstr), "Exception message must contain '{$expectedSubstr}', got: {$e->getMessage()}");
            }
            assertTrue($threw, $assertionMsg);
        };

        // Assertion 1: Missing host refuses execution
        putenv('TEST_DB_PORT=3306');
        putenv('TEST_DB_USER=test_user');
        putenv('TEST_DB_PASS=test_pass');
        putenv('TEST_DB_CONFIRM_DESTRUCTIVE=true');
        putenv('TEST_DB_HOST'); // explicitly missing
        $assertRefusal('TEST_DB_HOST', 'Missing TEST_DB_HOST must refuse execution');

        // Assertion 2: Missing port refuses execution (no silent default)
        putenv('TEST_DB_HOST=127.0.0.1');
        putenv('TEST_DB_PORT'); // explicitly missing
        $assertRefusal('TEST_DB_PORT', 'Missing TEST_DB_PORT must refuse execution (no silent defaulting)');

        // Also test invalid non-numeric port
        putenv('TEST_DB_PORT=invalid_port');
        $assertRefusal('valid port number', 'Invalid TEST_DB_PORT must refuse execution');
        putenv('TEST_DB_PORT=3306');

        // Assertion 3: Missing username refuses execution
        putenv('TEST_DB_USER'); // explicitly missing
        $assertRefusal('TEST_DB_USER', 'Missing TEST_DB_USER must refuse execution');
        putenv('TEST_DB_USER=test_user');

        // Assertion 4: Missing password refuses execution (no silent default)
        putenv('TEST_DB_PASS'); // explicitly missing
        $assertRefusal('TEST_DB_PASS', 'Missing TEST_DB_PASS must refuse execution (no silent defaulting)');
        putenv('TEST_DB_PASS=test_pass');

        // Assertion 5: Missing confirmation refuses execution
        putenv('TEST_DB_CONFIRM_DESTRUCTIVE'); // explicitly missing
        $assertRefusal('TEST_DB_CONFIRM_DESTRUCTIVE', 'Missing TEST_DB_CONFIRM_DESTRUCTIVE must refuse execution');

        // Assertion 6: Invalid confirmation refuses execution
        putenv('TEST_DB_CONFIRM_DESTRUCTIVE=false');
        $assertRefusal('TEST_DB_CONFIRM_DESTRUCTIVE', "TEST_DB_CONFIRM_DESTRUCTIVE='false' must refuse execution");

        putenv('TEST_DB_CONFIRM_DESTRUCTIVE=1');
        $assertRefusal('TEST_DB_CONFIRM_DESTRUCTIVE', "Alternative confirmation values like '1' must be rejected");

        putenv('TEST_DB_CONFIRM_DESTRUCTIVE=true'); // valid confirmation

        // Assertion 7: Arbitrary remote host rejected by default
        putenv('TEST_DB_HOST=192.168.1.50');
        $assertRefusal('rejected', 'Arbitrary remote host 192.168.1.50 must be rejected');

        putenv('TEST_DB_HOST=db.internal.production.com');
        $assertRefusal('rejected', 'Arbitrary domain host must be rejected');

        // Assertion 10: Invalid configurations do not initiate a connection
        // (Using non-routable host 10.255.255.1; validation rejects instantly with zero connection attempts)
        $start = microtime(true);
        putenv('TEST_DB_HOST=10.255.255.1');
        $assertRefusal('rejected', 'Remote unroutable host must be rejected instantly without connection attempt');
        $elapsed = microtime(true) - $start;
        assertTrue($elapsed < 0.1, 'Validation refusal must be immediate (<100ms) with zero connection attempts');

        // Assertion 8: Loopback test hosts accepted when every required setting is explicitly present
        foreach (['127.0.0.1', 'localhost', '::1'] as $loopbackHost) {
            putenv("TEST_DB_HOST={$loopbackHost}");
            putenv('TEST_DB_PORT=3306');
            putenv('TEST_DB_USER=isolated_tester');
            putenv('TEST_DB_PASS=secure_test_password_123');
            putenv('TEST_DB_CONFIRM_DESTRUCTIVE=true');

            $cfg = getTestDbConfig();
            assertTrue($cfg !== null, "Loopback host '{$loopbackHost}' must be accepted");
            assertStrict($cfg['host'], $loopbackHost);
            assertStrict($cfg['port'], '3306');
            assertStrict($cfg['user'], 'isolated_tester');
            assertStrict($cfg['pass'], 'secure_test_password_123');
        }

        // Test explicit host allowlist for dedicated remote test instances
        putenv('TEST_DB_HOST=192.168.1.50');
        putenv('TEST_DB_ALLOWED_HOSTS=192.168.1.50,10.0.0.5');
        $cfgAllowed = getTestDbConfig();
        assertTrue($cfgAllowed !== null, 'Explicitly allowlisted remote test host must be accepted');
        assertStrict($cfgAllowed['host'], '192.168.1.50');

    } finally {
        // Restore all environment variables
        if ($origTestHost !== false) putenv("TEST_DB_HOST={$origTestHost}"); else putenv('TEST_DB_HOST');
        if ($origTestPort !== false) putenv("TEST_DB_PORT={$origTestPort}"); else putenv('TEST_DB_PORT');
        if ($origTestUser !== false) putenv("TEST_DB_USER={$origTestUser}"); else putenv('TEST_DB_USER');
        if ($origTestPass !== false) putenv("TEST_DB_PASS={$origTestPass}"); else putenv('TEST_DB_PASS');
        if ($origTestConfirm !== false) putenv("TEST_DB_CONFIRM_DESTRUCTIVE={$origTestConfirm}"); else putenv('TEST_DB_CONFIRM_DESTRUCTIVE');
        if ($origTestAllowed !== false) putenv("TEST_DB_ALLOWED_HOSTS={$origTestAllowed}"); else putenv('TEST_DB_ALLOWED_HOSTS');
        if ($origDbHost !== false) putenv("DB_HOST={$origDbHost}"); else putenv('DB_HOST');
        if ($origDbPort !== false) putenv("DB_PORT={$origDbPort}"); else putenv('DB_PORT');
        if ($origDbUser !== false) putenv("DB_USER={$origDbUser}"); else putenv('DB_USER');
        if ($origDbPass !== false) putenv("DB_PASS={$origDbPass}"); else putenv('DB_PASS');
    }
});

// -----------------------------------------------------------------------------
// F12. MySQL Test Cleanup Guard Verification
// -----------------------------------------------------------------------------

$runner->runTest('F12: MySQL Test Cleanup Guard: database drop is never attempted unless creation succeeded', function () {
    $validDbName = 'p0_01_test_' . bin2hex(random_bytes(4));
    $mockPdo = new stdClass();

    // 1. Creation failure scenario: $databaseCreated remains false
    $dropAttempted = false;
    $spyDrop = function (string $db) use (&$dropAttempted) {
        $dropAttempted = true;
    };

    // Simulate failed creation flow in try/catch/finally
    $databaseCreated = false;
    try {
        // Simulated failure before CREATE DATABASE completes (e.g. permission error, timeout)
        throw new PDOException("Simulated SQLSTATE[42000]: Access denied for user to database");
        $databaseCreated = true;
    } catch (PDOException $e) {
        // Caught
    } finally {
        $result = cleanupDisposableDatabase($databaseCreated, $mockPdo, $validDbName, $spyDrop);
    }

    assertFalse($databaseCreated, 'databaseCreated flag must remain false on creation failure');
    assertFalse($dropAttempted, 'DROP DATABASE must NOT be attempted when database creation failed');
    assertFalse($result, 'cleanupDisposableDatabase must return false when creation failed');

    // 2. Successful creation scenario: $databaseCreated is true
    $dropSuccessAttempted = false;
    $spySuccess = function (string $db) use (&$dropSuccessAttempted) {
        $dropSuccessAttempted = true;
    };
    $resultSuccess = cleanupDisposableDatabase(true, $mockPdo, $validDbName, $spySuccess);
    assertTrue($dropSuccessAttempted, 'DROP DATABASE must be executed when database creation succeeded');
    assertTrue($resultSuccess, 'cleanupDisposableDatabase must return true when creation succeeded');

    // 3. Name guard scenario: creation succeeded, but database name does not match disposable naming pattern
    $nonTestDropAttempted = false;
    $spyNonTest = function (string $db) use (&$nonTestDropAttempted) {
        $nonTestDropAttempted = true;
    };
    $resultNonTest = cleanupDisposableDatabase(true, $mockPdo, 'shrikrushna_production', $spyNonTest);
    assertFalse($nonTestDropAttempted, 'DROP DATABASE must NEVER be attempted on non-test database name');
    assertFalse($resultNonTest, 'cleanupDisposableDatabase must return false on non-test database name');

    // 4. Null connection scenario: $pdo is null
    $nullPdoDropAttempted = false;
    $spyNull = function (string $db) use (&$nullPdoDropAttempted) {
        $nullPdoDropAttempted = true;
    };
    $resultNull = cleanupDisposableDatabase(true, null, $validDbName, $spyNull);
    assertFalse($nullPdoDropAttempted, 'DROP DATABASE must not be attempted when PDO connection is null');
    assertFalse($resultNull, 'cleanupDisposableDatabase must return false when PDO is null');
});

// -----------------------------------------------------------------------------
// F13. Secure Child-Process Pipe Credential Transfer Verification
// -----------------------------------------------------------------------------

$runner->runTest('F13: Secure Child-Process Pipe Credential Transfer (STDIN pipe verification)', function () {
    global $PHP_EXECUTABLE;

    $secretUser = 'isolated_audit_user_' . bin2hex(random_bytes(4));
    $secretPass = 'super_secret_pass_' . bin2hex(random_bytes(4));

    $childScriptCode = '<?php
        $raw = stream_get_contents(STDIN);
        $cfg = json_decode((string)$raw, true);
        unset($raw);

        if (!is_array($cfg) || empty($cfg["user"]) || empty($cfg["pass"])) {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => "Invalid STDIN configuration payload"]);
            exit(1);
        }

        // Simulate PDO verification using received credentials
        $db = new PDO("sqlite::memory:");
        $stmt = $db->query("SELECT 1 AS ok");
        $ok = (int)$stmt->fetchColumn();

        // Release configuration variable reference
        $userLen = strlen($cfg["user"]);
        $passLen = strlen($cfg["pass"]);
        unset($cfg);

        echo json_encode([
            "status"    => "success",
            "connected" => ($ok === 1),
            "user_len"  => $userLen,
            "pass_len"  => $passLen,
        ]);
    ';

    $tempScript = null;
    $deadlockScript = null;
    $earlyExitScript = null;
    $closedStreamsScript = null;
    $infiniteScript = null;

    try {
        // 1. Temporary script creation: complete write, restrictive permissions, readability
        $tempScript = createSecureTempScript('proc_pipe_test', $childScriptCode);
        assertTrue(is_readable($tempScript), 'Temporary script must be readable');

        // On POSIX platforms, verify exact 0600 mode; on Windows, document FAT/NTFS ACL limitation
        if (PHP_OS_FAMILY !== 'Windows') {
            $perms = fileperms($tempScript) & 0777;
            assertStrict($perms, 0600, 'Temporary script on POSIX must have mode 0600');
        }

        // Verify that the generated temporary script on disk contains ZERO credentials
        $diskContent = file_get_contents($tempScript);
        assertFalse(str_contains($diskContent, $secretUser), 'Temporary script on disk must not contain username');
        assertFalse(str_contains($diskContent, $secretPass), 'Temporary script on disk must not contain password');
        assertFalse(str_contains($diskContent, base64_encode($secretUser)), 'Temporary script on disk must not contain encoded username');
        assertFalse(str_contains($diskContent, base64_encode($secretPass)), 'Temporary script on disk must not contain encoded password');

        // 2. Verify process command-line arguments contain NO credentials
        $cmd = "\"{$PHP_EXECUTABLE}\" -d extension=pdo_sqlite \"{$tempScript}\"";
        assertFalse(str_contains($cmd, $secretUser), 'Command arguments must not contain username');
        assertFalse(str_contains($cmd, $secretPass), 'Command arguments must not contain password');

        // 3. Test writeAllToPipe helper unit invariants
        $invalidPipeThrown = false;
        try {
            writeAllToPipe(false, "payload");
        } catch (RuntimeException $e) {
            $invalidPipeThrown = true;
            assertFalse(str_contains($e->getMessage(), "payload"), 'Error message must not leak payload data');
            assertFalse(str_contains($e->getMessage(), $secretUser), 'Error message must not leak username');
            assertFalse(str_contains($e->getMessage(), $secretPass), 'Error message must not leak password');
        }
        assertTrue($invalidPipeThrown, 'writeAllToPipe must throw RuntimeException on invalid pipe');

        // 4. Strengthened early child exit & broken pipe test
        // Must fail if the child process cannot be started; verifies child exits before parent finishes writing
        $earlyExitScript = createSecureTempScript('early_exit', '<?php exit(0);');
        $earlyCmd = "\"{$PHP_EXECUTABLE}\" \"{$earlyExitScript}\"";
        $descriptors = [
            0 => ['pipe', 'r'],
            1 => ['pipe', 'w'],
            2 => ['pipe', 'w'],
        ];
        $earlyProc = @proc_open($earlyCmd, $descriptors, $earlyPipes);
        assertTrue(is_resource($earlyProc), 'Child process must start successfully for early exit test');

        // Wait actively for the child to exit before write verification continues
        $childTerminated = false;
        $earlyWaitDeadline = microtime(true) + 3.0;
        while (microtime(true) < $earlyWaitDeadline) {
            $st = @proc_get_status($earlyProc);
            if (!$st || !$st['running']) {
                $childTerminated = true;
                break;
            }
            usleep(10000); // 10ms
        }
        assertTrue($childTerminated, 'Child process must exit before write verification continues');

        $brokenPipeHandled = false;
        try {
            // Write payload to closed pipe to verify parent detects broken pipe / stream error
            writeAllToPipe($earlyPipes[0], str_repeat("DUMMY_CREDENTIALS_DATA\n", 4096), 0.0, $earlyProc);
        } catch (RuntimeException $e) {
            $brokenPipeHandled = true;
            assertFalse(str_contains($e->getMessage(), "DUMMY_CREDENTIALS"), 'Broken pipe error must not leak payload');
            assertFalse(str_contains($e->getMessage(), $secretUser), 'Broken pipe error must not leak username');
            assertFalse(str_contains($e->getMessage(), $secretPass), 'Broken pipe error must not leak password');
        } finally {
            if (isset($earlyPipes[0]) && is_resource($earlyPipes[0])) {
                @fclose($earlyPipes[0]);
            }
            if (isset($earlyPipes[1]) && is_resource($earlyPipes[1])) {
                @fclose($earlyPipes[1]);
            }
            if (isset($earlyPipes[2]) && is_resource($earlyPipes[2])) {
                @fclose($earlyPipes[2]);
            }
            if (is_resource($earlyProc)) {
                @proc_close($earlyProc);
            }
        }
        assertTrue($brokenPipeHandled, 'writeAllToPipe must detect and handle closed/broken pipe gracefully');

        // 5. Test valid STDIN JSON payload execution via runChildProcessSafe
        $validPayload = json_encode(['user' => $secretUser, 'pass' => $secretPass], JSON_THROW_ON_ERROR);
        $res = runChildProcessSafe($cmd, $validPayload, 10.0);
        unset($validPayload); // Release payload reference

        assertStrict($res['exit_code'], 0, 'Child process must exit with 0');
        $json = json_decode(trim($res['stdout']), true);
        assertTrue(is_array($json), 'Output must be valid JSON');
        assertStrict($json['status'], 'success');
        assertStrict($json['connected'], true);
        assertStrict($json['user_len'], strlen($secretUser));
        assertStrict($json['pass_len'], strlen($secretPass));
        assertFalse(str_contains($res['stdout'], $secretUser), 'Child stdout must not leak username');
        assertFalse(str_contains($res['stdout'], $secretPass), 'Child stdout must not leak password');
        assertFalse(str_contains($res['stderr'], $secretUser), 'Child stderr must not leak username');
        assertFalse(str_contains($res['stderr'], $secretPass), 'Child stderr must not leak password');

        // 6. Test failure handling when STDIN receives invalid JSON
        $resInvalid = runChildProcessSafe($cmd, 'not-a-valid-json-payload', 10.0);
        assertStrict($resInvalid['exit_code'], 1, 'Child must exit with code 1 when STDIN receives invalid JSON');
        $failJson1 = json_decode(trim($resInvalid['stdout']), true);
        assertTrue(is_array($failJson1), 'Child error output must be valid JSON');
        assertStrict($failJson1['status'], 'error');
        assertFalse(str_contains($resInvalid['stdout'], $secretUser), 'Error output stdout must not leak username');
        assertFalse(str_contains($resInvalid['stdout'], $secretPass), 'Error output stdout must not leak password');
        assertFalse(str_contains($resInvalid['stderr'], $secretUser), 'Error output stderr must not leak username');
        assertFalse(str_contains($resInvalid['stderr'], $secretPass), 'Error output stderr must not leak password');

        // 7. Test failure handling when STDIN receives JSON missing required fields
        $resMissing = runChildProcessSafe($cmd, json_encode(['user' => $secretUser]), 10.0);
        assertStrict($resMissing['exit_code'], 1, 'Child must exit with code 1 when STDIN payload misses required fields');
        $failJson2 = json_decode(trim($resMissing['stdout']), true);
        assertTrue(is_array($failJson2), 'Child error output must be valid JSON');
        assertStrict($failJson2['status'], 'error');
        assertFalse(str_contains($resMissing['stdout'], $secretUser), 'Error output stdout must not leak username');
        assertFalse(str_contains($resMissing['stdout'], $secretPass), 'Error output stdout must not leak password');
        assertFalse(str_contains($resMissing['stderr'], $secretUser), 'Error output stderr must not leak username');
        assertFalse(str_contains($resMissing['stderr'], $secretPass), 'Error output stderr must not leak password');

        // 8. Test child process startup failure handling
        $bogusCmd = "\"{$PHP_EXECUTABLE}\" \"non_existent_script_" . bin2hex(random_bytes(6)) . ".php\"";
        $resStartupFail = runChildProcessSafe($bogusCmd, null, 5.0);
        assertTrue($resStartupFail['exit_code'] !== 0, 'Process with invalid target script must return non-zero exit code');
        assertFalse(str_contains($resStartupFail['stdout'], $secretUser), 'Startup fail stdout must not leak username');
        assertFalse(str_contains($resStartupFail['stdout'], $secretPass), 'Startup fail stdout must not leak password');
        assertFalse(str_contains($resStartupFail['stderr'], $secretUser), 'Startup fail stderr must not leak username');
        assertFalse(str_contains($resStartupFail['stderr'], $secretPass), 'Startup fail stderr must not leak password');

        // 9. Test deadlock prevention: concurrent large STDOUT and STDERR stream draining
        $deadlockCode = '<?php
            $data = str_repeat("X", 50000);
            fwrite(STDERR, $data);
            echo $data;
        ';
        $deadlockScript = createSecureTempScript('deadlock_test', $deadlockCode);
        $deadlockCmd = "\"{$PHP_EXECUTABLE}\" \"{$deadlockScript}\"";
        $startTime = microtime(true);
        $resDeadlock = runChildProcessSafe($deadlockCmd, null, 10.0);
        $elapsed = microtime(true) - $startTime;

        assertStrict($resDeadlock['exit_code'], 0, 'Deadlock test process must exit with 0');
        assertStrict(strlen($resDeadlock['stdout']), 50000, 'All STDOUT bytes must be captured without deadlock');
        assertStrict(strlen($resDeadlock['stderr']), 50000, 'All STDERR bytes must be captured without deadlock');
        assertTrue($elapsed < 5.0, "Concurrent draining must complete quickly without blocking (took {$elapsed}s)");

        // 10. Focused regression: Child that closes output streams but keeps running beyond timeout
        $closedStreamsCode = '<?php
            echo "INITIAL_OUTPUT\n";
            fclose(STDOUT);
            fclose(STDERR);
            sleep(15);
        ';
        $closedStreamsScript = createSecureTempScript('closed_streams_hang', $closedStreamsCode);
        $closedCmd = "\"{$PHP_EXECUTABLE}\" \"{$closedStreamsScript}\"";
        $hangTimeout = 1.0;
        $hangStart = microtime(true);
        $hangTimedOut = false;

        try {
            runChildProcessSafe($closedCmd, null, $hangTimeout);
        } catch (RuntimeException $e) {
            $hangTimedOut = true;
            assertFalse(str_contains($e->getMessage(), $secretUser), 'Timeout exception must not leak username');
            assertFalse(str_contains($e->getMessage(), $secretPass), 'Timeout exception must not leak password');
        }
        $hangDuration = microtime(true) - $hangStart;

        assertTrue($hangTimedOut, 'runChildProcessSafe must terminate child and time out when output streams are closed but child keeps running');
        assertTrue($hangDuration < 3.5, "Timeout and process reaping must complete within bounded time (took {$hangDuration}s)");

        // 11. Focused regression: Process termination and reaping on infinite loop timeout
        $infiniteCode = '<?php
            while (true) {
                usleep(50000);
            }
        ';
        $infiniteScript = createSecureTempScript('infinite_hang', $infiniteCode);
        $infiniteCmd = "\"{$PHP_EXECUTABLE}\" \"{$infiniteScript}\"";
        $infStart = microtime(true);
        $infTimedOut = false;
        try {
            runChildProcessSafe($infiniteCmd, null, 0.5);
        } catch (RuntimeException $e) {
            $infTimedOut = true;
            assertFalse(str_contains($e->getMessage(), $secretUser), 'Timeout exception must not leak username');
            assertFalse(str_contains($e->getMessage(), $secretPass), 'Timeout exception must not leak password');
        }
        $infDuration = microtime(true) - $infStart;
        assertTrue($infTimedOut, 'runChildProcessSafe must terminate child process and time out on infinite loop');
        assertTrue($infDuration < 2.5, "Infinite loop child must be terminated and reaped promptly (took {$infDuration}s)");
    } finally {
        if ($tempScript && file_exists($tempScript)) {
            @unlink($tempScript);
        }
        if ($deadlockScript && file_exists($deadlockScript)) {
            @unlink($deadlockScript);
        }
        if ($earlyExitScript && file_exists($earlyExitScript)) {
            @unlink($earlyExitScript);
        }
        if ($closedStreamsScript && file_exists($closedStreamsScript)) {
            @unlink($closedStreamsScript);
        }
        if ($infiniteScript && file_exists($infiniteScript)) {
            @unlink($infiniteScript);
        }
    }
});

// -----------------------------------------------------------------------------
// F14. Bulk Delete Unused & announcement_photos Protection
// -----------------------------------------------------------------------------

$runner->runTest('F14: Bulk delete unused deletes unreferenced files and preserves announcement_photos references', function () {
    $uniqueId = bin2hex(random_bytes(6));
    $tempDbPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . "p0_01_f10_{$uniqueId}.sqlite";
    $uploadsDir = realpath(__DIR__ . '/../uploads');
    $unusedFile = "p0_01_f10_unused_{$uniqueId}.jpg";
    $annPhotoFile = "p0_01_f10_ann_{$uniqueId}.jpg";
    $unusedPhys = $uploadsDir . DIRECTORY_SEPARATOR . $unusedFile;
    $annPhys = $uploadsDir . DIRECTORY_SEPARATOR . $annPhotoFile;

    try {
        $db = createTestDatabase($tempDbPath);
        file_put_contents($unusedPhys, 'UNUSED_IMG');
        file_put_contents($annPhys, 'ANN_PHOTO_IMG');

        $relUnused = '/backend-php-mysql/uploads/' . $unusedFile;
        $relAnn = '/backend-php-mysql/uploads/' . $annPhotoFile;

        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path) VALUES (701, '{$unusedFile}', 'u.jpg', '{$relUnused}')");
        $db->exec("INSERT INTO media_files (id, file_name, original_name, file_path) VALUES (702, '{$annPhotoFile}', 'a.jpg', '{$relAnn}')");
        $db->exec("INSERT INTO announcement_photos (id, caption_mr, image_url) VALUES ('1', 'बातमी स्लाईड', '{$relAnn}')");
        unset($db);

        // Even if client passes BOTH 701 and 702 in selected mode, 702 must be skipped because it is referenced in announcement_photos
        $res = runMediaEndpointSubprocess(
            $tempDbPath,
            'POST',
            ['mode' => 'selected', 'ids' => [701, 702]],
            ['action' => 'bulk_delete_unused']
        );

        assertTrue($res['json'] !== null, "Output must be valid JSON: {$res['raw']}");
        assertStrict($res['json']['success'], true, 'Bulk delete should succeed');
        assertStrict($res['json']['data']['deleted_count'], 1, 'Only 1 unreferenced file should be deleted');
        assertStrict($res['json']['data']['skipped_in_use_count'], 1, 'Referenced file in announcement_photos must be skipped');
        assertFalse(file_exists($unusedPhys), 'Unreferenced physical file must be deleted from disk');
        assertTrue(file_exists($annPhys), 'Referenced announcement_photos file must remain on disk');

        $verifyDb = new PDO("sqlite:{$tempDbPath}");
        assertTrue($verifyDb->query("SELECT * FROM media_files WHERE id = 701")->fetch() === false, 'Deleted row 701 should be absent');
        assertTrue($verifyDb->query("SELECT * FROM media_files WHERE id = 702")->fetch() !== false, 'Protected row 702 must still exist');
        unset($verifyDb);
    } finally {
        if (file_exists($tempDbPath)) @unlink($tempDbPath);
        if (file_exists($unusedPhys)) @unlink($unusedPhys);
        if (file_exists($annPhys)) @unlink($annPhys);
    }
});

// Run all tests and exit with appropriate code
$ok = $runner->summary();
exit($ok ? 0 : 1);
