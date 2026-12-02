import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { parseSafeNumericSetting } from './safeNumericParser.ts';
import { ApiClient } from '../api/index.ts';
import type { PageSectionItem, VideoItem } from '../types/index.ts';

// Mock storage for tests
class MockStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear() {
    this.store.clear();
  }
  getItem(key: string) {
    return this.store.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.store.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
  setItem(key: string, value: string) {
    this.store.set(key, String(value));
  }
}

const mockToken = 'c'.repeat(64);

beforeEach(() => {
  (globalThis as any).sessionStorage = new MockStorage();
  (globalThis as any).localStorage = new MockStorage();
});

test('Home CMS: Hero section resolution uses page_sections when published', () => {
  const mockHeroSection: PageSectionItem = {
    id: 99,
    pageSlug: 'home',
    sectionKey: 'hero',
    titleMr: 'संस्कृती व समाजविकास',
    titleEn: 'Culture & Community Growth',
    subtitleMr: 'ग्रामीण सक्षमीकरण',
    subtitleEn: 'Grassroots Rural Empowerment',
    contentMr: 'स्थानिक लोकसहभागातून समृद्ध ग्राम.',
    contentEn: 'Prosperous villages through local community engagement.',
    imageUrl: '/uploads/pages/custom-hero.webp',
    imageAltMr: 'श्रीकृष्ण संस्था मुख्य देखावा',
    imageAltEn: 'Shrikrushna Sanstha main hero banner',
    displayOrder: 0,
    isPublished: true,
  };

  const pageSections = [mockHeroSection];

  // Helper function replicating HeroSection resolution
  function resolveHeroContent(sections: PageSectionItem[], lang: 'mr' | 'en') {
    const sec = sections.find(
      (s) => s.pageSlug === 'home' && s.sectionKey === 'hero' && s.isPublished
    );
    const titleLine1 =
      (lang === 'mr' ? sec?.titleMr?.trim() : sec?.titleEn?.trim()) ||
      (lang === 'mr' ? 'संस्कृती, शिक्षण, आरोग्य' : 'Culture, Education, Healthcare');
    const titleLine2 =
      (lang === 'mr' ? sec?.subtitleMr?.trim() : sec?.subtitleEn?.trim()) ||
      (lang === 'mr' ? 'आणि शाश्वत ग्रामीण विकास' : '& Sustainable Rural Progress');
    const tagline =
      (lang === 'mr' ? sec?.contentMr?.trim() : sec?.contentEn?.trim()) ||
      (lang === 'mr'
        ? 'ग्रामीण भागातील शिक्षण, सांस्कृतिक संवर्धन, आरोग्य, पर्यावरण आणि सामाजिक विकासासाठी समर्पित संस्था.'
        : 'An institution wholeheartedly committed to quality schooling, cultural heritage preservation, public health, environment, and rural community upliftment.');

    return { titleLine1, titleLine2, tagline };
  }

  // Marathi resolution
  const mrResolved = resolveHeroContent(pageSections, 'mr');
  assert.equal(mrResolved.titleLine1, 'संस्कृती व समाजविकास');
  assert.equal(mrResolved.titleLine2, 'ग्रामीण सक्षमीकरण');
  assert.equal(mrResolved.tagline, 'स्थानिक लोकसहभागातून समृद्ध ग्राम.');

  // English resolution
  const enResolved = resolveHeroContent(pageSections, 'en');
  assert.equal(enResolved.titleLine1, 'Culture & Community Growth');
  assert.equal(enResolved.titleLine2, 'Grassroots Rural Empowerment');
  assert.equal(enResolved.tagline, 'Prosperous villages through local community engagement.');
});

test('Home CMS: Hero section resolution falls back gracefully when unconfigured or unpublished', () => {
  const unpublishedHeroSection: PageSectionItem = {
    id: 100,
    pageSlug: 'home',
    sectionKey: 'hero',
    titleMr: 'अप्रकाशित शीर्षक',
    titleEn: 'Unpublished Title',
    contentMr: 'अप्रकाशित',
    contentEn: 'Unpublished',
    displayOrder: 0,
    isPublished: false,
  };

  const pageSections = [unpublishedHeroSection];

  function resolveHeroContent(sections: PageSectionItem[], lang: 'mr' | 'en') {
    const sec = sections.find(
      (s) => s.pageSlug === 'home' && s.sectionKey === 'hero' && s.isPublished
    );
    const titleLine1 =
      (lang === 'mr' ? sec?.titleMr?.trim() : sec?.titleEn?.trim()) ||
      (lang === 'mr' ? 'संस्कृती, शिक्षण, आरोग्य' : 'Culture, Education, Healthcare');
    const titleLine2 =
      (lang === 'mr' ? sec?.subtitleMr?.trim() : sec?.subtitleEn?.trim()) ||
      (lang === 'mr' ? 'आणि शाश्वत ग्रामीण विकास' : '& Sustainable Rural Progress');

    return { titleLine1, titleLine2 };
  }

  const mrFallback = resolveHeroContent(pageSections, 'mr');
  assert.equal(mrFallback.titleLine1, 'संस्कृती, शिक्षण, आरोग्य');
  assert.equal(mrFallback.titleLine2, 'आणि शाश्वत ग्रामीण विकास');

  const enFallback = resolveHeroContent(pageSections, 'en');
  assert.equal(enFallback.titleLine1, 'Culture, Education, Healthcare');
  assert.equal(enFallback.titleLine2, '& Sustainable Rural Progress');
});

test('Home CMS: Statistics parsing for beneficiaries & gram panchayats counters', () => {
  // Test Devanagari numerals
  const devBeneficiaries = parseSafeNumericSetting('५०००+ नागरिक', 5000);
  assert.equal(devBeneficiaries, 5000);

  const devVillages = parseSafeNumericSetting('२५+ ग्रामपंचायती', 25);
  assert.equal(devVillages, 25);

  // Test modified values from Admin CMS
  const updatedBeneficiaries = parseSafeNumericSetting('७,५००+ लाभार्थी', 5000);
  assert.equal(updatedBeneficiaries, 7500);

  const updatedVillages = parseSafeNumericSetting('३०+ गावे', 25);
  assert.equal(updatedVillages, 30);

  // Test empty/null fallback safety
  const emptyBeneficiaries = parseSafeNumericSetting('', 5000);
  assert.equal(emptyBeneficiaries, 5000);

  const nullVillages = parseSafeNumericSetting(null, 25);
  assert.equal(nullVillages, 25);
});

test('Home CMS: Featured video selection prioritizes published video with featured: true', () => {
  const mockVideos: VideoItem[] = [
    {
      id: 'v1',
      title: 'सामान्य व्हिडिओ १',
      titleEn: 'Regular Video 1',
      description: 'वर्णन १',
      descriptionEn: 'Description 1',
      videoUrl: 'https://www.youtube.com/watch?v=aaaaa',
      featured: false,
      published: true,
      category: 'शिक्षण',
      durationSeconds: 120,
      durationFormatted: '2:00',
      thumbnailUrl: '/thumb1.jpg',
      date: '2026-04-01',
    },
    {
      id: 'v2',
      title: 'ठळक व्हिडिओ २ (Featured)',
      titleEn: 'Featured Video 2',
      description: 'वर्णन २',
      descriptionEn: 'Description 2',
      videoUrl: 'https://www.youtube.com/watch?v=bbbbb',
      featured: true,
      published: true,
      category: 'शिक्षण',
      durationSeconds: 180,
      durationFormatted: '3:00',
      thumbnailUrl: '/thumb2.jpg',
      date: '2026-04-02',
    },
    {
      id: 'v3',
      title: 'अप्रकाशित ठळक व्हिडिओ ३',
      titleEn: 'Unpublished Featured Video 3',
      description: 'वर्णन ३',
      descriptionEn: 'Description 3',
      videoUrl: 'https://www.youtube.com/watch?v=ccccc',
      featured: true,
      published: false,
      category: 'आरोग्यविषयक उपक्रम',
      durationSeconds: 150,
      durationFormatted: '2:30',
      thumbnailUrl: '/thumb3.jpg',
      date: '2026-04-03',
    },
  ];

  function getHomepageFeaturedVideo(videos: VideoItem[]) {
    const published = videos.filter((v) => v.published);
    return published.find((v) => v.featured) || published[0];
  }

  const featured = getHomepageFeaturedVideo(mockVideos);
  assert.ok(featured);
  assert.equal(featured.id, 'v2');
  assert.equal(featured.title, 'ठळक व्हिडिओ २ (Featured)');
});

test('Home CMS: Featured video falls back to first published video if none marked featured', () => {
  const mockVideos: VideoItem[] = [
    {
      id: 'v10',
      title: 'पहिला प्रकाशित व्हिडिओ',
      titleEn: 'First Published Video',
      description: 'वर्णन',
      descriptionEn: 'Description',
      videoUrl: 'https://www.youtube.com/watch?v=ddddd',
      featured: false,
      published: true,
      category: 'सामाजिक कल्याण',
      durationSeconds: 100,
      durationFormatted: '1:40',
      thumbnailUrl: '/thumb10.jpg',
      date: '2026-04-01',
    },
    {
      id: 'v11',
      title: 'दुसरा प्रकाशित व्हिडिओ',
      titleEn: 'Second Published Video',
      description: 'वर्णन',
      descriptionEn: 'Description',
      videoUrl: 'https://www.youtube.com/watch?v=eeeee',
      featured: false,
      published: true,
      category: 'सामाजिक कल्याण',
      durationSeconds: 200,
      durationFormatted: '3:20',
      thumbnailUrl: '/thumb11.jpg',
      date: '2026-04-02',
    },
  ];

  function getHomepageFeaturedVideo(videos: VideoItem[]) {
    const published = videos.filter((v) => v.published);
    return published.find((v) => v.featured) || published[0];
  }

  const featured = getHomepageFeaturedVideo(mockVideos);
  assert.ok(featured);
  assert.equal(featured.id, 'v10');
});

test('Home CMS: Identity, Mission, and Join CTA sections map correctly with aliases', () => {
  const mockSections: PageSectionItem[] = [
    {
      id: 1,
      pageSlug: 'home',
      sectionKey: 'about_sanstha', // alias for identity
      titleMr: 'संस्थेची खरी ओळख',
      titleEn: 'True Sanstha Identity',
      contentMr: 'ओळख मजकूर',
      contentEn: 'Identity text',
      displayOrder: 10,
      isPublished: true,
    },
    {
      id: 2,
      pageSlug: 'home',
      sectionKey: 'mission',
      titleMr: 'आमचे ध्येय',
      titleEn: 'Our Mission',
      contentMr: 'ध्येय सुवचन',
      contentEn: 'Mission Quote text',
      displayOrder: 20,
      isPublished: true,
    },
    {
      id: 3,
      pageSlug: 'home',
      sectionKey: 'cta', // alias for join_cta
      titleMr: 'आमच्यात सामील व्हा',
      titleEn: 'Join Us Today',
      contentMr: 'आवाहन मजकूर',
      contentEn: 'CTA text',
      displayOrder: 30,
      isPublished: true,
    },
  ];

  const homeSections = mockSections.filter((s) => s.pageSlug === 'home' && s.isPublished);

  const identitySec = homeSections.find(
    (s) => s.sectionKey === 'identity' || s.sectionKey === 'about_sanstha'
  );
  assert.ok(identitySec);
  assert.equal(identitySec.titleMr, 'संस्थेची खरी ओळख');

  const missionSec = homeSections.find((s) => s.sectionKey === 'mission');
  assert.ok(missionSec);
  assert.equal(missionSec.titleEn, 'Our Mission');

  const ctaSec = homeSections.find(
    (s) => s.sectionKey === 'join_cta' || s.sectionKey === 'cta'
  );
  assert.ok(ctaSec);
  assert.equal(ctaSec.titleMr, 'आमच्यात सामील व्हा');
});

test('Home CMS API: Hero section creation sends authenticated POST with correct fields', async () => {
  ApiClient.saveSession(mockToken);

  let capturedUrl = '';
  let capturedMethod = '';
  let capturedBody: any = null;

  (globalThis as any).fetch = async (url: string, init: any) => {
    capturedUrl = url;
    capturedMethod = init.method;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        data: {
          id: 55,
          page_slug: capturedBody.page_slug,
          section_key: capturedBody.section_key,
          title_mr: capturedBody.title_mr,
          title_en: capturedBody.title_en,
          subtitle_mr: capturedBody.subtitle_mr,
          subtitle_en: capturedBody.subtitle_en,
          content_mr: capturedBody.content_mr,
          content_en: capturedBody.content_en,
          image_url: capturedBody.image_url,
          image_alt_mr: capturedBody.image_alt_mr,
          image_alt_en: capturedBody.image_alt_en,
          display_order: capturedBody.display_order,
          is_published: capturedBody.is_published,
        },
      }),
    };
  };

  const created = await ApiClient.createPageSection({
    pageSlug: 'home',
    sectionKey: 'hero',
    titleMr: 'संस्कृती, शिक्षण, आरोग्य',
    titleEn: 'Culture, Education, Healthcare',
    subtitleMr: 'आणि शाश्वत ग्रामीण विकास',
    subtitleEn: '& Sustainable Rural Progress',
    contentMr: 'ग्रामीण भागातील शिक्षण, सांस्कृतिक संवर्धन...',
    contentEn: 'An institution wholeheartedly committed...',
    imageUrl: '/uploads/pages/custom_hero.webp',
    imageAltMr: 'मुख्य बॅनर',
    imageAltEn: 'Main Hero Banner',
    displayOrder: 0,
    isPublished: true,
  });

  assert.ok(capturedUrl.includes('/content.php?resource=page_sections'));
  assert.equal(capturedMethod, 'POST');
  assert.equal(capturedBody.page_slug, 'home');
  assert.equal(capturedBody.section_key, 'hero');
  assert.equal(capturedBody.title_mr, 'संस्कृती, शिक्षण, आरोग्य');
  assert.equal(capturedBody.title_en, 'Culture, Education, Healthcare');
  assert.equal(capturedBody.image_url, '/uploads/pages/custom_hero.webp');
  assert.equal(capturedBody.is_published, 1);
  assert.equal(created.id, 55);
  assert.equal(created.sectionKey, 'hero');
});

test('Home CMS API: Hero section update sends authenticated PUT to section endpoint', async () => {
  ApiClient.saveSession(mockToken);

  let capturedUrl = '';
  let capturedMethod = '';
  let capturedBody: any = null;

  (globalThis as any).fetch = async (url: string, init: any) => {
    capturedUrl = url;
    capturedMethod = init.method;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          id: 55,
          page_slug: 'home',
          section_key: 'hero',
          title_mr: capturedBody.title_mr,
          title_en: capturedBody.title_en,
          is_published: capturedBody.is_published,
        },
      }),
    };
  };

  const updated = await ApiClient.updatePageSection(55, {
    titleMr: 'अद्ययावत मुख्य शीर्षक',
    titleEn: 'Updated Main Title',
    isPublished: true,
  });

  assert.ok(capturedUrl.includes('/content.php?resource=page_sections&id=55'));
  assert.equal(capturedMethod, 'PUT');
  assert.equal(capturedBody.title_mr, 'अद्ययावत मुख्य शीर्षक');
  assert.equal(capturedBody.title_en, 'Updated Main Title');
  assert.equal(updated.titleMr, 'अद्ययावत मुख्य शीर्षक');
});

test('Home CMS API: Home page SEO update sends authenticated PUT to pages endpoint', async () => {
  ApiClient.saveSession(mockToken);

  let capturedUrl = '';
  let capturedMethod = '';
  let capturedBody: any = null;

  (globalThis as any).fetch = async (url: string, init: any) => {
    capturedUrl = url;
    capturedMethod = init.method;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          slug: 'home',
          title_mr: capturedBody.title_mr,
          title_en: capturedBody.title_en,
          meta_description_mr: capturedBody.meta_description_mr,
          meta_description_en: capturedBody.meta_description_en,
        },
      }),
    };
  };

  const res = await ApiClient.updateSitePage('home', {
    titleMr: 'श्रीकृष्ण संस्था मुख्यपृष्ठ',
    titleEn: 'Shrikrushna Sanstha Official Home',
    metaDescriptionMr: 'अधिकृत वेबसाइट वर्णन',
    metaDescriptionEn: 'Official website description',
  });

  assert.ok(capturedUrl.includes('/content.php?resource=pages&slug=home'));
  assert.equal(capturedMethod, 'PUT');
  assert.equal(capturedBody.title_mr, 'श्रीकृष्ण संस्था मुख्यपृष्ठ');
  assert.equal(capturedBody.title_en, 'Shrikrushna Sanstha Official Home');
  assert.equal(res.slug, 'home');
});

test('Home CMS Live-Sync: BroadcastChannel message contract validates CONTENT_UPDATED action', () => {
  const channelMessages: Array<{ type: string; action: string; timestamp: number }> = [];

  class MockBroadcastChannel {
    public name: string;
    constructor(name: string) {
      this.name = name;
    }
    postMessage(msg: { type: string; action: string; timestamp: number }) {
      channelMessages.push(msg);
    }
    close() {}
  }

  const bc = new MockBroadcastChannel('shrikrushna_sanstha_sync');
  bc.postMessage({ type: 'CONTENT_UPDATED', action: 'UPDATE_PAGE_SECTION', timestamp: Date.now() });

  assert.equal(channelMessages.length, 1);
  assert.equal(channelMessages[0].type, 'CONTENT_UPDATED');
  assert.equal(channelMessages[0].action, 'UPDATE_PAGE_SECTION');
  assert.ok(typeof channelMessages[0].timestamp === 'number');
});

test('Home CMS Live-Sync: Storage event timestamp contains unique entropy to force cross-tab triggers', () => {
  const storage = new MockStorage();
  const timestamp1 = `${Date.now()}_${Math.random()}`;
  storage.setItem('shrikrushna_last_sync_timestamp', timestamp1);

  const timestamp2 = `${Date.now()}_${Math.random()}`;
  storage.setItem('shrikrushna_last_sync_timestamp', timestamp2);

  assert.notEqual(timestamp1, timestamp2);
  assert.equal(storage.getItem('shrikrushna_last_sync_timestamp'), timestamp2);
});

test('Home CMS Live-Sync: PageSections state accurately accepts empty or updated array without stale retention', () => {
  const previousSections: PageSectionItem[] = [
    {
      id: 1,
      pageSlug: 'home',
      sectionKey: 'hero',
      titleMr: 'जुने शीर्षक',
      titleEn: 'Old Title',
      contentMr: 'जुना मजकूर',
      contentEn: 'Old Content',
      displayOrder: 0,
      isPublished: true,
    },
  ];

  // When server returns new sections array (Array.isArray is true)
  const incomingServerSections: PageSectionItem[] = [
    {
      id: 2,
      pageSlug: 'home',
      sectionKey: 'hero',
      titleMr: 'नवे शीर्षक',
      titleEn: 'New Title',
      contentMr: 'नवीन मजकूर',
      contentEn: 'New Content',
      displayOrder: 0,
      isPublished: true,
    },
  ];

  const resolved = Array.isArray(incomingServerSections) ? incomingServerSections : previousSections;
  assert.equal(resolved.length, 1);
  assert.equal(resolved[0].titleMr, 'नवे शीर्षक');

  // When all sections for a page are cleared/empty array
  const emptySections: PageSectionItem[] = [];
  const resolvedEmpty = Array.isArray(emptySections) ? emptySections : previousSections;
  assert.equal(resolvedEmpty.length, 0);
});

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

test('Phase A: Homepage CMS components inspect .success before showing success toasts', () => {
  const filesToCheck = [
    'src/admin/home-page/useHomeHero.ts',
    'src/admin/home-page/HomeStatsSection.tsx',
    'src/admin/home-page/HomeIdentitySection.tsx',
    'src/admin/home-page/HomeMissionSection.tsx',
    'src/admin/home-page/HomeCtaSection.tsx',
    'src/admin/home-page/HomeCustomSections.tsx',
  ];

  for (const relPath of filesToCheck) {
    const content = fs.readFileSync(path.join(projectRoot, relPath), 'utf8');
    assert.match(
      content,
      /if\s*\(\s*![\w]+\.success\s*\)/,
      `${relPath} must check !.success on API mutation result before reporting success`
    );
  }
});

test('Phase A: Backend routes albums_reorder, seeds home page idempotently, and permits pages upload folder', () => {
  const contentPhp = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/api/content.php'), 'utf8');
  assert.match(contentPhp, /'albums_reorder'\s*=>\s*'albums_reorder'/);

  const reorderPhp = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/resources/albums_reorder.php'), 'utf8');
  assert.match(reorderPhp, /beginTransaction\(\)/);
  assert.match(reorderPhp, /FOR UPDATE/);
  assert.match(reorderPhp, /authenticateAdmin\(\$db\)/);

  const schemaSql = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/database/schema.sql'), 'utf8');
  assert.match(schemaSql, /\('home',/);

  const upgradeSql = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/database/upgrade_20261202_homepage_seed.sql'), 'utf8');
  assert.match(upgradeSql, /ON DUPLICATE KEY UPDATE\s+`?slug`?\s*=\s*`?slug`?/i);

  const validatePhp = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/src/Validate.php'), 'utf8');
  assert.match(validatePhp, /\|pages\|/);
});

import { isSafeGoogleMapEmbedUrl } from './validation.ts';

test('Phase C: isSafeGoogleMapEmbedUrl allows official Google Maps embed URLs and rejects unsafe inputs', () => {
  assert.equal(isSafeGoogleMapEmbedUrl('https://www.google.com/maps/embed?pb=!1m18!1m12'), true);
  assert.equal(isSafeGoogleMapEmbedUrl('https://maps.google.com/maps/embed?pb=!1m18!1m12'), true);
  assert.equal(isSafeGoogleMapEmbedUrl('http://www.google.com/maps/embed?pb=123'), false);
  assert.equal(isSafeGoogleMapEmbedUrl('https://evil.example/maps/embed?pb=123'), false);
  assert.equal(isSafeGoogleMapEmbedUrl('https://www.google.com/search?q=map'), false);
  assert.equal(isSafeGoogleMapEmbedUrl('javascript:alert(1)'), false);
  assert.equal(isSafeGoogleMapEmbedUrl('<iframe src="https://www.google.com/maps/embed">'), false);

  const contactView = fs.readFileSync(path.join(projectRoot, 'src/components/ContactView.tsx'), 'utf8');
  assert.match(contactView, /isSafeGoogleMapEmbedUrl\(state\.contactInfo\.mapEmbedUrl\)/);
});

test('Phase C: About image cards check .success and AdminShell wires real workspace dirty guard', () => {
  for (const cardPath of [
    'src/admin/pages-sections/AboutHeroImageCard.tsx',
    'src/admin/pages-sections/AboutBuildingImageCard.tsx',
  ]) {
    const content = fs.readFileSync(path.join(projectRoot, cardPath), 'utf8');
    assert.match(content, /if\s*\(\s*!res\.success\s*\)/, `${cardPath} must check !res.success before showing success`);
  }

  const adminShell = fs.readFileSync(path.join(projectRoot, 'src/admin/AdminShell.tsx'), 'utf8');
  assert.doesNotMatch(adminShell, /isCurrentWorkspaceDirty\s*=\s*\(\)\s*:\s*boolean\s*=>\s*false/);
  assert.match(adminShell, /isWorkspaceDirty\(activeTab\)/);
  assert.match(adminShell, /beforeunload/);
  assert.match(adminShell, /await confirmDiscard\(lang\)/);

  for (const tabPath of [
    'src/admin/news/NewsTab.tsx',
    'src/admin/events/EventsTab.tsx',
    'src/admin/initiatives/InitiativesTab.tsx',
    'src/admin/officials/OfficialsTab.tsx',
    'src/admin/reports/ReportsTab.tsx',
    'src/admin/schemes/SchemesTab.tsx',
    'src/admin/videos/VideosTab.tsx',
    'src/admin/gallery/GalleryTab.tsx',
    'src/admin/pages-sections/PagesSectionsTab.tsx',
    'src/admin/settings/SettingsTab.tsx',
    'src/admin/home-page/useHomeHero.ts',
  ]) {
    const tabContent = fs.readFileSync(path.join(projectRoot, tabPath), 'utf8');
    assert.match(tabContent, /useRegisterWorkspaceDirty/, `${tabPath} must register dirty state guard`);
  }
});

test('Phase D: Public views contain zero nested <main> landmarks and key UI controls use semantic <button>', () => {
  const viewFiles = [
    'src/components/GalleryView.tsx',
    'src/components/PrivacyPolicyView.tsx',
    'src/components/SitemapView.tsx',
    'src/components/TermsView.tsx',
    'src/components/VideoLibraryView.tsx',
    'src/components/VolunteerView.tsx',
    'src/features/news/NewsPage.tsx',
    'src/features/reports/ReportsPage.tsx',
  ];

  for (const relPath of viewFiles) {
    const content = fs.readFileSync(path.join(projectRoot, relPath), 'utf8');
    assert.doesNotMatch(content, /<main[\s>]/i, `${relPath} must not nest <main> inside App.tsx <main>`);
  }

  for (const btnPath of [
    'src/components/Header.tsx',
    'src/components/Footer.tsx',
    'src/components/OfficialsView.tsx',
    'src/components/SitemapView.tsx',
    'src/admin/volunteers/VolunteerHeader.tsx',
    'src/admin/home-page/HomeHeroSection.tsx',
    'src/admin/home-page/HomeStatsSection.tsx',
    'src/admin/home-page/HomeIdentitySection.tsx',
    'src/admin/home-page/HomeMissionSection.tsx',
    'src/admin/home-page/HomeVideoSection.tsx',
    'src/admin/home-page/HomeNewsSection.tsx',
    'src/admin/home-page/HomeCtaSection.tsx',
    'src/admin/home-page/HomeCustomSections.tsx',
    'src/admin/home-page/HomeSeoSection.tsx',
  ]) {
    const content = fs.readFileSync(path.join(projectRoot, btnPath), 'utf8').replace(/=>/g, ' ARROW ');
    const divTagsWithOnClick = [...content.matchAll(/<div\b[^>]*\bonClick=[^>]*>/g)].map((m) => m[0]);
    const unexpectedClickableDivs = divTagsWithOnClick.filter(
      (tag) => !tag.includes('role="dialog"') && !tag.includes('stopPropagation')
    );
    assert.deepEqual(
      unexpectedClickableDivs,
      [],
      `${btnPath} must not use clickable <div> controls`
    );
  }
});




