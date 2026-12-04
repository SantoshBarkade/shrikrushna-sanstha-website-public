#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const rootDir = process.cwd();
const releaseBaseDir = path.join(rootDir, 'release');

export function runSafetyCheck(siteDir, projectRootDir = rootDir) {
  const violations = [];
  if (!fs.existsSync(siteDir)) {
    violations.push(`Site directory does not exist: ${siteDir}`);
    return violations;
  }

  function scanDir(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      const relPath = path.relative(siteDir, fullPath).replace(/\\/g, '/');
      const baseName = entry.name.toLowerCase();

      if (entry.isDirectory()) {
        if (['bin', 'database', 'migrations', 'quarantine', 'node_modules', '.git', 'tests', 'test', '__tests__', 'tools', 'scripts', 'uploads_backup'].includes(baseName)) {
          violations.push(`Forbidden directory found: ${relPath}`);
        }
        scanDir(fullPath);
      } else {
        if (baseName.startsWith('.env')) violations.push(`Forbidden env file found: ${relPath}`);
        if (/\.(sql|bat|cmd|ps1|sh|md|log)$/i.test(baseName)) violations.push(`Forbidden file extension found: ${relPath}`);
        if (baseName.includes('.bak')) violations.push(`Forbidden backup file found: ${relPath}`);
        if (/(?:^|\.)(?:test|spec)\.(?:php|ts|tsx|js|jsx|mjs|cjs)$/i.test(baseName) || /Test\.php$/i.test(entry.name)) {
          violations.push(`Forbidden test file found: ${relPath}`);
        }
        if (baseName === 'set_admin_password.php') {
          violations.push(`Forbidden CLI helper file found: ${relPath}`);
        }
        if (relPath.startsWith('backend-php-mysql/api/') && baseName.endsWith('.php')) {
          if (!['auth.php', 'auth_helper.php', 'content.php', 'upload.php'].includes(baseName)) {
            violations.push(`Forbidden helper/extra PHP file in api/: ${relPath}`);
          }
        }
        if (relPath.startsWith('backend-php-mysql/uploads/')) {
          const fileName = path.basename(relPath);
          if (fileName !== '.htaccess' && fileName !== '.gitkeep') {
            violations.push(`Forbidden uploaded media/file in uploads: ${relPath}`);
          }
        }
      }
    }
  }

  scanDir(siteDir);

  const authHelperPath = path.join(siteDir, 'backend-php-mysql/api/auth_helper.php');
  if (fs.existsSync(authHelperPath)) {
    const authHelperContent = fs.readFileSync(authHelperPath, 'utf8');
    if (!authHelperContent.includes("PHP_SAPI !== 'cli'")) {
      violations.push('auth_helper.php is missing direct HTTP access CLI/SAPI guard.');
    }
  }
  const apiHtaccessPath = path.join(siteDir, 'backend-php-mysql/api/.htaccess');
  if (fs.existsSync(apiHtaccessPath)) {
    const apiHtaccessContent = fs.readFileSync(apiHtaccessPath, 'utf8');
    if (!apiHtaccessContent.includes('auth_helper.php')) {
      violations.push('backend-php-mysql/api/.htaccess must explicitly deny direct access to auth_helper.php.');
    }
  }

  const requiredHtaccess = [
    '.htaccess',
    'backend-php-mysql/.htaccess',
    'backend-php-mysql/api/.htaccess',
    'backend-php-mysql/config/.htaccess',
    'backend-php-mysql/reports/.htaccess',
    'backend-php-mysql/resources/.htaccess',
    'backend-php-mysql/src/.htaccess',
    'backend-php-mysql/uploads/.htaccess'
  ];

  for (const relHtaccess of requiredHtaccess) {
    if (!fs.existsSync(path.join(siteDir, relHtaccess))) {
      violations.push(`Missing required .htaccess: ${relHtaccess}`);
    }
  }

  const indexHtml = path.join(siteDir, 'index.html');
  const assetsDir = path.join(siteDir, 'assets');
  if (!fs.existsSync(indexHtml)) violations.push('Missing dist asset: index.html');
  if (!fs.existsSync(assetsDir) || fs.readdirSync(assetsDir).length === 0) {
    violations.push('Missing or empty dist assets directory: assets/');
  }

  return violations;
}

/**
 * Validates SQL files packaged inside release/<timestamp>/database/ to ensure
 * development admin credentials, session tokens, login attempts, and bcrypt
 * password hashes can never be shipped in release SQL scripts.
 */
export function validateReleaseDatabaseSql(dbDir) {
  const violations = [];
  if (!fs.existsSync(dbDir)) {
    violations.push(`Release database directory does not exist: ${dbDir}`);
    return violations;
  }

  const sqlFiles = [];
  function collectSqlFiles(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        collectSqlFiles(fullPath);
      } else if (entry.name.toLowerCase().endsWith('.sql')) {
        sqlFiles.push(fullPath);
      }
    }
  }
  collectSqlFiles(dbDir);

  if (sqlFiles.length === 0) {
    violations.push(`No SQL files found in release database directory: ${dbDir}`);
    return violations;
  }

  const forbiddenInsertRe = /\bINSERT\s+(?:IGNORE\s+)?INTO\s+(?:`?[a-zA-Z0-9_]+`?\.)?`?(admins|admin_tokens|login_attempts)`?\b/i;
  const bcryptHashRe = /\$2[yab]\$\d{2}\$/;

  for (const sqlPath of sqlFiles) {
    const relPath = path.relative(dbDir, sqlPath).replace(/\\/g, '/');
    const content = fs.readFileSync(sqlPath, 'utf8');

    const insertMatch = content.match(forbiddenInsertRe);
    if (insertMatch) {
      violations.push(`Forbidden INSERT INTO ${insertMatch[1].toLowerCase()} found in release SQL: ${relPath}`);
    }

    if (bcryptHashRe.test(content)) {
      violations.push(`Forbidden bcrypt password hash literal found in release SQL: ${relPath}`);
    }
  }

  return violations;
}

function copyDirectory(src, dest, isBackend = false) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    const lowerName = entry.name.toLowerCase();

    if (isBackend) {
      if (lowerName.startsWith('.env')) continue;
      if (['bin', 'database', 'migrations', 'quarantine', 'node_modules', '.git', 'tests', 'test', '__tests__', 'tools', 'scripts', 'uploads_backup'].includes(lowerName)) continue;
      if (/\.(sql|bat|cmd|ps1|sh|md|log)$/i.test(lowerName) || lowerName.includes('.bak')) continue;
      if (/(?:^|\.)(?:test|spec)\.(?:php|ts|tsx|js|jsx|mjs|cjs)$/i.test(lowerName) || /Test\.php$/i.test(entry.name)) continue;
      if (lowerName === 'set_admin_password.php') continue;

      if (lowerName === 'uploads') {
        fs.mkdirSync(destPath, { recursive: true });
        const srcHtaccess = path.join(srcPath, '.htaccess');
        if (fs.existsSync(srcHtaccess)) fs.copyFileSync(srcHtaccess, path.join(destPath, '.htaccess'));
        const subdirs = fs.readdirSync(srcPath, { withFileTypes: true })
          .filter(d => d.isDirectory())
          .map(d => d.name);
        for (const sub of subdirs) {
          const subDest = path.join(destPath, sub);
          fs.mkdirSync(subDest, { recursive: true });
          fs.writeFileSync(path.join(subDest, '.gitkeep'), '');
        }
        continue;
      }
    }

    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath, isBackend);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export function generateChecklist() {
  return `॥ श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था - थेट सर्व्हर उपयोजन मार्गदर्शक ॥
SHRIKRUSHNA SANSTHA - PRODUCTION DEPLOYMENT CHECKLIST & OPERATIONAL MANUAL

================================================================================
CRITICAL PRODUCTION SAFETY RULE
================================================================================
NEVER overwrite backend-php-mysql/.env or the contents of backend-php-mysql/uploads/
when performing updates. Upload ONLY the contents of the site/ folder.
NEVER import database/backups/*.sql, demo_seed.sql, or a dump/clone of the local
development database into production (local dumps contain development admins,
active/stale admin_tokens, and login_attempts records).
Schema changes after launch ship as database/upgrade_YYYYMMDD.sql; run the new files in phpMyAdmin before uploading the site.

================================================================================
1. FIRST-TIME SERVER INSTALLATION
================================================================================
Step 1: Create Database & User
  - In cPanel > MySQL Databases, create a new database (e.g. cpaneluser_sanstha).
  - Create a dedicated database user with a strong password.
  - Assign the user to the database with ALL PRIVILEGES.

Step 2: Import Database Schema & Initial Upgrades
  - Open phpMyAdmin, select your newly created database.
  - Import the database/schema.sql file located in this release package.
  - Then import any initial database/upgrade_*.sql files included in this release
    (for example, upgrade_20261202_homepage_seed.sql).
  - (CAUTION: NEVER import demo_seed.sql, database/backups/*.sql, or a local dev
    database export/clone on a production installation.)

Step 3: Upload Website Files
  - Upload ALL contents of the site/ folder directly to your web root (public_html/).
  - Ensure dotfiles (.htaccess) are transferred (see FTP instructions below).

Step 4: Configure Server Environment (.env)
  - Copy tools/.env.example to public_html/backend-php-mysql/.env on the server.
  - Set production credentials: DB_HOST, DB_NAME, DB_USER, DB_PASS, FRONTEND_URL.
  - Set APP_ENV=production.

Step 5: Initialize Production Administrator Account(s)
  - Create each intended production administrator account SEPARATELY on your
    local workstation using offline mode:
      php tools/set_admin_password.php --print-sql
  - Choose a unique production username ([a-zA-Z0-9._-]+, max 64 chars) and an
    independently generated strong password (minimum 12 characters, upper, lower,
    and number/symbol). NEVER reuse local/development accounts, passwords, or hashes.
  - Copy each generated INSERT SQL statement and run it in phpMyAdmin SQL tab,
    then clear terminal history/output immediately.

Step 6: Set Directory Permissions
  - Set backend-php-mysql/uploads/ and all subdirectories to chmod 755 (or 775).
  - Ensure web server (Apache/PHP-FPM) has write access for media uploads.

Step 7: Enable HTTPS & Security
  - Issue Let's Encrypt / AutoSSL certificate in cPanel.
  - Ensure HTTPS redirection is active (enforced by root .htaccess).

Step 8: Verify Database State, Run Smoke Tests & Denied-URL Checks
  - In phpMyAdmin SQL tab, verify clean production auth tables before launch:
      SELECT id, username, role FROM admins;        -- Only intended prod admins
      SELECT COUNT(*) FROM admin_tokens;            -- Must be 0 before first login
      SELECT COUNT(*) FROM login_attempts;          -- Must be 0
  - Run the 10-Point Smoke Test and Denied-URL Verification detailed below.

================================================================================
2. SAFE PRODUCTION UPDATE PROCEDURE
================================================================================
Step 1: Pre-Update Backup
  - In phpMyAdmin, export a complete SQL backup of the live database.
  - Download the live public_html/backend-php-mysql/uploads/ directory to local storage.

Step 2: Database Schema Upgrades (If Any)
  - Schema changes after launch ship as database/upgrade_YYYYMMDD.sql; run the new files in phpMyAdmin before uploading the site.

Step 3: Deploy New Release
  - Upload the contents of the site/ directory over the existing server files.
  - OVERWRITE existing application files.
  - NEVER overwrite backend-php-mysql/.env.
  - NEVER delete or overwrite existing uploaded media in backend-php-mysql/uploads/.

Step 4: Post-Deployment Smoke Test
  - Open public website and Admin CMS in your browser.
  - Run through all items in the 10-point smoke test.

Step 5: Rollback Procedure
  - If a fatal issue occurs, re-upload the previous release's site/ contents.
  - If schema migrations were applied, restore the pre-update SQL database backup.

================================================================================
3. 10-POINT POST-DEPLOYMENT SMOKE TEST
================================================================================
 [ ] 1. Home page loads cleanly with CSS styling, logo, and hero banners.
 [ ] 2. Language switcher toggles seamlessly between Marathi (मराठी) and English.
 [ ] 3. Admin portal login (/#/admin) works with admin credentials.
 [ ] 4. Add a test announcement/news item, verify display, then delete it.
 [ ] 5. Upload a photo in Gallery/Events and verify thumbnail and full display.
 [ ] 6. Upload a PDF document in Reports & Financials and verify public download.
 [ ] 7. Submit public Contact Form and confirm success notification.
 [ ] 8. Submit Volunteer Application form and confirm success notification.
 [ ] 9. Video library view renders embedded YouTube / uploaded MP4 video cleanly.
 [ ] 10. Run Denied-URL Security Verification checks.

================================================================================
4. DENIED-URL SECURITY VERIFICATION (Must return HTTP 403 Forbidden or 404)
================================================================================
Verify in browser or curl that the following direct URLs are strictly BLOCKED:
  1. https://yourdomain.com/backend-php-mysql/.env                  -> HTTP 403
  2. https://yourdomain.com/backend-php-mysql/src/Crud.php          -> HTTP 403
  3. https://yourdomain.com/backend-php-mysql/resources/pages.php   -> HTTP 403
  4. https://yourdomain.com/backend-php-mysql/database/schema.sql   -> HTTP 403
  5. https://yourdomain.com/backend-php-mysql/bin/set_admin_password.php -> HTTP 403
  6. https://yourdomain.com/backend-php-mysql/config/database.php   -> HTTP 403

================================================================================
5. FTP / SFTP CLIENT HIDDEN FILES REMINDER
================================================================================
Ensure your FTP client (FileZilla, WinSCP, Cyberduck) has "Show hidden files"
enabled (Force showing hidden files). Dotfiles like .htaccess in root,
backend-php-mysql/, api/, config/, reports/, resources/, src/, and uploads/
are required for security routing and direct PHP execution blocking.
`;
}

function generateManifest(siteDir, buildTime) {
  function collectFiles(currentDir) {
    const list = [];
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        list.push(...collectFiles(fullPath));
      } else {
        const rel = path.relative(siteDir, fullPath).replace(/\\/g, '/');
        list.push({ path: rel, size: fs.statSync(fullPath).size });
      }
    }
    return list;
  }

  const files = collectFiles(siteDir).sort((a, b) => a.path.localeCompare(b.path));
  let totalBytes = 0;
  const lines = [
    '# SHRIKRUSHNA SANSTHA - PRODUCTION RELEASE MANIFEST',
    `# Build Time: ${buildTime}`,
    '# Base Folder: site/',
    `# Total Files: ${files.length}`
  ];
  const fileLines = [];
  for (const f of files) {
    totalBytes += f.size;
    fileLines.push(`${f.path.padEnd(65)} ${f.size.toString().padStart(10)} bytes`);
  }
  lines.push(`# Total Size:  ${totalBytes} bytes (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
  lines.push('# -----------------------------------------------------------------------------');
  return lines.concat(fileLines).join('\n');
}

export function buildRelease() {
  console.log('>>> [1/5] Running production build (npm run build)...');
  execSync('node node_modules/vite/bin/vite.js build', { cwd: rootDir, stdio: 'inherit' });

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  let timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
  let releaseDir = path.join(releaseBaseDir, timestamp);

  if (fs.existsSync(releaseDir)) {
    timestamp = `${timestamp}_${pad(now.getSeconds())}`;
    releaseDir = path.join(releaseBaseDir, timestamp);
    if (fs.existsSync(releaseDir)) {
      timestamp = `${timestamp}_${Date.now() % 1000}`;
      releaseDir = path.join(releaseBaseDir, timestamp);
    }
  }

  console.log(`>>> [2/5] Creating release structure at release/${timestamp}...`);
  const siteDir = path.join(releaseDir, 'site');
  const dbDir = path.join(releaseDir, 'database');
  const toolsDir = path.join(releaseDir, 'tools');

  fs.mkdirSync(siteDir, { recursive: true });
  fs.mkdirSync(dbDir, { recursive: true });
  fs.mkdirSync(toolsDir, { recursive: true });

  copyDirectory(path.join(rootDir, 'dist'), siteDir, false);
  copyDirectory(path.join(rootDir, 'backend-php-mysql'), path.join(siteDir, 'backend-php-mysql'), true);

  fs.copyFileSync(path.join(rootDir, 'backend-php-mysql', 'database', 'schema.sql'), path.join(dbDir, 'schema.sql'));
  const dbSrcDir = path.join(rootDir, 'backend-php-mysql', 'database');
  if (fs.existsSync(dbSrcDir)) {
    for (const f of fs.readdirSync(dbSrcDir)) {
      if (/^upgrade_.*\.sql$/i.test(f)) {
        fs.copyFileSync(path.join(dbSrcDir, f), path.join(dbDir, f));
      }
    }
  }

  fs.copyFileSync(path.join(rootDir, 'backend-php-mysql', 'bin', 'set_admin_password.php'), path.join(toolsDir, 'set_admin_password.php'));
  fs.copyFileSync(path.join(rootDir, 'backend-php-mysql', '.env.example'), path.join(toolsDir, '.env.example'));

  console.log('>>> [3/5] Generating DEPLOY_CHECKLIST.txt and MANIFEST.txt...');
  fs.writeFileSync(path.join(releaseDir, 'DEPLOY_CHECKLIST.txt'), generateChecklist(), 'utf8');
  fs.writeFileSync(path.join(releaseDir, 'MANIFEST.txt'), generateManifest(siteDir, now.toISOString()), 'utf8');

  console.log('>>> [4/5] Running safety check...');
  const violations = [
    ...runSafetyCheck(siteDir, rootDir),
    ...validateReleaseDatabaseSql(dbDir),
  ];
  if (violations.length > 0) {
    console.error(`\n[SAFETY CHECK FAILED] Found ${violations.length} critical violation(s):`);
    for (const v of violations) console.error(`  - ${v}`);
    process.exit(1);
  }
  console.log('[SAFETY CHECK PASSED] Release passed all security and integrity checks.');

  console.log('>>> [5/5] Creating Windows ZIP archive (site/ only)...');
  if (process.platform === 'win32') {
    try {
      const zipPath = path.join(releaseBaseDir, `${timestamp}.zip`);
      execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${siteDir}\\*' -DestinationPath '${zipPath}' -Force"`, { stdio: 'pipe' });
      console.log(`Created ZIP archive: release/${timestamp}.zip (site/ only)`);
    } catch (zipErr) {
      console.warn(`Optional ZIP creation skipped or failed: ${zipErr.message}`);
    }
  }

  console.log(`\nSUCCESS: Release package completed at: release/${timestamp}/`);
  return { timestamp, releaseDir, siteDir };
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[2] === '--check-only') {
  const target = process.argv[3];
  if (!target) {
    console.error('Usage: package-release.mjs --check-only <site-dir>');
    process.exit(1);
  }
  const violations = runSafetyCheck(path.resolve(target), rootDir);
  if (violations.length > 0) {
    console.error(`[SAFETY CHECK FAILED] Found ${violations.length} violation(s):`);
    for (const v of violations) console.error(`  - ${v}`);
    process.exit(1);
  } else {
    console.log('[SAFETY CHECK PASSED] Directory is clean.');
    process.exit(0);
  }
} else if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  buildRelease();
}
