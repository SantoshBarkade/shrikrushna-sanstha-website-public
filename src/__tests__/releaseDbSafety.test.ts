import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateReleaseDatabaseSql,
  generateChecklist,
} from '../../scripts/package-release.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

test('P1-02: clean schema.sql and upgrade_*.sql pass validateReleaseDatabaseSql', () => {
  const tmpDb = fs.mkdtempSync(path.join(os.tmpdir(), 'sanstha-clean-sql-'));
  try {
    fs.copyFileSync(
      path.join(projectRoot, 'backend-php-mysql/database/schema.sql'),
      path.join(tmpDb, 'schema.sql')
    );
    fs.copyFileSync(
      path.join(projectRoot, 'backend-php-mysql/database/upgrade_20261202_homepage_seed.sql'),
      path.join(tmpDb, 'upgrade_20261202_homepage_seed.sql')
    );

    const violations = validateReleaseDatabaseSql(tmpDb);
    assert.deepEqual(violations, []);
  } finally {
    fs.rmSync(tmpDb, { recursive: true, force: true });
  }
});

test('P1-02: validateReleaseDatabaseSql rejects missing or empty database directory', () => {
  const missingViolations = validateReleaseDatabaseSql(
    path.join(os.tmpdir(), `nonexistent-db-dir-${Date.now()}`)
  );
  assert.equal(missingViolations.length, 1);

  const emptyTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sanstha-empty-sql-'));
  try {
    const emptyViolations = validateReleaseDatabaseSql(emptyTmp);
    assert.equal(emptyViolations.length, 1);
  } finally {
    fs.rmSync(emptyTmp, { recursive: true, force: true });
  }
});

test('P1-02: validateReleaseDatabaseSql rejects poisoned SQL fixtures with dev admins, tokens, login_attempts, or bcrypt hashes', () => {
  const cases = [
    {
      name: 'admins-insert.sql',
      sql: "INSERT INTO `admins` (`username`, `password_hash`, `full_name`) VALUES ('dev', 'placeholder', 'Dev');",
      expectedPattern: /admins/i,
    },
    {
      name: 'admin-tokens-insert.sql',
      sql: "INSERT INTO admin_tokens (admin_id, token_hash, expires_at) VALUES (1, 'abc', '2026-12-05 00:00:00');",
      expectedPattern: /admin_tokens/i,
    },
    {
      name: 'login-attempts-insert.sql',
      sql: "INSERT IGNORE INTO `db1`.`login_attempts` (`ip_address`, `username`) VALUES ('127.0.0.1', 'dev');",
      expectedPattern: /login_attempts/i,
    },
    {
      name: 'bcrypt-2y.sql',
      sql: "-- synthetic fixture literal: $2y$12$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01",
      expectedPattern: /bcrypt/i,
    },
    {
      name: 'bcrypt-2a.sql',
      sql: "SET @h = '$2a$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01';",
      expectedPattern: /bcrypt/i,
    },
    {
      name: 'bcrypt-2b.sql',
      sql: "SET @h = '$2b$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01';",
      expectedPattern: /bcrypt/i,
    },
  ];

  for (const tc of cases) {
    const tmpDb = fs.mkdtempSync(path.join(os.tmpdir(), 'sanstha-poison-sql-'));
    try {
      fs.writeFileSync(path.join(tmpDb, tc.name), tc.sql, 'utf8');
      const violations = validateReleaseDatabaseSql(tmpDb);
      assert.ok(
        violations.length > 0 && violations.some((v) => tc.expectedPattern.test(v)),
        `Expected violation matching ${tc.expectedPattern} for ${tc.name}, got ${JSON.stringify(violations)}`
      );
    } finally {
      fs.rmSync(tmpDb, { recursive: true, force: true });
    }
  }
});

test('P1-02: package-release buildRelease enforces validateReleaseDatabaseSql and checklist documents production rules', () => {
  const pkgSrc = fs.readFileSync(
    path.join(projectRoot, 'scripts/package-release.mjs'),
    'utf8'
  );
  assert.match(pkgSrc, /validateReleaseDatabaseSql\(dbDir\)/);

  const checklist = generateChecklist();
  assert.match(checklist, /database\/schema\.sql/);
  assert.match(checklist, /upgrade_\*\.sql/);
  assert.match(checklist, /database\/backups\/\*\.sql/);
  assert.match(checklist, /demo_seed\.sql/);
  assert.match(checklist, /set_admin_password\.php --print-sql/);
  assert.match(checklist, /12 characters/i);
  assert.match(checklist, /SELECT COUNT\(\*\) FROM admin_tokens/i);
  assert.match(checklist, /SELECT COUNT\(\*\) FROM login_attempts/i);

  const readme = fs.readFileSync(path.join(projectRoot, 'README.md'), 'utf8');
  assert.match(readme, /database\/backups\/\*\.sql/);
  assert.match(readme, /admin_tokens/);
});

test('P2-02: generateChecklist uses root /#/admin URL and avoids /sanstha/#/admin', () => {
  const checklist = generateChecklist();
  assert.ok(checklist.includes('(/#/admin)'), 'Generated production checklist must contain (/#/admin)');
  assert.equal(
    checklist.includes('/sanstha/#/admin'),
    false,
    'Generated production checklist must not contain subdirectory /sanstha/#/admin'
  );
});
