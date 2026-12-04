<?php
/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Secure Interactive Administrator Management Utility
 *
 * Usage:
 *   Normal mode (connects to MySQL DB):
 *     php backend-php-mysql/bin/set_admin_password.php
 *
 *   Offline SQL generator mode (no DB connection required):
 *     php backend-php-mysql/bin/set_admin_password.php --print-sql
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode([
        'status' => 'error',
        'success' => false,
        'message' => 'Access Denied: This utility can only be executed via the command-line interface (CLI).'
    ], JSON_UNESCAPED_UNICODE);
    exit(1);
}

function promptInput(string $prompt, string $default = ''): string {
    $display = $default !== '' ? "{$prompt} [{$default}]: " : "{$prompt}: ";
    echo $display;
    $raw = fgets(STDIN);
    if ($raw === false) {
        if ($default !== '') {
            return $default;
        }
        fwrite(STDERR, "Aborted: End of input reached." . PHP_EOL);
        exit(1);
    }
    $clean = preg_replace('/^\xEF\xBB\xBF/', '', $raw);
    $input = trim((string)$clean);
    return $input !== '' ? $input : $default;
}

function promptPasswordWithConfirmation(string $promptLabel = "Enter Password (min 12 chars, upper, lower, number/symbol)"): string {
    while (true) {
        $p1 = promptHiddenPassword($promptLabel);
        $err = validatePasswordPolicy($p1);
        if ($err !== null) {
            echo "  [!] {$err}" . PHP_EOL;
            if (feof(STDIN)) {
                fwrite(STDERR, "Aborted: End of input reached." . PHP_EOL);
                exit(1);
            }
            continue;
        }

        $p2 = promptHiddenPassword("Confirm Password");
        if ($p1 !== $p2) {
            echo "  [!] Passwords do not match. Please try again." . PHP_EOL;
            if (feof(STDIN)) {
                fwrite(STDERR, "Aborted: End of input reached." . PHP_EOL);
                exit(1);
            }
            continue;
        }

        unset($p2);
        return $p1;
    }
}

function validateAdminUsername(string $username): ?string {
    $trimmed = trim($username);
    if ($trimmed === '') {
        return "Username is required.";
    }
    if (strlen($trimmed) > 64) {
        return "Username must not exceed 64 characters.";
    }
    if (!preg_match('/^[a-zA-Z0-9._-]+$/', $trimmed)) {
        return "Username may only contain letters, numbers, dots (.), underscores (_), and hyphens (-).";
    }
    return null;
}

function validateAdminEmail(string $email): ?string {
    $trimmed = trim($email);
    if ($trimmed === '') {
        return null;
    }
    if (mb_strlen($trimmed, 'UTF-8') > 150) {
        return "Email must not exceed 150 characters.";
    }
    if (filter_var($trimmed, FILTER_VALIDATE_EMAIL) === false) {
        return "Please enter a valid email address or leave blank.";
    }
    return null;
}

function escapeSqlStringLiteral(string $value): string {
    return str_replace(['\\', "'"], ['\\\\', "''"], $value);
}

function buildOfflineAdminInsertSql(
    string $username,
    string $passwordHash,
    string $fullName,
    string $email,
    string $role
): string {
    $escUser  = escapeSqlStringLiteral($username);
    $escHash  = escapeSqlStringLiteral($passwordHash);
    $escName  = escapeSqlStringLiteral($fullName);
    $escRole  = escapeSqlStringLiteral($role);
    $escEmail = $email !== '' ? "'" . escapeSqlStringLiteral($email) . "'" : "NULL";

    return "INSERT INTO `admins` (`username`, `password_hash`, `full_name`, `email`, `role`, `created_at`, `updated_at`)" . PHP_EOL
         . "VALUES ('{$escUser}', '{$escHash}', '{$escName}', {$escEmail}, '{$escRole}', NOW(), NOW());";
}

function promptValidatedUsername(string $promptText, string $default): string {
    while (true) {
        $candidate = trim(promptInput($promptText, $default));
        $err = validateAdminUsername($candidate);
        if ($err === null) {
            return $candidate;
        }
        echo "  [!] {$err}" . PHP_EOL;
        if (feof(STDIN)) {
            fwrite(STDERR, "Aborted: End of input reached." . PHP_EOL);
            exit(1);
        }
    }
}

function promptValidatedEmail(string $promptText): string {
    while (true) {
        $candidate = trim(promptInput($promptText, ""));
        $err = validateAdminEmail($candidate);
        if ($err === null) {
            return $candidate;
        }
        echo "  [!] {$err}" . PHP_EOL;
        if (feof(STDIN)) {
            fwrite(STDERR, "Aborted: End of input reached." . PHP_EOL);
            exit(1);
        }
    }
}

function promptHiddenPassword(string $prompt): string {
    if (function_exists('stream_isatty') && !stream_isatty(STDIN)) {
        $raw = fgets(STDIN);
        return rtrim($raw !== false ? $raw : '', "\r\n");
    }

    $isWin = (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN');

    if ($isWin) {
        echo $prompt . ": ";
        $cmd = 'powershell -NoProfile -Command "$sec = Read-Host -AsSecureString; if ($sec) { $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec); $plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr); [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr); [Console]::Out.Write($plain) }"';
        $output = @shell_exec($cmd);
        echo PHP_EOL;

        if ($output === null) {
            echo "Notice: Masked input is unavailable in this environment." . PHP_EOL;
            echo "Password will be visible on screen. Do you want to proceed? (y/n): ";
            $ans = trim((string)fgets(STDIN));
            if (strtolower($ans) !== 'y') {
                fwrite(STDERR, "Aborted by user." . PHP_EOL);
                exit(1);
            }
            echo $prompt . " (visible): ";
            return rtrim((string)fgets(STDIN), "\r\n");
        }
        return rtrim((string)$output, "\r\n");
    } else {
        if (function_exists('shell_exec')) {
            echo $prompt . ": ";
            @shell_exec('stty -echo');
            $raw = fgets(STDIN);
            @shell_exec('stty echo');
            echo PHP_EOL;

            if ($raw === false) {
                echo "Notice: Masked input is unavailable in this environment." . PHP_EOL;
                echo "Password will be visible on screen. Do you want to proceed? (y/n): ";
                $ans = trim((string)fgets(STDIN));
                if (strtolower($ans) !== 'y') {
                    fwrite(STDERR, "Aborted by user." . PHP_EOL);
                    exit(1);
                }
                echo $prompt . " (visible): ";
                return rtrim((string)fgets(STDIN), "\r\n");
            }
            return rtrim($raw, "\r\n");
        }

        echo "Notice: Masked input is unavailable in this environment." . PHP_EOL;
        echo "Password will be visible on screen. Do you want to proceed? (y/n): ";
        $ans = trim((string)fgets(STDIN));
        if (strtolower($ans) !== 'y') {
            fwrite(STDERR, "Aborted by user." . PHP_EOL);
            exit(1);
        }
        echo $prompt . " (visible): ";
        return rtrim((string)fgets(STDIN), "\r\n");
    }
}

function validatePasswordPolicy(string $pwd): ?string {
    if (strlen($pwd) < 12) {
        return "Password is too short. Minimum 12 characters required.";
    }
    if (!preg_match('/[A-Z]/', $pwd)) {
        return "Password must contain at least one uppercase letter.";
    }
    if (!preg_match('/[a-z]/', $pwd)) {
        return "Password must contain at least one lowercase letter.";
    }
    if (!preg_match('/[0-9]/', $pwd) && !preg_match('/[^a-zA-Z0-9]/', $pwd)) {
        return "Password must contain at least one number or special symbol.";
    }
    return null;
}

if (!defined('SET_ADMIN_PASSWORD_LIB_ONLY')) {
$isPrintSqlMode = in_array('--print-sql', $argv, true);

echo PHP_EOL;
echo "========================================================================" . PHP_EOL;
echo " SHRIKRUSHNA SANSKRUTIK VA GRAMIN VIKAS SANSTHA, NADARPUR" . PHP_EOL;
if ($isPrintSqlMode) {
    echo " Offline Admin SQL Generator (--print-sql Mode)" . PHP_EOL;
} else {
    echo " Secure Administrator Account & Password Management Utility" . PHP_EOL;
}
echo "========================================================================" . PHP_EOL . PHP_EOL;

// -----------------------------------------------------------------------------
// MODE 1: OFFLINE SQL GENERATOR (--print-sql)
// -----------------------------------------------------------------------------
if ($isPrintSqlMode) {
    echo "This mode generates an INSERT statement for phpMyAdmin or MySQL client." . PHP_EOL;
    echo "No database connection will be made." . PHP_EOL . PHP_EOL;

    $username = promptValidatedUsername("Admin Username", "admin");
    $fullName = trim(promptInput("Full Name", "श्रीमती सविता दिलीप निकम (Smt. Savita Dilip Nikam)"));
    $email    = promptValidatedEmail("Email Address (optional)");
    $role     = trim(promptInput("Role", "Secretary / Super Admin"));

    echo PHP_EOL;
    $password = promptPasswordWithConfirmation("Enter New Password (min 12 chars, upper, lower, number/symbol)");
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    unset($password);

    $sql = buildOfflineAdminInsertSql($username, $passwordHash, $fullName, $email, $role);
    unset($passwordHash);

    echo PHP_EOL;
    echo "------------------------------------------------------------------------" . PHP_EOL;
    echo "READY-TO-RUN SQL STATEMENT FOR phpMyAdmin / MySQL:" . PHP_EOL;
    echo "------------------------------------------------------------------------" . PHP_EOL;
    echo $sql . PHP_EOL;
    echo "------------------------------------------------------------------------" . PHP_EOL;
    echo "REMINDER: Copy and run this SQL query in phpMyAdmin or your MySQL client, then clear/delete this terminal history or output immediately." . PHP_EOL;
    echo "------------------------------------------------------------------------" . PHP_EOL . PHP_EOL;
    exit(0);
}

// -----------------------------------------------------------------------------
// MODE 2: DIRECT DATABASE INTERACTIVE EXECUTION
// -----------------------------------------------------------------------------
require_once __DIR__ . '/../config/database.php';

$dbName = trim((string)getenv('DB_NAME'));
if ($dbName === '') {
    fwrite(STDERR, "Error: Environment variable DB_NAME is missing or not set in backend-php-mysql/.env." . PHP_EOL);
    fwrite(STDERR, "Please configure backend-php-mysql/.env before running this script, or use --print-sql mode." . PHP_EOL);
    exit(1);
}

$dbUser = trim((string)getenv('DB_USER'));
if ($dbUser === '') {
    fwrite(STDERR, "Error: Environment variable DB_USER is missing or not set in backend-php-mysql/.env." . PHP_EOL);
    exit(1);
}

try {
    $database = new Database();
    $db = $database->getConnection();
} catch (Throwable $e) {
    fwrite(STDERR, "Database connection failure: " . $e->getMessage() . PHP_EOL);
    exit(1);
}

$stmt = $db->query("SELECT DATABASE() AS cur_db");
$activeDb = $stmt ? (string)$stmt->fetchColumn() : '';

if (strcasecmp($activeDb, $dbName) !== 0) {
    fwrite(STDERR, "Error: Active database '{$activeDb}' does not match configured target '{$dbName}'." . PHP_EOL);
    exit(1);
}

$username = promptValidatedUsername("Admin Username to Create or Update", "chetan.nikam");

$userStmt = $db->prepare("SELECT id, username, full_name, role FROM admins WHERE username = :username LIMIT 1");
$userStmt->execute([':username' => $username]);
$admin = $userStmt->fetch(PDO::FETCH_ASSOC);

$isNew = false;
$fullName = '';
$email = null;
$role = 'Secretary / Super Admin';

if (!$admin) {
    echo "Notice: Administrator account '{$username}' was not found in '{$activeDb}'." . PHP_EOL;
    $create = promptInput("Do you want to initialize and create this administrator account now? (y/n)", "y");
    if (strtolower($create) !== 'y') {
        fwrite(STDERR, "Aborted: Account creation cancelled." . PHP_EOL);
        exit(1);
    }
    $isNew = true;
    $fullName = promptInput("Enter Full Name", "श्रीमती सविता दिलीप निकम (Smt. Savita Dilip Nikam)");
    $emailInput = promptValidatedEmail("Enter Email Address (optional)");
    $email = $emailInput !== '' ? $emailInput : null;
    $role = promptInput("Enter Role", "Secretary / Super Admin");
    echo PHP_EOL . "Ready to create Administrator: Username='{$username}', Name='{$fullName}', Role='{$role}'" . PHP_EOL . PHP_EOL;
} else {
    echo "Found Administrator: ID={$admin['id']}, Name={$admin['full_name']}, Role={$admin['role']}" . PHP_EOL . PHP_EOL;
}

$password = promptPasswordWithConfirmation("Enter Password (min 12 chars, upper, lower, number/symbol)");

$passwordHash = password_hash($password, PASSWORD_DEFAULT);
unset($password);

$db->beginTransaction();

try {
    if ($isNew) {
        $insertStmt = $db->prepare("
            INSERT INTO admins (username, password_hash, full_name, email, role, created_at, updated_at)
            VALUES (:username, :hash, :full_name, :email, :role, NOW(), NOW())
        ");
        $insertStmt->execute([
            ':username'  => $username,
            ':hash'      => $passwordHash,
            ':full_name' => $fullName,
            ':email'     => $email,
            ':role'      => $role,
        ]);
        $newId = (int)$db->lastInsertId();

        $db->commit();
        unset($passwordHash);

        echo PHP_EOL;
        echo "------------------------------------------------------------------------" . PHP_EOL;
        echo "SUCCESS: Administrator account '{$username}' (ID: {$newId}) created successfully!" . PHP_EOL;
        echo "The administrator may now log in to the admin panel with these credentials." . PHP_EOL;
        echo "------------------------------------------------------------------------" . PHP_EOL . PHP_EOL;
        exit(0);
    } else {
        $updateStmt = $db->prepare("
            UPDATE admins 
            SET password_hash = :hash, updated_at = NOW() 
            WHERE id = :id
        ");
        $updateStmt->execute([
            ':hash' => $passwordHash,
            ':id'   => $admin['id']
        ]);

        $revokeStmt = $db->prepare("
            UPDATE admin_tokens 
            SET revoked_at = NOW() 
            WHERE admin_id = :id AND revoked_at IS NULL
        ");
        $revokeStmt->execute([':id' => $admin['id']]);

        $db->commit();
        unset($passwordHash);

        echo PHP_EOL;
        echo "------------------------------------------------------------------------" . PHP_EOL;
        echo "SUCCESS: Password updated successfully for '{$username}'!" . PHP_EOL;
        echo "All previous active sessions have been revoked." . PHP_EOL;
        echo "The administrator may now log in with the new credentials." . PHP_EOL;
        echo "------------------------------------------------------------------------" . PHP_EOL . PHP_EOL;
        exit(0);
    }
} catch (Throwable $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    unset($passwordHash);
    fwrite(STDERR, "Error updating password: " . $e->getMessage() . PHP_EOL);
    exit(1);
}
}
