<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('Access Denied: Tests can only be executed via CLI.');
}

define('SET_ADMIN_PASSWORD_LIB_ONLY', true);
require_once __DIR__ . '/../bin/set_admin_password.php';

$passed = 0;
$failed = 0;

function p102Assert(bool $condition, string $label): void {
    global $passed, $failed;
    if ($condition) {
        $passed++;
    } else {
        $failed++;
        fwrite(STDERR, "FAIL: {$label}\n");
    }
}

// 1. Username validation
p102Assert(validateAdminUsername('prod.secretary_01') === null, 'accepts valid username with dot, underscore, hyphen');
p102Assert(validateAdminUsername(str_repeat('a', 64)) === null, 'accepts 64-char boundary username');
p102Assert(validateAdminUsername('') !== null, 'rejects empty username');
p102Assert(validateAdminUsername('   ') !== null, 'rejects whitespace-only username');
p102Assert(validateAdminUsername(str_repeat('a', 65)) !== null, 'rejects >64-char username');
p102Assert(validateAdminUsername('bad user') !== null, 'rejects spaces in username');
p102Assert(validateAdminUsername("admin'OR1=1") !== null, 'rejects quotes and = in username');
p102Assert(validateAdminUsername('admin@org') !== null, 'rejects @ in username');

// 2. Email validation (optional)
p102Assert(validateAdminEmail('') === null, 'accepts blank optional email');
p102Assert(validateAdminEmail('contact@shrikrushnasanstha.org') === null, 'accepts valid email');
p102Assert(validateAdminEmail('not-an-email') !== null, 'rejects invalid email');
p102Assert(validateAdminEmail(str_repeat('a', 140) . '@example.org') !== null, 'rejects >150-char email');

// 3. SQL literal escaping for backslashes & single quotes
p102Assert(escapeSqlStringLiteral("O'Brien") === "O''Brien", 'escapes single quote');
p102Assert(escapeSqlStringLiteral('Dir\\Name') === 'Dir\\\\Name', 'escapes backslash');
p102Assert(escapeSqlStringLiteral("C:\\temp\\'test'") === "C:\\\\temp\\\\''test''", 'escapes backslash followed by single quote safely');

// 4. Generated offline INSERT SQL & independent salting
$hash1 = password_hash('TestAdminPass#91', PASSWORD_DEFAULT);
$hash2 = password_hash('TestAdminPass#91', PASSWORD_DEFAULT);
p102Assert($hash1 !== $hash2, 'PASSWORD_DEFAULT generates unique random salts per call');
p102Assert(password_verify('TestAdminPass#91', $hash1) && password_verify('TestAdminPass#91', $hash2), 'Both generated hashes verify');

$sqlWithEmail = buildOfflineAdminInsertSql('prod.admin1', $hash1, "Smt. Savita's \\Desk", 'office@example.org', 'Secretary\\Lead');
p102Assert(str_contains($sqlWithEmail, "'prod.admin1'"), 'INSERT includes validated username');
p102Assert(str_contains($sqlWithEmail, "'Smt. Savita''s \\\\Desk'"), 'INSERT safely escapes quote and backslash in full_name');
p102Assert(str_contains($sqlWithEmail, "'office@example.org'"), 'INSERT includes email literal when supplied');
p102Assert(str_contains($sqlWithEmail, "'Secretary\\\\Lead'"), 'INSERT safely escapes backslash in role');

$sqlNullEmail = buildOfflineAdminInsertSql('prod.admin2', $hash2, 'Trustee Two', '', 'Trustee');
p102Assert(str_contains($sqlNullEmail, ', NULL, '), 'INSERT emits SQL NULL when email is omitted');

// 5. Subprocess offline --print-sql test (zero DB connection)
$scriptPath = realpath(__DIR__ . '/../bin/set_admin_password.php');
$phpExe = PHP_BINARY;

$runCli = static function (string $stdinData) use ($phpExe, $scriptPath): array {
    $descriptors = [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ];
    $proc = proc_open([$phpExe, $scriptPath, '--print-sql'], $descriptors, $pipes);
    if (!is_resource($proc)) {
        return [-1, '', 'Failed to launch process'];
    }
    fwrite($pipes[0], $stdinData);
    fclose($pipes[0]);
    $stdout = stream_get_contents($pipes[1]) ?: '';
    $stderr = stream_get_contents($pipes[2]) ?: '';
    fclose($pipes[1]);
    fclose($pipes[2]);
    $code = proc_close($proc);
    return [$code, $stdout, $stderr];
};

// 5a. Two separate offline runs produce distinct valid SQL statements without touching any DB
[$codeA, $outA] = $runCli("prod_alpha\nAlpha Name\n\nAdmin\nOfflineTest#901\nOfflineTest#901\n");
[$codeB, $outB] = $runCli("prod_beta\nBeta Name\nbeta@example.org\nTrustee\nOfflineTest#901\nOfflineTest#901\n");
p102Assert($codeA === 0 && str_contains($outA, "VALUES ('prod_alpha', "), 'Offline CLI --print-sql succeeds for first admin');
p102Assert($codeB === 0 && str_contains($outB, "VALUES ('prod_beta', "), 'Offline CLI --print-sql succeeds for second admin with email');

preg_match("/VALUES \('prod_alpha', '([^']+)'/", $outA, $mA);
preg_match("/VALUES \('prod_beta', '([^']+)'/", $outB, $mB);
p102Assert(!empty($mA[1]) && !empty($mB[1]) && $mA[1] !== $mB[1], 'Offline CLI --print-sql produces independently salted hashes across runs');
unset($outA, $outB, $mA, $mB);

// 5b. Invalid username rejects then exits cleanly on EOF (no infinite loop)
[$codeBadUser, $outBadUser] = $runCli("invalid user with spaces\n");
p102Assert($codeBadUser === 1 && str_contains($outBadUser, 'Username may only contain'), 'Offline CLI rejects invalid username and exits cleanly on EOF');

// 5c. Invalid email rejects then exits cleanly on EOF
[$codeBadEmail, $outBadEmail] = $runCli("valid_user\nFull Name\nnot-an-email\n");
p102Assert($codeBadEmail === 1 && str_contains($outBadEmail, 'valid email address'), 'Offline CLI rejects invalid email and exits cleanly on EOF');

echo "AdminPasswordUtilityTest: {$passed} passed, {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
