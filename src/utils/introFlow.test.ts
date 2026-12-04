import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  INTRO_STORAGE_KEY,
  hasCompletedIntro,
  markIntroCompleted,
  isHomepageInitialHash,
  shouldAutoShowIntro,
  resetIntroMemoryFallbackForTest,
  type StorageLike,
} from '../features/intro/introStorage.ts';
import { INTRO_SCENES, INTRO_CONTROLS } from '../features/intro/introScenes.ts';

const makeMemoryStorage = (): StorageLike => {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
};

const makeThrowingStorage = (): StorageLike => ({
  getItem: () => {
    throw new Error('SecurityError: storage blocked');
  },
  setItem: () => {
    throw new Error('QuotaExceededError: storage blocked');
  },
});

test('isHomepageInitialHash shows intro only on root /, #, #/, and #/home and bypasses direct routes including admin', () => {
  for (const homeHash of ['', '#', '#/', '#/home', '#/HOME', '  #/home  ']) {
    assert.equal(isHomepageInitialHash(homeHash), true, `Expected ${JSON.stringify(homeHash)} to treat as home`);
  }

  for (const directHash of [
    '#/gallery',
    '#/about',
    '#/initiatives',
    '#/schemes',
    '#/work',
    '#/videos',
    '#/reports',
    '#/news',
    '#/events',
    '#/officials',
    '#/volunteer',
    '#/contact',
    '#/privacy',
    '#/terms',
    '#/sitemap',
    '#/admin',
  ]) {
    assert.equal(isHomepageInitialHash(directHash), false, `Expected ${directHash} to bypass intro`);
  }
});

test('First-visit & returning persistence uses localStorage with session & memory fallbacks', () => {
  resetIntroMemoryFallbackForTest();
  const local = makeMemoryStorage();
  const session = makeMemoryStorage();

  assert.equal(hasCompletedIntro(local, session), false);
  assert.equal(shouldAutoShowIntro('#/', local, session), true);
  assert.equal(shouldAutoShowIntro('#/home', local, session), true);
  assert.equal(shouldAutoShowIntro('#/gallery', local, session), false);
  assert.equal(shouldAutoShowIntro('#/admin', local, session), false);

  markIntroCompleted(local, session);
  assert.equal(local.getItem(INTRO_STORAGE_KEY), 'true');
  assert.equal(hasCompletedIntro(local, session), true);
  assert.equal(shouldAutoShowIntro('', local, session), false);

  // Test throwing localStorage falling back cleanly to sessionStorage then in-memory
  resetIntroMemoryFallbackForTest();
  const brokenLocal = makeThrowingStorage();
  const cleanSession = makeMemoryStorage();
  assert.equal(shouldAutoShowIntro('', brokenLocal, cleanSession), true);
  markIntroCompleted(brokenLocal, cleanSession);
  assert.equal(cleanSession.getItem(INTRO_STORAGE_KEY), 'true');
  assert.equal(hasCompletedIntro(brokenLocal, cleanSession), true);

  // Both local & session throwing -> in-memory fallback guarantees completion/skip closes cleanly
  resetIntroMemoryFallbackForTest();
  assert.equal(hasCompletedIntro(brokenLocal, makeThrowingStorage()), false);
  markIntroCompleted(brokenLocal, makeThrowingStorage());
  assert.equal(hasCompletedIntro(brokenLocal, makeThrowingStorage()), true);
});

test('Four intro scenes preserve verified Nadarpur address, bilingual copy, and WebP asset paths', () => {
  assert.equal(INTRO_SCENES.length, 4);

  const expectedImages = [
    '/intro-roots.webp',
    '/intro-vision.webp',
    '/intro-impact.webp',
    '/intro-invitation.webp',
  ];
  INTRO_SCENES.forEach((scene, idx) => {
    assert.equal(scene.imageSrc, expectedImages[idx]);
    assert.ok(scene.copy.mr.heading.trim().length > 0);
    assert.ok(scene.copy.en.heading.trim().length > 0);
    assert.ok(scene.copy.mr.alt.trim().length > 0);
    assert.ok(scene.copy.en.alt.trim().length > 0);
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', expectedImages[idx].slice(1))));
  });

  // Strict check: Scene 01 address uses नादरपूर matching live site (never नादपूर)
  assert.equal(INTRO_SCENES[0].copy.mr.heading, 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था');
  assert.equal(INTRO_SCENES[0].copy.mr.description, 'नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर, महाराष्ट्र');
  assert.doesNotMatch(INTRO_SCENES[0].copy.mr.description || '', /नादपूर/);
  assert.equal(INTRO_SCENES[3].copy.mr.ctaLabel, 'संस्थेच्या संकेतस्थळावर प्रवेश करा');
  assert.equal(INTRO_SCENES[2].layoutMode, 'mobile-contained-split');
  assert.ok(INTRO_CONTROLS.mr.skipLabel && INTRO_CONTROLS.en.skipLabel);
});

test('IntroExperience source preserves scoped introLang, explicit Skip without Escape hijack, and progressive loading', () => {
  const root = process.cwd();
  const introSource = fs.readFileSync(path.join(root, 'src/features/intro/IntroExperience.tsx'), 'utf8');
  const appSource = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const footerSource = fs.readFileSync(path.join(root, 'src/components/Footer.tsx'), 'utf8');

  assert.doesNotMatch(introSource, /setLang\(/, 'Intro must not mutate main site persisted language');
  assert.doesNotMatch(introSource, /'Escape'/, 'Escape key must not accidentally skip intro');
  assert.match(introSource, /ArrowRight/);
  assert.match(introSource, /ArrowLeft/);
  assert.match(introSource, /data-intro-skip="true"/);
  assert.match(appSource, /if \(currentRoute === 'admin'\)[\s\S]*if \(showIntro\)/);
  assert.match(footerSource, /data-replay-intro-btn="true"/);
  assert.match(footerSource, /पुन्हा परिचय पहा/);
  assert.ok(fs.existsSync(path.join(root, 'public/intro-roots-mobile.webp')));
  assert.equal(INTRO_SCENES[0].mobileImageSrc, '/intro-roots-mobile.webp');
});
