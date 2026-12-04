import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

const ADMIN_TABS: Array<{ name: string; relImport: string }> = [
  { name: 'DashboardTab', relImport: './dashboard/DashboardTab' },
  { name: 'SettingsTab', relImport: './settings/SettingsTab' },
  { name: 'VideosTab', relImport: './videos/VideosTab' },
  { name: 'InboxTab', relImport: './inbox/InboxTab' },
  { name: 'VolunteersTab', relImport: './volunteers/VolunteersTab' },
  { name: 'NewsTab', relImport: './news/NewsTab' },
  { name: 'InitiativesTab', relImport: './initiatives/InitiativesTab' },
  { name: 'OfficialsTab', relImport: './officials/OfficialsTab' },
  { name: 'SchemesTab', relImport: './schemes/SchemesTab' },
  { name: 'ReportsTab', relImport: './reports/ReportsTab' },
  { name: 'EventsTab', relImport: './events/EventsTab' },
  { name: 'GalleryTab', relImport: './gallery/GalleryTab' },
  { name: 'HomePageTab', relImport: './home-page/HomePageTab' },
  { name: 'PagesSectionsTab', relImport: './pages-sections/PagesSectionsTab' },
  { name: 'MediaLibraryTab', relImport: './media/MediaLibraryTab' },
];

test('P3-01 Part B: AdminShell lazy-loads all 15 workspace tabs and resolves valid named exports', () => {
  const shellSrc = fs.readFileSync(path.join(projectRoot, 'src/admin/AdminShell.tsx'), 'utf8');

  for (const tab of ADMIN_TABS) {
    const eagerRe = new RegExp(`^import\\s+\\{[^}]*\\b${tab.name}\\b`, 'm');
    assert.doesNotMatch(shellSrc, eagerRe, `${tab.name} must not be imported eagerly in AdminShell.tsx`);

    const escapedPath = tab.relImport.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lazyRe = new RegExp(
      `const\\s+${tab.name}\\s*=\\s*lazy\\(\\(\\)\\s*=>\\s*import\\('${escapedPath}'\\)\\.then\\(\\(m\\)\\s*=>\\s*\\(\\{\\s*default:\\s*m\\.${tab.name}\\s*\\}\\)\\)\\)`
    );
    assert.match(shellSrc, lazyRe, `${tab.name} must use React.lazy named-export wrapper`);

    const targetFile = path.join(projectRoot, 'src/admin', `${tab.relImport.slice(2)}.tsx`);
    assert.ok(fs.existsSync(targetFile), `Target tab file must exist: ${targetFile}`);
    const tabSrc = fs.readFileSync(targetFile, 'utf8');
    assert.match(
      tabSrc,
      new RegExp(`export\\s+(?:const|function)\\s+${tab.name}\\b`),
      `${targetFile} must export named symbol ${tab.name}`
    );
  }
});

test('P3-01 Part B: AdminShell wraps lazy tabs in Suspense fallback and preserves dirty-guard & auth lifecycle', () => {
  const shellSrc = fs.readFileSync(path.join(projectRoot, 'src/admin/AdminShell.tsx'), 'utf8');

  // Suspense + fallback inside <main>
  assert.match(shellSrc, /const\s+AdminTabLoadingFallback\b/);
  assert.match(shellSrc, /<Suspense\s+fallback=\{<AdminTabLoadingFallback\s+lang=\{lang\}\s*\/>\}>/);
  assert.match(shellSrc, /<\/Suspense>/);

  // Dirty-state guards
  assert.match(shellSrc, /<WorkspaceDirtyProvider>/);
  assert.match(shellSrc, /isCurrentWorkspaceDirty\s*=\s*\(\)\s*:\s*boolean\s*=>\s*Boolean\(dirtyRegistry\?\.isWorkspaceDirty\(activeTab\)\)/);
  assert.match(shellSrc, /window\.addEventListener\('beforeunload',\s*handleBeforeUnload\)/);
  assert.match(shellSrc, /handleTabSwitch[\s\S]*isCurrentWorkspaceDirty\(\)[\s\S]*confirmDiscard\(lang\)/);

  // Authentication, session verification, and admin preview refresh
  assert.match(shellSrc, /useAdminSession\(\{\s*lang\s*\}\)/);
  assert.match(shellSrc, /isVerifyingSession/);
  assert.match(shellSrc, /if\s*\(!isAuthenticated\)[\s\S]*<AdminLogin\b/);
  assert.match(shellSrc, /handleGuardedLogout[\s\S]*await handleLogout\(\)/);
  assert.match(shellSrc, /refreshContent\(\{\s*adminPreview:\s*true\s*\}\)/);
  assert.match(shellSrc, /refreshContent\(\{\s*adminPreview:\s*false\s*\}\)/);
});
