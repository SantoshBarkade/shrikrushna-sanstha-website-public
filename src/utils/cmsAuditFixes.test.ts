import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ApiClient, SESSION_AUTH_KEY } from '../api/index.ts';
import { mapAnnouncementFromDb } from '../mappers/announcements.ts';
import { mapSchemeFromDb } from '../mappers/schemes.ts';
import { mapVideoFromDb } from '../mappers/videos.ts';
import { mapOfficialFromDb } from '../mappers/officials.ts';
import { mapInitiativeFromDb } from '../mappers/initiatives.ts';
import {
  applyCoverUrlInput,
  resolveCoverImageForSave,
} from '../admin/shared/coverImageState.ts';
import { getOfficialInitials, formatOfficialPreviewAlt } from './officialUtils.ts';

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

const VALID_TEST_TOKEN =
  '1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff';

test('News Multi-Photo Persistence: mapAnnouncementFromDb maps string and object photos arrays without fallback image', () => {
  const withObjectPhotos = mapAnnouncementFromDb({
    id: 'ann-101',
    title_mr: 'वार्षिक सभा',
    title_en: 'Annual Meeting',
    summary_mr: 'तपशील',
    summary_en: 'Details',
    content_mr: 'सविस्तर माहिती',
    content_en: 'Detailed info',
    category: 'शिक्षण',
    event_date_mr: '२०२६-१२-०३',
    cover_image_url: '/backend-php-mysql/uploads/announcements/cover.jpg',
    photos: [
      { id: 1, image_url: '/backend-php-mysql/uploads/announcements/slide-1.jpg' },
      '/backend-php-mysql/uploads/announcements/slide-2.jpg',
    ],
    published: 1,
  });

  assert.equal(
    withObjectPhotos.coverImageUrl,
    '/backend-php-mysql/uploads/announcements/cover.jpg'
  );
  assert.deepEqual(withObjectPhotos.images, [
    '/backend-php-mysql/uploads/announcements/slide-1.jpg',
    '/backend-php-mysql/uploads/announcements/slide-2.jpg',
  ]);

  const withoutAnyImages = mapAnnouncementFromDb({
    id: 'ann-102',
    title_mr: 'फोटो नसलेली बातमी',
    title_en: 'News without photos',
    summary_mr: 'तपशील',
    event_date_mr: '२०२६-१२-०३',
    cover_image_url: null,
    photos: [],
    published: 1,
  });

  assert.equal(withoutAnyImages.coverImageUrl, undefined);
  assert.equal(withoutAnyImages.images, undefined);
});

test('News Multi-Photo Persistence: createAnnouncement and updateAnnouncement send and map photos arrays', async () => {
  sessionStorage.clear();
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  const originalFetch = globalThis.fetch;
  const capturedBodies: Array<{ method: string; body: any }> = [];

  globalThis.fetch = (async (_url: any, init?: RequestInit) => {
    const parsed = JSON.parse(String(init?.body || '{}'));
    capturedBodies.push({ method: init?.method || 'GET', body: parsed });

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          id: parsed.id || 'ann-created-1',
          title_mr: parsed.title_mr || 'नवीन उपक्रम बातमी',
          title_en: parsed.title_en || 'New Initiative News',
          summary_mr: parsed.summary_mr || '',
          summary_en: parsed.summary_en || '',
          content_mr: parsed.content_mr || '',
          content_en: parsed.content_en || '',
          category: parsed.category || 'शिक्षण',
          event_date_mr: parsed.event_date_mr || '',
          cover_image_url: parsed.cover_image_url ?? null,
          photos: (parsed.photos || []).map((url: string, idx: number) => ({
            id: idx + 1,
            image_url: url,
          })),
          published: 1,
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const created = await ApiClient.createAnnouncement({
      title: 'नवीन उपक्रम बातमी',
      titleEn: 'New Initiative News',
      summary: 'सारांश',
      summaryEn: 'Summary',
      content: 'सविस्तर मजकूर',
      contentEn: 'Detailed content',
      category: 'शिक्षण',
      isUpcoming: true,
      date: '2026-12-03',
      published: true,
      coverImageUrl: '/backend-php-mysql/uploads/announcements/c1.jpg',
      images: [
        '/backend-php-mysql/uploads/announcements/p1.jpg',
        '/backend-php-mysql/uploads/announcements/p2.jpg',
      ],
    });

    assert.equal(capturedBodies[0].method, 'POST');
    assert.deepEqual(capturedBodies[0].body.photos, [
      '/backend-php-mysql/uploads/announcements/p1.jpg',
      '/backend-php-mysql/uploads/announcements/p2.jpg',
    ]);
    assert.deepEqual(created.images, [
      '/backend-php-mysql/uploads/announcements/p1.jpg',
      '/backend-php-mysql/uploads/announcements/p2.jpg',
    ]);

    const updated = await ApiClient.updateAnnouncement(created.id, {
      coverImageUrl: '',
      images: [],
    });

    assert.equal(capturedBodies[1].method, 'PUT');
    assert.equal(capturedBodies[1].body.cover_image_url, '');
    assert.deepEqual(capturedBodies[1].body.photos, []);
    assert.equal(updated.images, undefined);
    assert.equal(updated.coverImageUrl, undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Media Library Bulk Cleanup: bulkDeleteUnusedMedia calls backend with selected/all_unused and returns safety summary', async () => {
  sessionStorage.clear();
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TEST_TOKEN);

  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; method: string; body: any }> = [];

  globalThis.fetch = (async (url: any, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body || '{}'));
    requests.push({
      url: String(url),
      method: init?.method || 'GET',
      body,
    });

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          deleted_count: 2,
          deleted_ids: [101, 102],
          files_deleted_from_disk: 2,
          skipped_in_use_count: 1,
          skipped_in_use: [
            {
              id: 103,
              file_name: 'in-use.jpg',
              file_path: '/backend-php-mysql/uploads/announcements/in-use.jpg',
              references: [{ table: 'announcement_photos', id: 'ann-1', column: 'image_url' }],
            },
          ],
          failed_count: 0,
          failed: [],
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const selectedRes = await ApiClient.bulkDeleteUnusedMedia('selected', [101, 102, 103]);
    assert.ok(requests[0].url.includes('content.php?resource=media&action=bulk_delete_unused'));
    assert.equal(requests[0].method, 'POST');
    assert.deepEqual(requests[0].body, {
      mode: 'selected',
      ids: [101, 102, 103],
    });
    assert.equal(selectedRes.deletedCount, 2);
    assert.deepEqual(selectedRes.deletedIds, [101, 102]);
    assert.equal(selectedRes.skippedInUseCount, 1);
    assert.equal(selectedRes.skippedInUse[0].file_name, 'in-use.jpg');

    await ApiClient.bulkDeleteUnusedMedia('all_unused');
    assert.deepEqual(requests[1].body, {
      mode: 'all_unused',
      ids: [],
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('No Automatic Fallback Images: coverImageState and entity mappers preserve empty images cleanly', () => {
  const schemeCreate = resolveCoverImageForSave({
    coverUrl: '',
    isCleared: false,
    isEditing: false,
    emptyClearedValue: '',
  });
  assert.equal(schemeCreate, undefined);

  const clearedState = applyCoverUrlInput('', true);
  assert.equal(clearedState.cleared, true);
  const clearResult = resolveCoverImageForSave({
    coverUrl: clearedState.url,
    isCleared: clearedState.cleared,
    isEditing: true,
    existingCoverUrl: '/backend-php-mysql/uploads/schemes/old.jpg',
    emptyClearedValue: '',
  });
  assert.equal(clearResult, '');

  const emptyOfficial = mapOfficialFromDb({
    id: 'off-1',
    name_mr: 'रामराव देशमुख',
    name_en: 'Ramrao Deshmukh',
    role_mr: 'अध्यक्ष',
    role_en: 'President',
    image_url: undefined,
  });
  assert.equal(emptyOfficial.imageUrl, '');

  const emptyInitiative = mapInitiativeFromDb({
    id: 'init-1',
    title_mr: 'पाणीपुरवठा प्रकल्प',
    title_en: 'Water Supply Project',
    summary_mr: 'वर्णन',
    image_url: '',
  });
  assert.equal(emptyInitiative.imageUrl, '');

  const emptyScheme = mapSchemeFromDb({
    id: 'sch-1',
    title_mr: 'ग्रामविकास योजना',
    title_en: 'Rural Scheme',
    summary_mr: 'वर्णन',
    cover_image_url: null,
  });
  assert.equal(emptyScheme.coverImageUrl, undefined);

  const emptyVideo = mapVideoFromDb({
    id: 'vid-1',
    title_mr: 'वार्षिक आढावा',
    title_en: 'Annual Review',
    video_url: '/backend-php-mysql/uploads/videos/sample.mp4',
    thumbnail_url: undefined,
  });
  assert.equal(emptyVideo.thumbnailUrl, '');

  assert.equal(getOfficialInitials('', 'Santosh Patil'), 'S.P.');
  assert.equal(getOfficialInitials('', ''), 'सं');
  assert.ok(formatOfficialPreviewAlt('रामराव देशमुख', 'Ramrao Deshmukh', 'en').includes('Ramrao Deshmukh'));
});

test('Admin Navigation & Video Source Options: nav separates Schemes and Media Library and VideoForm retains all 3 sources', () => {
  const navSrc = fs.readFileSync(
    path.resolve('src/admin/shell/navItems.ts'),
    'utf8'
  );
  assert.ok(!navSrc.includes('Files (advanced)'), 'Deprecated Files (advanced) label must be removed');
  assert.ok(navSrc.includes("id: 'media_library'") && navSrc.includes("defaultTab: 'media'"));
  assert.ok(navSrc.includes("id: 'schemes'") && navSrc.includes("defaultTab: 'schemes'"));
  assert.ok(navSrc.includes("id: 'initiatives'") && navSrc.includes("defaultTab: 'initiatives'"));

  const videoFormSrc = fs.readFileSync(
    path.resolve('src/admin/videos/VideoForm.tsx'),
    'utf8'
  );
  assert.ok(videoFormSrc.includes("onSelectVideoSource('youtube')"));
  assert.ok(videoFormSrc.includes("onSelectVideoSource('direct')"));
  assert.ok(videoFormSrc.includes("onSelectVideoSource('upload')"));
  assert.ok(videoFormSrc.includes('YouTube Link'));
  assert.ok(videoFormSrc.includes('External Video Link'));
  assert.ok(videoFormSrc.includes('Upload Video File'));

  const noAutoFallbackFiles = [
    'src/admin/initiatives/InitiativesTab.tsx',
    'src/admin/officials/OfficialsTab.tsx',
    'src/admin/videos/VideosTab.tsx',
    'src/admin/videos/VideoList.tsx',
    'src/components/HomeOverview.tsx',
    'src/components/VideoLibraryView.tsx',
  ];
  for (const rel of noAutoFallbackFiles) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.ok(
      !content.includes('images.unsplash.com'),
      `${rel} must not contain automatic Unsplash fallback URLs`
    );
    assert.ok(
      !content.includes('/sanstha-building-art.jpg'),
      `${rel} must not use /sanstha-building-art.jpg as an automatic video fallback`
    );
  }
});
