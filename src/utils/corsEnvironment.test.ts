import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');
const DATABASE_PHP_PATH = path.join(projectRoot, 'backend-php-mysql/config/database.php');

test('CORS: database.php statically enforces environment-aware origin gating', () => {
  const content = fs.readFileSync(DATABASE_PHP_PATH, 'utf8');

  // Verify APP_ENV is inspected
  assert.match(
    content,
    /getenv\(['"]APP_ENV['"]\)/,
    'database.php must inspect APP_ENV'
  );

  // Verify production check gates localhost
  assert.match(
    content,
    /!\$isProduction/,
    'database.php must gate development origins behind non-production condition'
  );

  // Verify comma-separated FRONTEND_URL parsing is preserved
  assert.match(
    content,
    /explode\(',',\s*\$envOrigin\)/,
    'database.php must support multiple comma-separated origins from FRONTEND_URL'
  );

  // Verify origin validation regex (scheme + host + optional port, no path or wildcards)
  assert.match(
    content,
    /preg_match\(.+https\?:/,
    'database.php must validate origin scheme and structure'
  );
});

test('CORS (Behavioral): Development mode allows localhost origins', () => {
  const phpScript = `
    putenv('APP_ENV=development');
    putenv('FRONTEND_URL=https://test.example.org');
    $_SERVER['HTTP_ORIGIN'] = 'http://localhost:5173';
    require '${DATABASE_PHP_PATH.replace(/\\/g, '/')}';
    echo in_array('http://localhost:5173', $allowedOrigins, true) ? 'ALLOWED' : 'DENIED';
  `;

  const output = execFileSync('C:\\tools\\php8.4\\php.exe', ['-r', phpScript], {
    encoding: 'utf8',
  }).trim();

  assert.equal(output, 'ALLOWED', 'Localhost must be allowed in development mode');
});

test('CORS (Behavioral): Production mode strictly excludes localhost origins', () => {
  const phpScript = `
    putenv('APP_ENV=production');
    putenv('FRONTEND_URL=https://shrikrushna-sanstha.org');
    $_SERVER['HTTP_ORIGIN'] = 'http://localhost:5173';
    require '${DATABASE_PHP_PATH.replace(/\\/g, '/')}';
    echo in_array('http://localhost:5173', $allowedOrigins, true) ? 'ALLOWED' : 'DENIED';
  `;

  const output = execFileSync('C:\\tools\\php8.4\\php.exe', ['-r', phpScript], {
    encoding: 'utf8',
  }).trim();

  assert.equal(output, 'DENIED', 'Localhost must be denied in production mode');
});

test('CORS (Behavioral): Production mode allows explicitly configured HTTPS domain', () => {
  const phpScript = `
    putenv('APP_ENV=production');
    putenv('FRONTEND_URL=https://shrikrushna-sanstha.org, https://admin.shrikrushna-sanstha.org/');
    require '${DATABASE_PHP_PATH.replace(/\\/g, '/')}';
    $o1 = in_array('https://shrikrushna-sanstha.org', $allowedOrigins, true);
    $o2 = in_array('https://admin.shrikrushna-sanstha.org', $allowedOrigins, true);
    echo ($o1 && $o2) ? 'ALLOWED' : 'DENIED';
  `;

  const output = execFileSync('C:\\tools\\php8.4\\php.exe', ['-r', phpScript], {
    encoding: 'utf8',
  }).trim();

  assert.equal(output, 'ALLOWED', 'Configured HTTPS production domains must be allowed');
});

test('CORS (Behavioral): Rejects malformed, wildcard, and path-bearing origins', () => {
  const phpScript = `
    putenv('APP_ENV=production');
    putenv('FRONTEND_URL=*, https://evil.com/path, javascript:alert(1), https://valid-site.org');
    require '${DATABASE_PHP_PATH.replace(/\\/g, '/')}';
    $wildcard = in_array('*', $allowedOrigins, true);
    $path = in_array('https://evil.com/path', $allowedOrigins, true);
    $js = in_array('javascript:alert(1)', $allowedOrigins, true);
    $valid = in_array('https://valid-site.org', $allowedOrigins, true);
    echo (!$wildcard && !$path && !$js && $valid) ? 'CORRECT_FILTERING' : 'FAILED_FILTERING';
  `;

  const output = execFileSync('C:\\tools\\php8.4\\php.exe', ['-r', phpScript], {
    encoding: 'utf8',
  }).trim();

  assert.equal(output, 'CORRECT_FILTERING', 'Malformed origins and wildcards must be strictly filtered out');
});
