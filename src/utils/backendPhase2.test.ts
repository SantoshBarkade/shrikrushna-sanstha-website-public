import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONTENT_PHP_PATH = path.resolve(__dirname, '../../backend-php-mysql/api/content.php');
const VALIDATE_PHP_PATH = path.resolve(__dirname, '../../backend-php-mysql/src/Validate.php');
const DATABASE_PHP_PATH = path.resolve(__dirname, '../../backend-php-mysql/config/database.php');
const SCHEMA_SQL_PATH = path.resolve(__dirname, '../../backend-php-mysql/database/schema.sql');
const CONTACT_PHP_PATH = path.resolve(__dirname, '../../backend-php-mysql/resources/contact.php');
const GALLERY_PHP_PATH = path.resolve(__dirname, '../../backend-php-mysql/resources/gallery.php');

// ============================================================================
// BUG-B02: Administrative Security and Router Validation in content.php
// ============================================================================
test('BUG-B02: content.php router enforces admin authentication and rejects unknown resources', () => {
  const content = fs.readFileSync(CONTENT_PHP_PATH, 'utf8');

  // Verify non-GET requests (except public submissions) call authenticateAdmin
  assert.match(
    content,
    /authenticateAdmin\(\$db\);/,
    'content.php must call authenticateAdmin for protected requests'
  );

  // Verify rejection of unknown resources with HTTP 400
  assert.match(
    content,
    /Response::error\(\s*["'](?:Invalid resource parameter|Unknown resource:)/,
    'content.php must reject unregistered resources'
  );
});

// ============================================================================
// BUG-B03: Contact Info Fallback Insert Strict Mode Compliance
// ============================================================================
test('BUG-B03: Contact info fallback row insert explicitly specifies address_mr and address_en', () => {
  const content = fs.readFileSync(CONTACT_PHP_PATH, 'utf8');

  // Ensure contact_info fallback insert includes non-null address columns
  assert.match(
    content,
    /INSERT INTO contact_info \(id,\s*address_mr,\s*address_en\)\s*VALUES\s*\(1,\s*'',\s*''\)/,
    'contact_info initial row insertion must provide empty strings for NOT NULL address fields to satisfy MySQL STRICT mode'
  );

  // Prohibit unsafe bare INSERT INTO contact_info (id) VALUES (1)
  assert.doesNotMatch(
    content,
    /INSERT INTO contact_info\s*\(id\)\s*VALUES\s*\(1\)/,
    'contact_info fallback must NOT insert bare id without required non-null columns'
  );
});

// ============================================================================
// BUG-B04: Hardened Thumbnail & Image URL Validation (Canonical Validate.php)
// ============================================================================
test('BUG-B04 (Static): canonical Validate::imageUrl/thumbnailUrl enforces protections without duplicate content.php helper', () => {
  const routerContent = fs.readFileSync(CONTENT_PHP_PATH, 'utf8');
  const validateContent = fs.readFileSync(VALIDATE_PHP_PATH, 'utf8');

  // Verify content.php loads canonical Validate.php and no longer declares duplicate validateThumbnailUrlServer
  assert.match(
    routerContent,
    /require_once\s+__DIR__\s*\.\s*['"]\/\.\.\/src\/Validate\.php['"]/,
    'content.php must require canonical src/Validate.php'
  );
  assert.doesNotMatch(
    routerContent,
    /function\s+validateThumbnailUrlServer\b/,
    'content.php must not declare duplicate validateThumbnailUrlServer()'
  );

  // Verify canonical Validate::imageUrl & Validate::thumbnailUrl definitions
  assert.match(
    validateContent,
    /public\s+static\s+function\s+imageUrl\(string\s+\$url\):\s*bool/,
    'Validate::imageUrl must exist in src/Validate.php'
  );
  assert.match(
    validateContent,
    /public\s+static\s+function\s+thumbnailUrl\(string\s+\$url\):\s*bool\s*\{\s*return\s+self::imageUrl\(\$url\);\s*\}/,
    'Validate::thumbnailUrl must delegate to Validate::imageUrl'
  );

  // Verify unsafe scheme blocking (data:, javascript:, file:, vbscript:)
  assert.match(
    validateContent,
    /stripos\(\$trimmed,\s*'data:'\)\s*===\s*0\s*\|\|\s*stripos\(\$trimmed,\s*'javascript:'\)\s*===\s*0\s*\|\|\s*stripos\(\$trimmed,\s*'file:'\)\s*===\s*0\s*\|\|\s*stripos\(\$trimmed,\s*'vbscript:'\)\s*===\s*0/,
    'Validate::imageUrl must block data:, javascript:, file:, and vbscript: protocols'
  );

  // Verify null byte rejection
  assert.match(
    validateContent,
    /strpos\(\$trimmed,\s*"\\0"\)\s*!==\s*false\s*\|\|\s*stripos\(\$trimmed,\s*'%00'\)\s*!==\s*false/,
    'Validate::imageUrl must block null byte injection'
  );

  // Verify path traversal & backslash rejection
  assert.match(
    validateContent,
    /strpos\(\$trimmed,\s*'\.\.'\)\s*!==\s*false\s*\|\|\s*stripos\(\$trimmed,\s*'%2e%2e'\)\s*!==\s*false/,
    'Validate::imageUrl must block directory traversal attempts'
  );
  assert.match(
    validateContent,
    /strpos\(\$trimmed,\s*'\\\\'\)\s*!==\s*false/,
    'Validate::imageUrl must block backslash characters'
  );

  // Verify protocol-relative URLs, hostname validation, and whitespace/quote rejection
  assert.match(
    validateContent,
    /str_starts_with\(\$trimmed,\s*'\/\/'\)/,
    'Validate::imageUrl must block protocol-relative URLs'
  );
  assert.match(
    validateContent,
    /self::isValidHostname\(\(string\)\$parsed\['host'\]\)/,
    'Validate::imageUrl must validate external hostnames via isValidHostname()'
  );

  // Verify host/user/port/query/fragment blocking on relative paths
  assert.match(
    validateContent,
    /!empty\(\$parsed\['host'\]\)\s*\|\|\s*!empty\(\$parsed\['user'\]\)\s*\|\|\s*!empty\(\$parsed\['port'\]\)\s*\|\|\s*isset\(\$parsed\['query'\]\)\s*\|\|\s*isset\(\$parsed\['fragment'\]\)/,
    'Validate::imageUrl must reject host/user/port/query/fragment on relative paths'
  );

  // Verify allowed upload folders pattern (including general) & raster-only extensions
  assert.match(
    validateContent,
    /\(announcements\|events\|gallery\|initiatives\|officials\|pages\|reports\|schemes\|government_schemes\|videos\|general\)/,
    'Validate::imageUrl must restrict relative paths to allowed upload subdirectories'
  );
  assert.match(
    validateContent,
    /\\\.\(jpg\|jpeg\|png\|webp\|gif\)\$\/i/,
    'Validate::imageUrl must only allow raster image extensions (strictly NO SVG)'
  );
});

// Behavioral simulation aligned with canonical Validate::imageUrl() / Validate::thumbnailUrl()
function isValidCanonicalHostname(host: string): boolean {
  const trimmed = host.trim().toLowerCase();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(trimmed)) {
    return trimmed.split('.').every((octet) => {
      const n = Number(octet);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
  }
  if (!trimmed.includes('.') || trimmed.startsWith('.') || trimmed.endsWith('.') || trimmed.includes('..')) {
    return false;
  }
  return /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(trimmed);
}

function simulateValidateThumbnailUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || Buffer.byteLength(trimmed, 'utf8') > 500) return false;

  // Null bytes & control chars
  if (trimmed.includes('\0') || trimmed.toLowerCase().includes('%00') || trimmed.includes('\r') || trimmed.includes('\n')) {
    return false;
  }

  // Dangerous protocols
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('data:') || lower.startsWith('javascript:') || lower.startsWith('file:') || lower.startsWith('vbscript:')) {
    return false;
  }

  // Traversal & backslashes
  if (trimmed.includes('\\') || trimmed.includes('..') || lower.includes('%2e%2e') || lower.includes('%2f') || lower.includes('%5c')) {
    return false;
  }

  // Block protocol-relative URLs
  if (trimmed.startsWith('//')) {
    return false;
  }

  try {
    // Check if it has an external scheme
    if (trimmed.includes('://')) {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') return false;
      if (!parsed.hostname || !isValidCanonicalHostname(parsed.hostname)) return false;
      if (/[\s<>"']/.test(trimmed)) return false;
      const pathname = parsed.pathname;
      if (/\.(php|phtml|phar|svg|svgz|html|htm|js|exe|sh|bat|cmd|pl|py)(?:\/|$)/i.test(pathname)) {
        return false;
      }
      const ext = path.extname(pathname.replace(/\/+$/, '')).toLowerCase().replace('.', '');
      if (ext) {
        const blocked = ['php', 'phtml', 'phar', 'svg', 'svgz', 'html', 'htm', 'js', 'exe', 'sh', 'bat', 'cmd', 'pl', 'py'];
        if (blocked.includes(ext)) return false;
      }
      return true;
    }

    // Relative path check
    if (trimmed.includes('?') || trimmed.includes('#') || trimmed.includes('@') || /:\d+/.test(trimmed)) {
      return false;
    }

    const pattern = /^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(announcements|events|gallery|initiatives|officials|pages|reports|schemes|government_schemes|videos|general)\/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp|gif)$/i;
    return pattern.test(trimmed);
  } catch {
    return false;
  }
}

test('BUG-B04 (Behavioral): validateThumbnailUrl accepts valid paths and rejects adversarial inputs', () => {
  // Valid legitimate uploads
  assert.ok(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/ann_12345.jpg'));
  assert.ok(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/videos/vid_cover.png'));
  assert.ok(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/general/med_cover.webp'));
  assert.ok(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/government_schemes/scheme_cover.webp'));
  assert.ok(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/gallery/gal_b51f281c638993b5f375.png'));
  assert.ok(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/officials/off_e696e06970a27022948a.png'));
  assert.ok(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/pages/section_cover.webp'));
  assert.ok(simulateValidateThumbnailUrl('uploads/pages/hero_banner.jpg'));
  assert.ok(simulateValidateThumbnailUrl('backend-php-mysql/uploads/events/evt_1.jpg'));
  assert.ok(simulateValidateThumbnailUrl('uploads/initiatives/ini_1.webp'));
  assert.ok(simulateValidateThumbnailUrl('https://i.ytimg.com/vi/ReuriohyHg0/hqdefault.jpg'));
  assert.ok(simulateValidateThumbnailUrl('https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'));

  // Protocol-relative, single-label host, whitespace, quote, and scheme-less port/userinfo bypasses
  assert.strictEqual(simulateValidateThumbnailUrl('//evil.example/uploads/gallery/photo.jpg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('https://wrong/photo.jpg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('https://example.com/photo%20ok.jpg?q=foo"bar'), false);
  assert.strictEqual(simulateValidateThumbnailUrl("https://example.com/photo.jpg#frag'x"), false);
  assert.strictEqual(simulateValidateThumbnailUrl('https://example.com/cover img.jpg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('user:pass@cdn.example.org/cover.jpg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('example.org:8080/uploads/general/cover.jpg'), false);

  // Path traversal attacks
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/../config/database.php'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/../../.env'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/%2e%2e/config/database.php'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads\\announcements\\ann_1.jpg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/..\\..\\config.php'), false);

  // Null byte injection
  assert.strictEqual(simulateValidateThumbnailUrl("/backend-php-mysql/uploads/announcements/ann_1.jpg\0.php"), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/ann_1.jpg%00.php'), false);

  // Dangerous protocols
  assert.strictEqual(simulateValidateThumbnailUrl('javascript:alert(1)'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='), false);
  assert.strictEqual(simulateValidateThumbnailUrl('file:///etc/passwd'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('vbscript:msgbox(1)'), false);

  // Insecure HTTP
  assert.strictEqual(simulateValidateThumbnailUrl('http://insecure.example.com/cover.jpg'), false);

  // Query string & fragment bypass on relative paths
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/shell.php?.jpg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/shell.php#fake.png'), false);

  // SVG rejection (both relative and external)
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/vector.svg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('https://example.com/vector.svg'), false);

  // Executable / non-allowed
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/shell.php'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/uploads/announcements/payload.exe'), false);
  assert.strictEqual(simulateValidateThumbnailUrl('/backend-php-mysql/other_folder/image.jpg'), false);
  assert.strictEqual(simulateValidateThumbnailUrl(''), false);
});

// ============================================================================
// BUG-B05: Gallery Batch Upload Max Count Enforcement
// ============================================================================
test('BUG-B05: Gallery photo batch mutations enforce a strict cap of 20 items per request', () => {
  const content = fs.readFileSync(GALLERY_PHP_PATH, 'utf8');

  // Verify batch limit check
  assert.match(
    content,
    /if\s*\(count\(\$photoItems\)\s*>\s*20\)\s*\{\s*(?:http_response_code\(400\);|Response::error\([^,]+,\s*400\);)/s,
    'Gallery photo mutations must reject requests with more than 20 items'
  );
});

// ============================================================================
// BUG-B06: Volunteers Table Schema Consistency
// ============================================================================
test('BUG-B06: schema.sql volunteers table includes all migration columns, indexes, and workflow statuses', () => {
  const content = fs.readFileSync(SCHEMA_SQL_PATH, 'utf8');

  // Verify age_bracket
  assert.match(content, /`age_bracket`\s*VARCHAR\(30\)\s*NULL\s*DEFAULT\s*NULL/, 'schema.sql must include age_bracket');
  // Verify gender
  assert.match(content, /`gender`\s*VARCHAR\(30\)\s*NULL\s*DEFAULT\s*NULL/, 'schema.sql must include gender');
  // Verify availability
  assert.match(content, /`availability`\s*VARCHAR\(50\)\s*NULL\s*DEFAULT\s*NULL/, 'schema.sql must include availability');
  // Verify ip_address
  assert.match(content, /`ip_address`\s*VARCHAR\(45\)\s*NULL\s*DEFAULT\s*NULL/, 'schema.sql must include ip_address');
  // Verify areas_of_interest is TEXT
  assert.match(content, /`areas_of_interest`\s*TEXT\s*NOT\s*NULL/, 'schema.sql must define areas_of_interest as TEXT');
  // Verify complete ENUM statuses
  assert.match(
    content,
    /`status`\s*ENUM\('new',\s*'reviewing',\s*'approved',\s*'contacted',\s*'declined',\s*'rejected',\s*'archived'\)\s*NOT\s*NULL\s*DEFAULT\s*'new'/,
    'schema.sql volunteers status ENUM must include reviewing and declined'
  );
  // Verify composite index
  assert.match(
    content,
    /INDEX\s*`idx_volunteers_ip_created`\s*\(`ip_address`,\s*`created_at`\)/,
    'schema.sql must include idx_volunteers_ip_created index'
  );
});

test('BUG-B06: schema.sql contains the volunteers table', () => {
  const content = fs.readFileSync(SCHEMA_SQL_PATH, 'utf8');
  assert.match(
    content,
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`volunteers`/i,
    'schema.sql must declare the volunteers table'
  );
});

// ============================================================================
// CORS: Comma-Separated FRONTEND_URL Support
// ============================================================================
test('CORS: database.php parses comma-separated FRONTEND_URL origins', () => {
  const content = fs.readFileSync(DATABASE_PHP_PATH, 'utf8');

  assert.match(
    content,
    /explode\(',',\s*\$envOrigin\)/,
    'database.php must support multiple comma-separated origins from FRONTEND_URL'
  );
});
