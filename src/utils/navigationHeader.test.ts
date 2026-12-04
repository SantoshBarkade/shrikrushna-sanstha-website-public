import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const headerSource = fs.readFileSync(path.join(root, 'src/components/Header.tsx'), 'utf8');
const logoSource = fs.readFileSync(path.join(root, 'src/components/SansthaLogo.tsx'), 'utf8');
const heroSource = fs.readFileSync(path.join(root, 'src/components/HeroSection.tsx'), 'utf8');
const i18nSource = fs.readFileSync(path.join(root, 'src/utils/i18n.ts'), 'utf8');

test('Institutional navigation preserves all public routes, semantic dropdown groups, events & admin access', () => {
  const requiredRoutes = [
    "'home'",
    "'about'",
    "'initiatives'",
    "'schemes'",
    "'work'",
    "'gallery'",
    "'videos'",
    "'reports'",
    "'news'",
    "'events'",
    "'officials'",
    "'volunteer'",
    "'contact'",
    "'admin'",
  ];

  for (const routeToken of requiredRoutes) {
    assert.ok(
      headerSource.includes(routeToken),
      `Expected Header.tsx to preserve route ${routeToken}`
    );
  }

  assert.match(headerSource, /aria-haspopup="menu"/);
  assert.match(headerSource, /role="menu"/);
  assert.match(headerSource, /data-nav-dropdown-trigger/);
});

test('Header uses neutral off-white surface, soft-blue language selection, red Contact CTA, gold indicator & zero scroll/resize instability', () => {
  assert.match(headerSource, /bg-\[#FCFCFD\]\/96/);
  assert.match(headerSource, /bg-\[#E6F1FC\]/);
  assert.match(headerSource, /text-\[#05509E\]/);
  assert.match(headerSource, /from-\[#D92F43\] to-\[#C21E32\]/);
  assert.match(headerSource, /bg-\[#C69A43\]/);
  assert.match(headerSource, /sticky top-0/);
  assert.doesNotMatch(headerSource, /ResizeObserver/);
  assert.doesNotMatch(headerSource, /window\.addEventListener\('scroll'/);
  assert.doesNotMatch(headerSource, /window\.addEventListener\('resize'/);
  assert.match(logoSource, /text-\[#123D35\]/);
  assert.match(logoSource, /bg-\[#C69A43\]/);
});

test('Admin link renders visible User icon + "Admin" with localized aria label and respects reduced motion', () => {
  assert.match(headerSource, /usePrefersReducedMotion/);
  assert.match(headerSource, /t\.nav\.admin/);
  assert.match(headerSource, /<span>Admin<\/span>/);
  assert.match(i18nSource, /admin:\s*'अ‍ॅडमिन'/);
  assert.match(i18nSource, /admin:\s*'Admin'/);
});

test('HeroSection aligns primary CTA (white/forest-green), secondary CTA, and motto quote card with institutional design', () => {
  assert.match(heroSource, /आमचे कार्य पाहा/);
  assert.match(heroSource, /संस्थेविषयी सविस्तर माहिती/);
  assert.match(heroSource, /bg-white hover:bg-\[#F8F5EC\] text-\[#123D35\]/);
  assert.match(heroSource, /text-\[#123D35\] leading-snug/);
  assert.match(heroSource, /bg-\[#C69A43\]/);
});

test('SansthaLogo and AdminHeader prevent Devanagari ascender clipping and drawer keeps focus trap', () => {
  const adminHeaderSource = fs.readFileSync(path.join(root, 'src/admin/shell/AdminHeader.tsx'), 'utf8');
  assert.match(logoSource, /leading-\[1\.42\] pt-\[2px\]/);
  assert.doesNotMatch(logoSource, /isHeaderLockup[\s\S]*sm:truncate/);
  assert.match(adminHeaderSource, /leading-\[1\.45\] pt-\[2px\]/);
  assert.doesNotMatch(adminHeaderSource, /<h1[^>]*truncate/);
  assert.match(headerSource, /useFocusTrap/);
  assert.match(headerSource, /id="mobile-drawer-menu"/);
  assert.match(headerSource, /role="dialog"/);
  assert.match(headerSource, /aria-modal="true"/);
});
