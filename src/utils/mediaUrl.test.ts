import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getMediaBaseUrl, resolveMediaUrl } from './mediaUrl.ts';
import { resolveVideoUrl } from './youtube.ts';

const projectRoot = path.resolve(import.meta.dirname, '../..');

test('mediaUrl: getMediaBaseUrl preserves same-origin cPanel/local proxy and resolves cross-origin Vercel API hosts', () => {
  // Same-origin (Vite dev proxy & cPanel production default)
  assert.equal(getMediaBaseUrl('/backend-php-mysql/api', ''), '');
  assert.equal(getMediaBaseUrl('/api', ''), '');
  assert.equal(getMediaBaseUrl('', ''), '');

  // Cross-origin Vercel preview configurations
  assert.equal(
    getMediaBaseUrl('https://cms.shrikrushnasanstha.org/backend-php-mysql/api', ''),
    'https://cms.shrikrushnasanstha.org'
  );
  assert.equal(
    getMediaBaseUrl('https://example.org/sanstha/backend-php-mysql/api/', ''),
    'https://example.org/sanstha'
  );
  assert.equal(
    getMediaBaseUrl('https://api.shrikrushnasanstha.org/api', ''),
    'https://api.shrikrushnasanstha.org'
  );

  // Explicit VITE_MEDIA_BASE_URL override
  assert.equal(
    getMediaBaseUrl(
      'https://api.shrikrushnasanstha.org/backend-php-mysql/api',
      'https://cdn.shrikrushnasanstha.org/'
    ),
    'https://cdn.shrikrushnasanstha.org'
  );
  assert.equal(
    getMediaBaseUrl(
      '/backend-php-mysql/api',
      'https://media.shrikrushnasanstha.org/backend-php-mysql/uploads/'
    ),
    'https://media.shrikrushnasanstha.org'
  );
});

test('mediaUrl: resolveMediaUrl resolves relative upload paths cleanly across same-origin and cross-origin deployments', () => {
  const sameOriginBase = '/backend-php-mysql/api';
  const vercelRemoteBase = 'https://cms.shrikrushnasanstha.org/backend-php-mysql/api';
  const subpathRemoteBase = 'https://staging.example.org/client-a/backend-php-mysql/api';

  // Empty / null / hash values
  assert.equal(resolveMediaUrl(undefined, vercelRemoteBase, ''), '');
  assert.equal(resolveMediaUrl(null, vercelRemoteBase, ''), '');
  assert.equal(resolveMediaUrl('', vercelRemoteBase, ''), '');
  assert.equal(resolveMediaUrl('#', vercelRemoteBase, ''), '');

  // Same-origin normalization (cPanel & local dev proxy)
  assert.equal(
    resolveMediaUrl('/backend-php-mysql/uploads/officials/off_1.jpg', sameOriginBase, ''),
    '/backend-php-mysql/uploads/officials/off_1.jpg'
  );
  assert.equal(
    resolveMediaUrl('/uploads/gallery/img_2.webp', sameOriginBase, ''),
    '/backend-php-mysql/uploads/gallery/img_2.webp'
  );
  assert.equal(
    resolveMediaUrl('uploads/reports/annual_2026.pdf', sameOriginBase, ''),
    '/backend-php-mysql/uploads/reports/annual_2026.pdf'
  );

  // Vercel cross-origin resolution (preserves fragments like #t=0.1 and queries)
  assert.equal(
    resolveMediaUrl('/backend-php-mysql/uploads/officials/off_1.jpg', vercelRemoteBase, ''),
    'https://cms.shrikrushnasanstha.org/backend-php-mysql/uploads/officials/off_1.jpg'
  );
  assert.equal(
    resolveMediaUrl('/uploads/gallery/img_2.webp', vercelRemoteBase, ''),
    'https://cms.shrikrushnasanstha.org/backend-php-mysql/uploads/gallery/img_2.webp'
  );
  assert.equal(
    resolveMediaUrl('uploads/reports/annual_2026.pdf', vercelRemoteBase, ''),
    'https://cms.shrikrushnasanstha.org/backend-php-mysql/uploads/reports/annual_2026.pdf'
  );
  assert.equal(
    resolveMediaUrl('/backend-php-mysql/uploads/videos/clip.mp4#t=0.1', vercelRemoteBase, ''),
    'https://cms.shrikrushnasanstha.org/backend-php-mysql/uploads/videos/clip.mp4#t=0.1'
  );
  assert.equal(
    resolveMediaUrl('http://127.0.0.1:8088/uploads/events/evt_1.jpg', vercelRemoteBase, ''),
    'https://cms.shrikrushnasanstha.org/backend-php-mysql/uploads/events/evt_1.jpg'
  );
  assert.equal(
    resolveMediaUrl('/backend-php-mysql/uploads/schemes/s1.png', subpathRemoteBase, ''),
    'https://staging.example.org/client-a/backend-php-mysql/uploads/schemes/s1.png'
  );

  // Static frontend public/ assets MUST stay on frontend origin even when cross-origin API is active
  for (const staticAsset of [
    '/hero-village-bg.jpg',
    '/logo-symbol.png',
    '/sanstha-building.jpg',
    '/about-landscape.jpg',
  ]) {
    assert.equal(resolveMediaUrl(staticAsset, vercelRemoteBase, ''), staticAsset);
  }

  // External HTTPS URLs, data/blob URLs, and protocol-relative strings are preserved without double-prefixing
  assert.equal(
    resolveMediaUrl('https://cdn.example.org/uploads/gallery/photo1.jpg', vercelRemoteBase, ''),
    'https://cdn.example.org/uploads/gallery/photo1.jpg'
  );
  assert.equal(
    resolveMediaUrl('data:image/png;base64,AAAA', vercelRemoteBase, ''),
    'data:image/png;base64,AAAA'
  );
  assert.equal(
    resolveMediaUrl('blob:https://app.vercel.app/1234', vercelRemoteBase, ''),
    'blob:https://app.vercel.app/1234'
  );
  assert.equal(
    resolveMediaUrl('//evil.example/uploads/x.jpg', vercelRemoteBase, ''),
    '//evil.example/uploads/x.jpg'
  );
});

test('mediaUrl: resolveVideoUrl resolves uploaded MP4 paths cross-origin while preserving defaults & YouTube/direct links', () => {
  const validHash = '0123456789abcdef0123456789abcdef';
  const vercelRemoteBase = 'https://cms.shrikrushnasanstha.org/backend-php-mysql/api';

  // Default same-origin behavior
  assert.equal(
    resolveVideoUrl(`/uploads/videos/${validHash}.mp4`),
    `/backend-php-mysql/uploads/videos/${validHash}.mp4`
  );

  // Cross-origin Vercel behavior
  assert.equal(
    resolveVideoUrl(`/backend-php-mysql/uploads/videos/${validHash}.mp4`, vercelRemoteBase, ''),
    `https://cms.shrikrushnasanstha.org/backend-php-mysql/uploads/videos/${validHash}.mp4`
  );
  assert.equal(
    resolveVideoUrl(`uploads/videos/${validHash}.mp4`, vercelRemoteBase, ''),
    `https://cms.shrikrushnasanstha.org/backend-php-mysql/uploads/videos/${validHash}.mp4`
  );

  // External direct video remains untouched
  assert.equal(
    resolveVideoUrl('https://cdn.example.com/videos/community-work.mp4', vercelRemoteBase, ''),
    'https://cdn.example.com/videos/community-work.mp4'
  );
});

test('mediaUrl (Static): Public views, shared sliders, report downloads, and admin previews resolve media URLs', () => {
  const filesExpectingResolver = [
    'src/components/ImageSlider.tsx',
    'src/components/HomeOverview.tsx',
    'src/components/AboutView.tsx',
    'src/components/GalleryView.tsx',
    'src/components/InitiativesView.tsx',
    'src/components/LightboxModal.tsx',
    'src/components/OfficialsView.tsx',
    'src/components/SchemesView.tsx',
    'src/components/VideoLibraryView.tsx',
    'src/components/WorkTimelineView.tsx',
    'src/features/reports/useReportsFilters.ts',
    'src/admin/media/MediaCard.tsx',
    'src/admin/reports/ReportsForm.tsx',
    'src/admin/reports/ReportsList.tsx',
    'src/admin/videos/VideoPreviewModal.tsx',
    'src/admin/gallery/GalleryPhotoGrid.tsx',
    'src/admin/officials/OfficialsPhotoField.tsx',
  ];

  for (const relPath of filesExpectingResolver) {
    const content = fs.readFileSync(path.join(projectRoot, relPath), 'utf8');
    assert.ok(
      content.includes('resolveMediaUrl(') || content.includes('resolveVideoUrl('),
      `${relPath} must use resolveMediaUrl() or resolveVideoUrl() for upload rendering`
    );
  }
});
