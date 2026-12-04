import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

interface VercelHeaderKV {
  key: string;
  value: string;
}

interface VercelHeaderRule {
  source: string;
  headers: VercelHeaderKV[];
}

interface VercelRewriteRule {
  source: string;
  destination: string;
}

interface VercelConfig {
  framework?: string;
  buildCommand?: string;
  outputDirectory?: string;
  routes?: unknown;
  redirects?: unknown[];
  rewrites?: VercelRewriteRule[];
  headers?: VercelHeaderRule[];
}

function readVercelConfig(): VercelConfig {
  const raw = fs.readFileSync(path.join(projectRoot, 'vercel.json'), 'utf8');
  return JSON.parse(raw) as VercelConfig;
}

function parseApacheAlwaysSecurityHeaders(htaccessContent: string): Record<string, string> {
  const map: Record<string, string> = {};
  const re = /^\s*Header\s+always\s+set\s+([A-Za-z0-9-]+)\s+"([^"]+)"(?:\s+"[^"]+")?/gm;
  let match: RegExpExecArray | null;
  while ((match = re.exec(htaccessContent)) !== null) {
    map[match[1]] = match[2];
  }
  return map;
}

function parseApacheCacheControls(htaccessContent: string): string[] {
  const values: string[] = [];
  const re = /^\s*Header\s+set\s+Cache-Control\s+"([^"]+)"/gm;
  let match: RegExpExecArray | null;
  while ((match = re.exec(htaccessContent)) !== null) {
    values.push(match[1]);
  }
  return values;
}

function compileVercelSourcePattern(source: string): RegExp {
  return new RegExp(`^${source}$`);
}

test('P2-01: vercel.json is valid JSON, Vite-configured, and schema-compatible', () => {
  const cfg = readVercelConfig();
  assert.equal(cfg.framework, 'vite');
  assert.equal(cfg.buildCommand, 'npm run build');
  assert.equal(cfg.outputDirectory, 'dist');

  // Legacy `routes` cannot be combined with `headers`, `rewrites`, or `redirects`
  assert.equal(cfg.routes, undefined);
  assert.ok(Array.isArray(cfg.headers) && cfg.headers.length > 0);
  assert.ok(Array.isArray(cfg.rewrites) && cfg.rewrites.length > 0);

  for (const rule of cfg.headers) {
    assert.equal(typeof rule.source, 'string');
    assert.ok(rule.source.startsWith('/'), `Header source must start with /: ${rule.source}`);
    assert.ok(Array.isArray(rule.headers) && rule.headers.length > 0);
    for (const kv of rule.headers) {
      assert.equal(typeof kv.key, 'string');
      assert.equal(typeof kv.value, 'string');
      assert.ok(kv.key.trim().length > 0);
      assert.ok(kv.value.trim().length > 0);
    }
  }
});

test('P2-01: vercel.json global security headers match public/.htaccess policy verbatim', () => {
  const cfg = readVercelConfig();
  const htaccess = fs.readFileSync(path.join(projectRoot, 'public/.htaccess'), 'utf8');
  const apacheHeaders = parseApacheAlwaysSecurityHeaders(htaccess);

  const globalRule = cfg.headers?.find((r) => r.source === '/(.*)');
  assert.ok(globalRule, 'vercel.json must define global "/(.*)" security headers');

  const vercelGlobalMap = Object.fromEntries(globalRule.headers.map((h) => [h.key, h.value]));
  const expectedKeys = [
    'X-Content-Type-Options',
    'X-Frame-Options',
    'Referrer-Policy',
    'Permissions-Policy',
    'Content-Security-Policy',
    'Strict-Transport-Security',
  ];

  for (const key of expectedKeys) {
    assert.ok(apacheHeaders[key], `Missing ${key} in public/.htaccess`);
    assert.equal(
      vercelGlobalMap[key],
      apacheHeaders[key],
      `Header mismatch between vercel.json and public/.htaccess for ${key}`
    );
  }

  // Ensure Google Fonts links used in index.html are permitted in CSP
  const indexHtml = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
  if (indexHtml.includes('fonts.googleapis.com')) {
    assert.ok(vercelGlobalMap['Content-Security-Policy'].includes('https://fonts.googleapis.com'));
  }
  if (indexHtml.includes('fonts.gstatic.com')) {
    assert.ok(vercelGlobalMap['Content-Security-Policy'].includes('https://fonts.gstatic.com'));
  }
  assert.ok(vercelGlobalMap['Content-Security-Policy'].includes("connect-src 'self' https:;"));
  assert.ok(vercelGlobalMap['Content-Security-Policy'].includes("object-src 'none';"));
});

test('P2-01: vercel.json cache-control rules match Apache policy across representative paths', () => {
  const cfg = readVercelConfig();
  const htaccess = fs.readFileSync(path.join(projectRoot, 'public/.htaccess'), 'utf8');
  const apacheCaches = parseApacheCacheControls(htaccess);

  const cacheRules = (cfg.headers ?? [])
    .filter((r) => r.headers.some((h) => h.key.toLowerCase() === 'cache-control'))
    .map((r) => ({
      source: r.source,
      regex: compileVercelSourcePattern(r.source),
      value: r.headers.find((h) => h.key.toLowerCase() === 'cache-control')!.value,
    }));

  const resolveCacheHeader = (reqPath: string): string[] =>
    cacheRules.filter((r) => r.regex.test(reqPath)).map((r) => r.value);

  assert.deepEqual(resolveCacheHeader('/'), ['no-cache']);
  assert.deepEqual(resolveCacheHeader('/index.html'), ['no-cache']);
  assert.deepEqual(resolveCacheHeader('/assets/index-CSu2WJGg.css'), ['public, max-age=31536000, immutable']);
  assert.deepEqual(resolveCacheHeader('/assets/AdminShell-DBq__J2P.js'), ['public, max-age=31536000, immutable']);
  assert.deepEqual(resolveCacheHeader('/hero-village-bg.jpg'), ['public, max-age=604800']);
  assert.deepEqual(resolveCacheHeader('/favicon.svg'), ['public, max-age=604800']);
  assert.deepEqual(resolveCacheHeader('/logo-symbol.png'), ['public, max-age=604800']);

  for (const resolved of [
    'no-cache',
    'public, max-age=31536000, immutable',
    'public, max-age=604800',
  ]) {
    assert.ok(apacheCaches.includes(resolved), `Missing Cache-Control policy in public/.htaccess: ${resolved}`);
  }
});

test('P2-01: vercel.json blocks /.htaccess exposure via rewrite without breaking public assets', () => {
  const cfg = readVercelConfig();
  const rewrites = cfg.rewrites ?? [];

  const matchesBlockedRewrite = (reqPath: string): VercelRewriteRule | undefined =>
    rewrites.find((r) => compileVercelSourcePattern(r.source).test(reqPath));

  const rootHtaccess = matchesBlockedRewrite('/.htaccess');
  const nestedHtaccess = matchesBlockedRewrite('/subdir/.htaccess');
  assert.ok(rootHtaccess, 'Root /.htaccess must match a protective rewrite');
  assert.ok(nestedHtaccess, 'Nested /.htaccess must match a protective rewrite');

  for (const rule of [rootHtaccess, nestedHtaccess]) {
    assert.ok(rule.destination.startsWith('/'));
    const targetInPublic = path.join(projectRoot, 'public', rule.destination.slice(1));
    assert.equal(fs.existsSync(targetInPublic), false, 'Blocked rewrite destination must not map to a real public file');
  }

  for (const allowedPath of [
    '/',
    '/index.html',
    '/robots.txt',
    '/sitemap.xml',
    '/favicon.svg',
    '/hero-village-bg.jpg',
    '/assets/index-Q5bsZyjA.js',
  ]) {
    assert.equal(
      matchesBlockedRewrite(allowedPath),
      undefined,
      `Public path ${allowedPath} must not be intercepted by .htaccess rewrite`
    );
  }
});

test('P2-01: README documents Vercel split-deployment env vars and exact-origin CORS constraints', () => {
  const readme = fs.readFileSync(path.join(projectRoot, 'README.md'), 'utf8');
  assert.ok(readme.includes('VITE_API_BASE_URL'));
  assert.ok(readme.includes('VITE_MEDIA_BASE_URL'));
  assert.ok(readme.includes('FRONTEND_URL'));
  assert.match(readme, /wildcard/i);
  assert.ok(readme.includes('*.vercel.app'));
});
