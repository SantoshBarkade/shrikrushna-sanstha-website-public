import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiClient, SESSION_AUTH_KEY } from '../api/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

// In-memory mock for sessionStorage in Node environment
const mockStorage: Record<string, string> = {};
globalThis.sessionStorage = {
  getItem: (key: string) => mockStorage[key] || null,
  setItem: (key: string, value: string) => {
    mockStorage[key] = value;
  },
  removeItem: (key: string) => {
    delete mockStorage[key];
  },
  clear: () => {
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
  },
  key: (index: number) => Object.keys(mockStorage)[index] || null,
  length: 0,
};

const VALID_TEST_TOKEN = '1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff';

// ============================================================
// BUG-F01: API CONTRACT PRESERVATION ON UPDATES
// ============================================================

test('BUG-F01: ApiClient.updateGalleryPhoto maps caption, altText, year, featuredOnHome, and displayOrder', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  let capturedUrl = '';
  let capturedMethod = '';
  let capturedBody: any = null;

  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedUrl = url.toString();
    capturedMethod = init?.method || '';
    capturedBody = JSON.parse((init?.body as string) || '{}');

    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: 'success',
        success: true,
        data: {
          id: 'photo-101',
          album_id: 'album-1',
          title_mr: 'मदत वाटप',
          title_en: 'Aid Distribution',
          caption_mr: 'गावकऱ्यांना मदत वाटप',
          caption_en: 'Aid distribution to villagers',
          alt_text_mr: 'मदत वाटप कार्यक्रम',
          alt_text_en: 'Aid distribution event',
          category: 'सामाजिक कल्याण',
          image_url: 'https://example.org/uploads/gallery/photo1.jpg',
          year: 2025,
          featured_on_home: 1,
          display_order: 5,
          published: 1,
        },
      }),
    } as any;
  }) as typeof fetch;

  const result = await ApiClient.updateGalleryPhoto('photo-101', {
    title: 'मदत वाटप',
    titleEn: 'Aid Distribution',
    caption: 'गावकऱ्यांना मदत वाटप',
    captionEn: 'Aid distribution to villagers',
    altText: 'मदत वाटप कार्यक्रम',
    altTextEn: 'Aid distribution event',
    category: 'सामाजिक कल्याण',
    imageUrl: 'https://example.org/uploads/gallery/photo1.jpg',
    albumId: 'album-1',
    year: 2025,
    featuredOnHome: true,
    displayOrder: 5,
    published: true,
  });

  assert.equal(capturedMethod, 'PUT');
  assert.ok(capturedUrl.includes('/content.php?resource=gallery&id=photo-101'));
  assert.equal(capturedBody.id, 'photo-101');
  assert.equal(capturedBody.title_mr, 'मदत वाटप');
  assert.equal(capturedBody.title_en, 'Aid Distribution');
  assert.equal(capturedBody.caption_mr, 'गावकऱ्यांना मदत वाटप');
  assert.equal(capturedBody.caption_en, 'Aid distribution to villagers');
  assert.equal(capturedBody.alt_text_mr, 'मदत वाटप कार्यक्रम');
  assert.equal(capturedBody.alt_text_en, 'Aid distribution event');
  assert.equal(capturedBody.year, 2025);
  assert.equal(capturedBody.featured_on_home, 1);
  assert.equal(capturedBody.display_order, 5);
  assert.equal(capturedBody.published, 1);

  assert.equal(result.id, 'photo-101');
  assert.equal(result.caption, 'गावकऱ्यांना मदत वाटप');
  assert.equal(result.featuredOnHome, true);
});

test('BUG-F01: ApiClient.updateReport preserves displayOrder in payload', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  let capturedBody: any = null;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedBody = JSON.parse((init?.body as string) || '{}');
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: 'success',
        success: true,
        data: {
          id: 'rep-1',
          title_mr: 'वार्षिक अहवाल',
          title_en: 'Annual Report',
          period_mr: '२०२४-२५',
          period_en: '2024-25',
          report_date: '2025-03-31',
          file_size: '2.5 MB',
          category_mr: 'वार्षिक',
          category_en: 'Annual',
          summary_mr: 'वार्षिक लेखापरीक्षण अहवाल',
          summary_en: 'Annual audit report',
          pdf_url: '/uploads/reports/annual-2025.pdf',
          cover_image_url: '/uploads/reports/cover-2025.jpg',
          display_order: 3,
          published: 1,
        },
      }),
    } as any;
  }) as typeof fetch;

  await ApiClient.updateReport('rep-1', {
    title: 'वार्षिक अहवाल',
    displayOrder: 3,
  } as any);

  assert.equal(capturedBody.display_order, 3);
});

test('BUG-F01: ApiClient.updateAnnouncement preserves displayOrder in payload', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  let capturedBody: any = null;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedBody = JSON.parse((init?.body as string) || '{}');
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: 'success',
        success: true,
        data: {
          id: 'ann-1',
          title_mr: 'महत्त्वाची सूचना',
          title_en: 'Important Notice',
          summary_mr: 'सूचना सारांश',
          summary_en: 'Notice summary',
          content_mr: 'सविस्तर माहिती',
          content_en: 'Detailed info',
          category: 'सामान्य',
          event_date_mr: '2025-05-01',
          event_date_en: '2025-05-01',
          is_upcoming: 1,
          cover_image_url: '/uploads/announcements/notice.jpg',
          display_order: 4,
          published: 1,
        },
      }),
    } as any;
  }) as typeof fetch;

  await ApiClient.updateAnnouncement('ann-1', {
    title: 'महत्त्वाची सूचना',
    displayOrder: 4,
  } as any);

  assert.equal(capturedBody.display_order, 4);
});

test('BUG-F01: ApiClient.updateVideo preserves displayOrder in payload', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  let capturedBody: any = null;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedBody = JSON.parse((init?.body as string) || '{}');
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: 'success',
        success: true,
        data: {
          id: 'vid-1',
          title_mr: 'वृक्षारोपण चित्रफीत',
          title_en: 'Tree Plantation Video',
          description_mr: 'वृक्षारोपण कार्यक्रम',
          description_en: 'Tree plantation program',
          category: 'पर्यावरण',
          video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          thumbnail_url: 'https://example.org/thumb.jpg',
          publish_date: '2025-06-05',
          duration_seconds: 120,
          duration_formatted: '2:00',
          duration_formatted_en: '2:00',
          display_order: 7,
          published: 1,
          featured: 0,
        },
      }),
    } as any;
  }) as typeof fetch;

  await ApiClient.updateVideo('vid-1', {
    title: 'वृक्षारोपण चित्रफीत',
    displayOrder: 7,
  } as any);

  assert.equal(capturedBody.display_order, 7);
});

// ============================================================
// BUG-F02: CLIENT-SIDE 20-ITEM UPLOAD & BATCH LIMIT GUARDS
// ============================================================

test('BUG-F02: ApiClient.uploadGalleryImages rejects requests exceeding 20 files before network call', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  // Create an array of 21 dummy files
  const dummyFiles: any[] = [];
  for (let i = 1; i <= 21; i++) {
    dummyFiles.push({
      name: `test_img_${i}.jpg`,
      size: 1024,
      type: 'image/jpeg',
    });
  }

  let networkCallAttempted = false;
  globalThis.fetch = (async () => {
    networkCallAttempted = true;
    return { ok: false, status: 500 } as any;
  }) as typeof fetch;

  await assert.rejects(
    async () => {
      await ApiClient.uploadGalleryImages(dummyFiles);
    },
    (err: any) => {
      assert.ok(
        err.message.includes('20') || err.message.includes('२०'),
        'Error message should indicate 20-item cap'
      );
      return true;
    }
  );

  assert.equal(networkCallAttempted, false, 'Network call must NOT be triggered when files > 20');
});

test('BUG-F02: ApiClient.uploadGalleryImages allows up to 20 files and dispatches network request', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  const dummyFiles: any[] = [];
  for (let i = 1; i <= 20; i++) {
    dummyFiles.push({
      name: `test_img_${i}.jpg`,
      size: 1024,
      type: 'image/jpeg',
    });
  }

  let networkCallAttempted = false;
  globalThis.fetch = (async (url: string | URL | Request) => {
    networkCallAttempted = true;
    return {
      ok: true,
      status: 201,
      text: async () => JSON.stringify({
        status: 'success',
        success: true,
        files: dummyFiles.map((f, idx) => ({
          url: `https://example.org/uploads/gallery/${f.name}`,
          filename: f.name,
          size: 1024,
        })),
      }),
    } as any;
  }) as typeof fetch;

  const res = await ApiClient.uploadGalleryImages(dummyFiles);
  assert.equal(networkCallAttempted, true, 'Network call must be dispatched for 20 files');
  assert.equal(res.length, 20, 'Returns 20 uploaded file descriptors');
});

test('BUG-F02 (Static): Gallery components enforce 20-item cap on file picker and batch saving and resets file input', () => {
  const usePhotosCode = fs.readFileSync(path.join(projectRoot, 'src/admin/gallery/useGalleryPhotos.ts'), 'utf8');
  const saveActionCode = fs.readFileSync(path.join(projectRoot, 'src/admin/gallery/savePhotoAction.ts'), 'utf8');
  const stagedUploadsCode = fs.readFileSync(path.join(projectRoot, 'src/admin/gallery/GalleryStagedUploads.tsx'), 'utf8');

  // Verify file picker guard
  assert.ok(
    usePhotosCode.includes('fileArray.length > 20'),
    'useGalleryPhotos.ts must check fileArray.length > 20'
  );

  // Verify batch save guard
  assert.ok(
    saveActionCode.includes('photosToSave.length > 20'),
    'savePhotoAction.ts must check photosToSave.length > 20'
  );

  // Verify file input resets value so subsequent selections don't hold stale DOM state
  assert.ok(
    stagedUploadsCode.includes("e.target.value = ''"),
    'GalleryStagedUploads.tsx must reset file input value upon selection'
  );
});

// ============================================================
// BUG-F03: SYNCHRONOUS DOUBLE SUBMISSION LOCK TESTS
// ============================================================

test('BUG-F03 (Static Source Analysis): ContactView, VolunteerView, AdminPortal, and Gallery implement useRef synchronous locks', () => {
  const contactCode = fs.readFileSync(path.join(projectRoot, 'src/components/ContactView.tsx'), 'utf8');
  assert.ok(
    contactCode.includes('isSubmittingRef.current'),
    'ContactView must use isSubmittingRef.current'
  );

  const volunteerCode = fs.readFileSync(path.join(projectRoot, 'src/components/VolunteerView.tsx'), 'utf8');
  assert.ok(
    volunteerCode.includes('isSubmittingRef.current'),
    'VolunteerView must use isSubmittingRef.current'
  );

  const adminCode = fs.readFileSync(path.join(projectRoot, 'src/admin/shell/AdminLogin.tsx'), 'utf8');
  assert.ok(
    adminCode.includes('isLoggingInRef.current'),
    'AdminLogin must use isLoggingInRef.current'
  );

  const gallerySaveActionCode = fs.readFileSync(path.join(projectRoot, 'src/admin/gallery/savePhotoAction.ts'), 'utf8');
  assert.ok(
    gallerySaveActionCode.includes('isSavingPhotoRef.current'),
    'savePhotoAction must use isSavingPhotoRef.current'
  );
});

test('BUG-F03 (Lock Pattern Simulation): Contact submission synchronous lock dispatches exactly 1 network request on rapid double invocation', async () => {
  let networkDispatches = 0;
  let lockReleased = false;

  // Mock API client submit function with simulated network delay
  const mockSubmitInquiry = async () => {
    networkDispatches++;
    await new Promise((resolve) => setTimeout(resolve, 30));
    return { success: true, message: 'Saved', id: '123' };
  };

  // Simulating ContactView's exact synchronous lock pattern
  const isSubmittingRef = { current: false };

  const handleContactSubmit = async () => {
    if (isSubmittingRef.current) return; // Immediate synchronous rejection before any await
    isSubmittingRef.current = true;       // Lock acquired synchronously before await

    try {
      await mockSubmitInquiry();
    } finally {
      isSubmittingRef.current = false;   // Lock released in finally
      lockReleased = true;
    }
  };

  // Rapid concurrent execution: invoke twice concurrently
  await Promise.all([handleContactSubmit(), handleContactSubmit()]);

  assert.equal(networkDispatches, 1, 'Exactly one network request dispatched during concurrent invocations');
  assert.equal(lockReleased, true, 'Lock was properly released in finally');
  assert.equal(isSubmittingRef.current, false, 'Lock is free after completion');

  // A subsequent submission after completion must succeed
  await handleContactSubmit();
  assert.equal(networkDispatches, 2, 'Subsequent submission after completion is permitted');
});

test('BUG-F03 (Lock Pattern Simulation): Contact submission lock does NOT remain stuck if network request throws error', async () => {
  let attempts = 0;
  const isSubmittingRef = { current: false };

  const handleFailingSubmit = async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    try {
      attempts++;
      await new Promise((_, reject) => setTimeout(() => reject(new Error('Network offline')), 20));
    } finally {
      isSubmittingRef.current = false;
    }
  };

  // First call fails
  await assert.rejects(async () => {
    await handleFailingSubmit();
  });

  assert.equal(attempts, 1, 'First attempt ran and failed');
  assert.equal(isSubmittingRef.current, false, 'Lock must be freed even when request fails');

  // Second call can run immediately without being stuck
  try {
    await handleFailingSubmit();
  } catch {}
  assert.equal(attempts, 2, 'Second attempt proceeded because lock was freed');
});

test('BUG-F03 (Lock Pattern Simulation): Volunteer registration synchronous lock dispatches exactly 1 network request on rapid double invocation', async () => {
  let networkDispatches = 0;
  const isSubmittingRef = { current: false };

  const mockSubmitVolunteer = async () => {
    networkDispatches++;
    await new Promise((resolve) => setTimeout(resolve, 30));
    return { success: true, volunteerId: 456 };
  };

  const handleVolunteerSubmit = async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    try {
      await mockSubmitVolunteer();
    } finally {
      isSubmittingRef.current = false;
    }
  };

  await Promise.all([handleVolunteerSubmit(), handleVolunteerSubmit()]);

  assert.equal(networkDispatches, 1, 'Exactly one volunteer network request dispatched');
  assert.equal(isSubmittingRef.current, false, 'Volunteer lock released');

  await handleVolunteerSubmit();
  assert.equal(networkDispatches, 2, 'Subsequent volunteer registration permitted');
});

test('BUG-F03 (Lock Pattern Simulation): Admin login synchronous lock dispatches exactly 1 login request on rapid double invocation', async () => {
  let loginAttempts = 0;
  const isLoggingInRef = { current: false };

  const mockLogin = async () => {
    loginAttempts++;
    await new Promise((resolve) => setTimeout(resolve, 30));
    return { success: true, token: 'mock-token' };
  };

  const handleLoginSubmit = async () => {
    if (isLoggingInRef.current) return;
    isLoggingInRef.current = true;

    try {
      await mockLogin();
    } finally {
      isLoggingInRef.current = false;
    }
  };

  await Promise.all([handleLoginSubmit(), handleLoginSubmit()]);

  assert.equal(loginAttempts, 1, 'Exactly one login request dispatched during concurrent clicks');
  assert.equal(isLoggingInRef.current, false, 'Login lock released');

  await handleLoginSubmit();
  assert.equal(loginAttempts, 2, 'Subsequent login attempt permitted');
});
