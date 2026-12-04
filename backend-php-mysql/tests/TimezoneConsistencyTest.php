<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('Access Denied: Tests can only be executed via CLI.');
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../api/auth_helper.php';

$passed = 0;
$failed = 0;

function tzAssert(bool $condition, string $label): void {
    global $passed, $failed;
    if ($condition) {
        $passed++;
    } else {
        $failed++;
        fwrite(STDERR, "FAIL: {$label}\n");
    }
}

// 1. Unit tests for isUtcSessionExpired across arbitrary PHP default timezones
$originalTz = date_default_timezone_get();
$fixedNow = 1796380000; // Fixed epoch second

foreach (['UTC', 'Asia/Kolkata', 'America/New_York'] as $simTz) {
    date_default_timezone_set($simTz);

    $futureUtc = gmdate('Y-m-d H:i:s', $fixedNow + 3600);
    $pastUtc   = gmdate('Y-m-d H:i:s', $fixedNow - 60);
    $exactUtc  = gmdate('Y-m-d H:i:s', $fixedNow);

    tzAssert(isUtcSessionExpired($futureUtc, $fixedNow) === false, "[{$simTz}] future UTC expiry is valid");
    tzAssert(isUtcSessionExpired($pastUtc, $fixedNow) === true, "[{$simTz}] past UTC expiry is rejected");
    tzAssert(isUtcSessionExpired($exactUtc, $fixedNow) === true, "[{$simTz}] exact-second boundary is expired");
    tzAssert(isUtcSessionExpired('', $fixedNow) === true, "[{$simTz}] empty expiry fails closed");
    tzAssert(isUtcSessionExpired(null, $fixedNow) === true, "[{$simTz}] null expiry fails closed");
    tzAssert(isUtcSessionExpired('not-a-date', $fixedNow) === true, "[{$simTz}] malformed expiry fails closed");
}

// 2. Verify gmdate-style issuance round-trips consistently even if PHP global TZ differs
date_default_timezone_set('Asia/Kolkata');
$issuedNow = time();
$issuedExpires = gmdate('Y-m-d H:i:s', $issuedNow + 28800);
tzAssert(isUtcSessionExpired($issuedExpires, $issuedNow) === false, 'UTC gmdate +8h expiry validates under Asia/Kolkata PHP TZ');
tzAssert(isUtcSessionExpired($issuedExpires, $issuedNow + 28800) === true, 'UTC gmdate +8h expiry expires after 8h');

// 3. Real MySQL read-only session timezone checks (no schema or data mutations)
$pdo = (new Database())->getConnection();
tzAssert($pdo instanceof PDO, 'Database::getConnection() returns active PDO connection');
tzAssert(date_default_timezone_get() === 'Asia/Kolkata', 'Database::getConnection() does not mutate global PHP timezone');

$row = $pdo->query("
    SELECT @@session.time_zone AS session_tz,
           NOW() AS mysql_now,
           UTC_TIMESTAMP() AS mysql_utc,
           DATE_SUB(NOW(), INTERVAL 1 DAY) AS mysql_minus_1d,
           TIMEDIFF(NOW(), UTC_TIMESTAMP()) AS utc_diff
")->fetch(PDO::FETCH_ASSOC);

tzAssert(($row['session_tz'] ?? '') === '+00:00', 'MySQL session time_zone is pinned to +00:00');
tzAssert(($row['utc_diff'] ?? '') === '00:00:00', 'MySQL NOW() matches UTC_TIMESTAMP() with zero skew');

$phpUtcNow = gmdate('Y-m-d H:i:s');
$mysqlTs = strtotime((string)$row['mysql_now'] . ' UTC');
$phpTs = strtotime($phpUtcNow . ' UTC');
tzAssert($mysqlTs !== false && $phpTs !== false && abs($mysqlTs - $phpTs) <= 5, 'MySQL NOW() matches PHP UTC within 5s tolerance');

$mysqlMinus1dTs = strtotime((string)$row['mysql_minus_1d'] . ' UTC');
tzAssert($mysqlMinus1dTs !== false && abs(($phpTs - 86400) - $mysqlMinus1dTs) <= 5, 'MySQL DATE_SUB(NOW(), INTERVAL 1 DAY) matches PHP UTC - 86400s');

date_default_timezone_set($originalTz);

// 4. Static regression assertions on P1-01 target files
$dbSrc   = file_get_contents(__DIR__ . '/../config/database.php') ?: '';
$authSrc = file_get_contents(__DIR__ . '/../api/auth.php') ?: '';
$helpSrc = file_get_contents(__DIR__ . '/../api/auth_helper.php') ?: '';
$inqSrc  = file_get_contents(__DIR__ . '/../resources/inquiries.php') ?: '';

tzAssert(str_contains($dbSrc, "SET time_zone = '+00:00'"), 'database.php sets MySQL session time_zone to +00:00');
tzAssert(!str_contains($dbSrc, 'date_default_timezone_set'), 'database.php does not alter global PHP timezone');
tzAssert(str_contains($authSrc, "gmdate('Y-m-d H:i:s', time() + \$ttlSeconds)"), 'auth.php writes expires_at in UTC via gmdate');
tzAssert(str_contains($helpSrc, 'isUtcSessionExpired('), 'auth_helper.php uses isUtcSessionExpired helper');
tzAssert(str_contains($inqSrc, "gmdate('Y-m-d H:i:s')"), 'inquiries.php writes replied_at in UTC via gmdate');

echo "TimezoneConsistencyTest: {$passed} passed, {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
