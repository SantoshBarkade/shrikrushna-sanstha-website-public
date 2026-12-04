import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ApiClient } from '../api/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

const AUTH_PHP_PATH = path.resolve(__dirname, '../../backend-php-mysql/api/auth.php');
const UPLOAD_PHP_PATH = path.resolve(__dirname, '../../backend-php-mysql/api/upload.php');
const API_CLIENT_PATH = path.resolve(__dirname, '../api/index.ts');
const ADMIN_PORTAL_PATH = path.resolve(__dirname, '../admin/shell/AdminLogin.tsx');

// ============================================================================
// SEC-01: Password Handling Review & Regression Tests
// ============================================================================

test('SEC-01 (Static): auth.php trims username but NEVER trims password', () => {
  const content = fs.readFileSync(AUTH_PHP_PATH, 'utf8');

  // Verify username IS trimmed
  assert.match(
    content,
    /\$username\s*=\s*trim\(\(string\)\(\$input\['username'\]\s*\?\?\s*''\)\);/,
    'auth.php must trim username'
  );

  // Verify password is NOT trimmed, checks is_string, and preserves exact value
  assert.match(
    content,
    /\$password\s*=\s*isset\(\$input\['password'\]\)\s*&&\s*is_string\(\$input\['password'\]\)\s*\?\s*\$input\['password'\]\s*:\s*'';/,
    'auth.php must preserve password as-is without trim or normalization'
  );

  // Prohibit any trim() call on the password variable or input
  assert.doesNotMatch(
    content,
    /trim\(\$input\['password'\]/,
    'auth.php must NEVER call trim() on $input["password"]'
  );
  assert.doesNotMatch(
    content,
    /trim\(\$password\)/,
    'auth.php must NEVER call trim() on $password'
  );

  // Verify non-empty validation condition: strictly checks !== ''
  assert.match(
    content,
    /if\s*\(\$username\s*===\s*''\s*\|\|\s*\$password\s*===\s*''\)/,
    'auth.php must validate both username and password are non-empty strings'
  );

  // Ensure empty() is NOT used on password (empty("0") is true in PHP, which would mistakenly reject literal "0")
  assert.doesNotMatch(
    content,
    /empty\(\$password\)/,
    'auth.php must NOT use empty($password) because PHP empty("0") is truthy'
  );
});

test('SEC-01 (Unit): auth.php input validation behavior for missing, null, non-string, empty, literal "0" and whitespace', () => {
  // Pure functional simulation of auth.php line 105-110 logic
  function validateAuthInput(input: any): { allowed: boolean; httpStatus: number; passwordValue: string } {
    const username = (input?.username !== undefined && input?.username !== null) ? String(input.username).trim() : '';
    const password = (input && input.password !== undefined && input.password !== null && typeof input.password === 'string')
      ? input.password
      : '';

    if (username === '' || password === '') {
      return { allowed: false, httpStatus: 400, passwordValue: password };
    }
    return { allowed: true, httpStatus: 200, passwordValue: password };
  }

  // 1. Missing password
  const resMissing = validateAuthInput({ username: 'admin' });
  assert.equal(resMissing.allowed, false);
  assert.equal(resMissing.httpStatus, 400);

  // 2. Null password
  const resNull = validateAuthInput({ username: 'admin', password: null });
  assert.equal(resNull.allowed, false);
  assert.equal(resNull.httpStatus, 400);

  // 3. Non-string password (integer, boolean, array)
  const resInt = validateAuthInput({ username: 'admin', password: 12345 });
  assert.equal(resInt.allowed, false);
  assert.equal(resInt.httpStatus, 400);

  const resBool = validateAuthInput({ username: 'admin', password: true });
  assert.equal(resBool.allowed, false);
  assert.equal(resBool.httpStatus, 400);

  const resArray = validateAuthInput({ username: 'admin', password: ['secret'] });
  assert.equal(resArray.allowed, false);
  assert.equal(resArray.httpStatus, 400);

  // 4. Empty string password
  const resEmpty = validateAuthInput({ username: 'admin', password: '' });
  assert.equal(resEmpty.allowed, false);
  assert.equal(resEmpty.httpStatus, 400);

  // 5. Literal password "0" (MUST NOT BE REJECTED)
  const resZero = validateAuthInput({ username: 'admin', password: '0' });
  assert.equal(resZero.allowed, true, 'Literal password "0" must be accepted');
  assert.equal(resZero.httpStatus, 200);
  assert.equal(resZero.passwordValue, '0', 'Password value must remain "0"');

  // 6. Whitespace-only password (e.g. "   ")
  const resSpacesOnly = validateAuthInput({ username: 'admin', password: '   ' });
  assert.equal(resSpacesOnly.allowed, true, 'Whitespace-only password has length > 0 and is not altered');
  assert.equal(resSpacesOnly.passwordValue, '   ', 'Whitespace preserved exactly for password_verify');

  // 7. Password with surrounding whitespace
  const rawPw = '  Secret P@ss123!  ';
  const resSurrounded = validateAuthInput({ username: '  admin  ', password: rawPw });
  assert.equal(resSurrounded.allowed, true);
  assert.equal(resSurrounded.passwordValue, rawPw, 'Surrounding whitespace preserved exactly');
});

test('SEC-01 (Frontend): ApiClient.login preserves password whitespace while trimming username', async () => {
  const originalFetch = globalThis.fetch;
  let sentPayload: any = null;

  try {
    globalThis.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
      sentPayload = JSON.parse(init?.body as string);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'success',
          success: true,
          data: {
            token: '1111222233334444555566667777888811112222333344445555666677778888',
            admin: { id: 1, username: 'admin', full_name: 'Admin User', role: 'Superadmin' },
          },
        }),
      } as any;
    };

    const untrimmedPassword = '  Pass Word 123! #$  ';
    const spacedUsername = '   admin   ';

    await ApiClient.login(spacedUsername, untrimmedPassword);

    assert.ok(sentPayload, 'Payload must be captured');
    assert.equal(sentPayload.username, 'admin', 'Username must be trimmed');
    assert.equal(sentPayload.password, untrimmedPassword, 'Password whitespace MUST be preserved exactly');
  } finally {
    globalThis.fetch = originalFetch;
    ApiClient.clearSession();
  }
});

test('SEC-01 (Frontend): AdminPortal.tsx does not trim password in state or login call', () => {
  const portalContent = fs.readFileSync(ADMIN_PORTAL_PATH, 'utf8');

  // Verify password state is set with exact e.target.value
  assert.match(
    portalContent,
    /onChange=\{?\(e\)\s*=>\s*setPassword\(e\.target\.value\)\}?/,
    'AdminPortal password input must not trim target value'
  );

  // Verify login call trims username but passes password unchanged
  assert.match(
    portalContent,
    /ApiClient\.login\(username\.trim\(\),\s*password\)/,
    'AdminPortal must call ApiClient.login with username.trim() and untrimmed password'
  );
  assert.doesNotMatch(
    portalContent,
    /ApiClient\.login\([^,]+,\s*password\.trim\(\)\)/,
    'AdminPortal must NEVER call ApiClient.login with password.trim()'
  );
});

// ============================================================================
// SEC-02: Rate-Limit Cleanup Review & Regression Tests
// ============================================================================

test('SEC-02 (Static): auth.php clears login attempts using AND condition', () => {
  const content = fs.readFileSync(AUTH_PHP_PATH, 'utf8');

  // Must use AND: WHERE ip_address = :ip AND username = :username
  assert.match(
    content,
    /DELETE\s+FROM\s+login_attempts\s+WHERE\s+ip_address\s*=\s*:ip\s+AND\s+username\s*=\s*:username/i,
    'auth.php must clear login attempts using AND condition'
  );

  // Prohibit flawed OR clause
  assert.doesNotMatch(
    content,
    /WHERE\s+ip_address\s*=\s*:ip\s+OR\s+username\s*=\s*:username/i,
    'auth.php must NEVER use OR condition for clearing login attempts'
  );
});

test('SEC-02 (Simulation): Multiple usernames sharing one IP address (NAT/office network)', () => {
  interface LoginAttempt {
    id: number;
    ip_address: string;
    username: string;
    attempted_at: Date;
  }

  const initialAttempts: LoginAttempt[] = [
    { id: 1, ip_address: '192.168.1.100', username: 'attacker_target_user', attempted_at: new Date() },
    { id: 2, ip_address: '192.168.1.100', username: 'attacker_target_user', attempted_at: new Date() },
    { id: 3, ip_address: '192.168.1.100', username: 'attacker_target_user', attempted_at: new Date() },
    { id: 4, ip_address: '192.168.1.100', username: 'legit_admin', attempted_at: new Date() },
    { id: 5, ip_address: '10.0.0.5', username: 'other_user', attempted_at: new Date() },
  ];

  const clientIp = '192.168.1.100';
  const successfulUser = 'legit_admin';

  // Flawed cleanup (OR condition):
  const flawedCleanup = initialAttempts.filter(
    (row) => !(row.ip_address === clientIp || row.username === successfulUser)
  );
  assert.equal(
    flawedCleanup.filter((r) => r.username === 'attacker_target_user').length,
    0,
    'Demonstrates bug: Flawed OR wiped attacker attempts for unrelated user'
  );

  // Correct cleanup (AND condition):
  const correctCleanup = initialAttempts.filter(
    (row) => !(row.ip_address === clientIp && row.username === successfulUser)
  );

  // legit_admin on 192.168.1.100 is cleared
  assert.equal(
    correctCleanup.filter((r) => r.username === 'legit_admin' && r.ip_address === clientIp).length,
    0,
    'Successful user attempts for this IP are cleared'
  );

  // attacker_target_user attempts on 192.168.1.100 are strictly PRESERVED
  const retainedAttackerAttempts = correctCleanup.filter(
    (r) => r.username === 'attacker_target_user' && r.ip_address === clientIp
  );
  assert.equal(retainedAttackerAttempts.length, 3, 'Attacker attempts for other accounts on same IP must remain');

  // other_user on another IP is untouched
  assert.equal(correctCleanup.filter((r) => r.id === 5).length, 1);
});

test('SEC-02 (Simulation): One username attacked across multiple IP addresses (distributed brute-force)', () => {
  interface LoginAttempt {
    id: number;
    ip_address: string;
    username: string;
    attempted_at: Date;
  }

  const initialAttempts: LoginAttempt[] = [
    { id: 1, ip_address: '203.0.113.10', username: 'admin', attempted_at: new Date() },
    { id: 2, ip_address: '203.0.113.11', username: 'admin', attempted_at: new Date() },
    { id: 3, ip_address: '203.0.113.12', username: 'admin', attempted_at: new Date() },
    { id: 4, ip_address: '198.51.100.50', username: 'admin', attempted_at: new Date() }, // legit admin IP
  ];

  const clientIp = '198.51.100.50';
  const successfulUser = 'admin';

  // Correct cleanup (AND condition):
  const correctCleanup = initialAttempts.filter(
    (row) => !(row.ip_address === clientIp && row.username === successfulUser)
  );

  // Only legit admin attempt on 198.51.100.50 is cleared
  assert.equal(
    correctCleanup.filter((r) => r.ip_address === '198.51.100.50' && r.username === 'admin').length,
    0
  );

  // Distributed attack attempts from external bot IPs remain recorded!
  const distributedBotAttempts = correctCleanup.filter((r) => r.username === 'admin');
  assert.equal(distributedBotAttempts.length, 3, 'External bot attempts targeting this account must be preserved');
});

test('SEC-02 (Static): Rate limit dual-threshold calculation preserved', () => {
  const content = fs.readFileSync(AUTH_PHP_PATH, 'utf8');

  // Verify IP threshold: max 5 attempts per 15 minutes
  assert.match(content, /\$maxIpAttempts\s*=\s*5;/);
  assert.match(content, /WHERE\s+ip_address\s*=\s*:ip\s+AND\s+attempted_at\s*>=\s*DATE_SUB\(NOW\(\),\s*INTERVAL\s+15\s+MINUTE\)/i);

  // Verify username threshold: max 15 attempts per 15 minutes across all IPs
  assert.match(content, /\$maxUserAttempts\s*=\s*15;/);
  assert.match(content, /WHERE\s+username\s*=\s*:username\s+AND\s+attempted_at\s*>=\s*DATE_SUB\(NOW\(\),\s*INTERVAL\s+15\s+MINUTE\)/i);
});

// ============================================================================
// SEC-03: Multi-file Upload Count Limit & Field Parsing Review Tests
// ============================================================================

test('SEC-03 (Static): upload.php defines MAX_UPLOAD_FILES_PER_REQUEST = 20 and rejects overages', () => {
  const content = fs.readFileSync(UPLOAD_PHP_PATH, 'utf8');

  // Constant definition
  assert.match(
    content,
    /const\s+MAX_UPLOAD_FILES_PER_REQUEST\s*=\s*20;/,
    'upload.php must define MAX_UPLOAD_FILES_PER_REQUEST = 20'
  );

  // Combined candidate count check
  assert.match(
    content,
    /\$totalCandidateCount\s*>\s*MAX_UPLOAD_FILES_PER_REQUEST/,
    'upload.php must check totalCandidateCount against MAX_UPLOAD_FILES_PER_REQUEST'
  );

  // Rejection HTTP status code 400
  assert.match(
    content,
    /sendJsonResponse\(400,\s*\[[\s\S]*?'status'\s*=>\s*'error'[\s\S]*?MAX_UPLOAD_FILES_PER_REQUEST/i,
    'upload.php must return HTTP 400 when file count exceeds limit'
  );

  // Pre-processing check before move_uploaded_file
  const maxCheckIndex = content.indexOf('MAX_UPLOAD_FILES_PER_REQUEST');
  const moveUploadedFileIndex = content.indexOf('move_uploaded_file');
  assert.ok(maxCheckIndex > -1, 'MAX_UPLOAD_FILES_PER_REQUEST must exist');
  assert.ok(moveUploadedFileIndex > -1, 'move_uploaded_file must exist');
  assert.ok(maxCheckIndex < moveUploadedFileIndex, 'Limit check must precede file moving operations');
});

test('SEC-03 (Static): upload.php parses all $_FILES fields without skipping secondary fields', () => {
  const content = fs.readFileSync(UPLOAD_PHP_PATH, 'utf8');

  // Verify foreach over $_FILES is used rather than elseif that would drop secondary fields
  assert.match(
    content,
    /foreach\s*\(\$_FILES\s+as\s+\$fieldName\s*=>\s*\$fieldData\)/,
    'upload.php must iterate all $_FILES fields'
  );
  assert.doesNotMatch(
    content,
    /\}\s*elseif\s*\(\s*isset\(\$_FILES\['files'\]\)/,
    'upload.php must not use elseif that would silently ignore the files field when images is present'
  );
});

test('SEC-03 (Simulation): Multi-upload file count limit enforcement logic across fields', () => {
  const MAX_LIMIT = 20;

  function evaluateUploadCount(imagesCount: number, filesCount: number, singleCount: number): { allowed: boolean; httpStatus: number; total: number } {
    const total = imagesCount + filesCount + singleCount;
    if (total > MAX_LIMIT) {
      return { allowed: false, httpStatus: 400, total };
    }
    if (total === 0) {
      return { allowed: false, httpStatus: 400, total };
    }
    return { allowed: true, httpStatus: 200, total };
  }

  // 1. Exactly 1 file (single field)
  assert.deepEqual(evaluateUploadCount(0, 0, 1), { allowed: true, httpStatus: 200, total: 1 });

  // 2. Exactly 20 files in single multi-field
  assert.deepEqual(evaluateUploadCount(20, 0, 0), { allowed: true, httpStatus: 200, total: 20 });

  // 3. 21 files (exceeds limit by 1)
  assert.deepEqual(evaluateUploadCount(21, 0, 0), { allowed: false, httpStatus: 400, total: 21 });

  // 4. Both images (10) and files (10) in same request (total 20 <= 20) -> Allowed
  assert.deepEqual(evaluateUploadCount(10, 10, 0), { allowed: true, httpStatus: 200, total: 20 });

  // 5. Both images (12) and files (10) in same request (total 22 > 20) -> Rejected with 400
  assert.deepEqual(evaluateUploadCount(12, 10, 0), { allowed: false, httpStatus: 400, total: 22 });

  // 6. Oversized flood request (100 files) -> Rejected with 400
  assert.deepEqual(evaluateUploadCount(100, 0, 0), { allowed: false, httpStatus: 400, total: 100 });

  // 7. 0 files -> Rejected with 400
  assert.deepEqual(evaluateUploadCount(0, 0, 0), { allowed: false, httpStatus: 400, total: 0 });
});

test('SEC-03 (Static): Single-file upload fallback is preserved in upload.php', () => {
  const content = fs.readFileSync(UPLOAD_PHP_PATH, 'utf8');

  // Single file fallback branch handles single upload fields in $_FILES
  assert.match(
    content,
    /\$singleFields\[\$fieldName\]\s*=\s*\$fieldData;/,
    'upload.php must identify single file upload fields'
  );
});

// ============================================================================
// PHASE B: Trusted Proxy IP Resolution, Crud::create() Guard & Upload Error Safety
// ============================================================================

test('Phase B (Static): inquiries.php and volunteers.php reuse shared getClientIpAddress() helper', () => {
  const inquiriesContent = fs.readFileSync(
    path.join(projectRoot, 'backend-php-mysql/resources/inquiries.php'),
    'utf8'
  );
  const volunteersContent = fs.readFileSync(
    path.join(projectRoot, 'backend-php-mysql/resources/volunteers.php'),
    'utf8'
  );
  const authContent = fs.readFileSync(AUTH_PHP_PATH, 'utf8');

  assert.match(authContent, /\$clientIp\s*=\s*getClientIpAddress\(\);/);
  assert.match(inquiriesContent, /\$clientIp\s*=\s*getClientIpAddress\(\);/);
  assert.match(volunteersContent, /\$clientIp\s*=\s*getClientIpAddress\(\);/);
});

test('Phase B (Behavioral): getClientIpAddress() ignores spoofed headers unless proxy is trusted', () => {
  const helperPath = path.join(projectRoot, 'backend-php-mysql/api/auth_helper.php').replace(/\\/g, '/');
  const phpScript = `
    putenv('TRUSTED_PROXIES=');
    $_SERVER['REMOTE_ADDR'] = '198.51.100.20';
    $_SERVER['HTTP_X_FORWARDED_FOR'] = '203.0.113.99';
    require '${helperPath}';
    $r1 = getClientIpAddress();

    putenv('TRUSTED_PROXIES=10.0.0.1, 10.0.0.2');
    $r2 = getClientIpAddress(); // REMOTE_ADDR still not a trusted proxy

    $_SERVER['REMOTE_ADDR'] = '10.0.0.2';
    $_SERVER['HTTP_X_FORWARDED_FOR'] = '203.0.113.55, 10.0.0.2';
    $r3 = getClientIpAddress(); // Valid client IP honored behind trusted proxy

    $_SERVER['HTTP_X_FORWARDED_FOR'] = 'not-an-ip, 203.0.113.77';
    $r4 = getClientIpAddress(); // Skips invalid header value to valid IP

    echo json_encode([$r1, $r2, $r3, $r4]);
  `;

  const output = execFileSync('C:\\tools\\php8.4\\php.exe', ['-r', phpScript], {
    encoding: 'utf8',
  }).trim();

  assert.deepEqual(JSON.parse(output), [
    '198.51.100.20',
    '198.51.100.20',
    '203.0.113.55',
    '203.0.113.77',
  ]);
});

test('Phase B (Static): Crud::create() enforces column-name regex guard and upload.php does not leak fatal detail', () => {
  const crudContent = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/src/Crud.php'), 'utf8');
  assert.match(crudContent, /self::validateColumnNames\(\$cols,\s*\$table,\s*'create'/);
  assert.match(crudContent, /self::validateColumnNames\(array_keys\(\$record\),\s*\$table,\s*'update'/);

  const uploadContent = fs.readFileSync(UPLOAD_PHP_PATH, 'utf8');
  assert.doesNotMatch(uploadContent, /'detail'\s*=>\s*\$err\['message'\]/);
});

// ============================================================================
// PHASE 2 REMEDIATION: auth.php length/fail-closed, Validate //host, Crud TX, PublicContent & Apache pass-through
// ============================================================================

test('Phase 2 (Static): auth.php rejects >64-char usernames, fails closed on rate-limit PDOException, and emits Cache-Control: no-store', () => {
  const authContent = fs.readFileSync(AUTH_PHP_PATH, 'utf8');
  assert.match(authContent, /mb_strlen\(\$username,\s*'UTF-8'\)\s*>\s*64/);
  assert.match(authContent, /http_response_code\(503\)/);
  assert.match(authContent, /Cache-Control:\s*no-store/);
  assert.match(authContent, /mb_substr\(\$username,\s*0,\s*64,\s*'UTF-8'\)/);
});

test('Phase 2 (Static): PublicContent, page_sections, and gallery enforce published parent filtering on public reads', () => {
  const pubContent = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/src/PublicContent.php'), 'utf8');
  const pageSecContent = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/resources/page_sections.php'), 'utf8');
  const galleryContent = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/resources/gallery.php'), 'utf8');

  assert.match(pubContent, /ga\.published\s*=\s*1/);
  assert.match(pubContent, /sp\.is_published\s*=\s*1/);
  assert.match(pageSecContent, /sp\.is_published\s*=\s*1/);
  assert.match(galleryContent, /public_where.*ga\.published\s*=\s*1/);
});

test('Phase 2 (Static): Crud wraps write lifecycle in transactions and Validate rejects protocol-relative URLs', () => {
  const crudContent = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/src/Crud.php'), 'utf8');
  const validateContent = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/src/Validate.php'), 'utf8');
  const apiHtaccess = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/api/.htaccess'), 'utf8');
  const dbContent = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/config/database.php'), 'utf8');

  assert.match(crudContent, /beginTransaction\(\)/);
  assert.match(crudContent, /rollBack\(\)/);
  assert.match(crudContent, /commit\(\)/);
  assert.match(validateContent, /str_starts_with\(\$trimmed,\s*'\/\/'\)/);
  assert.match(apiHtaccess, /HTTP_AUTHORIZATION/);
  assert.match(dbContent, /Vary:\s*Origin/);
});

