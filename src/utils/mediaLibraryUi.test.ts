import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAX_MEDIA_RAW_IMAGE_BYTES,
  formatFileSize,
  validateMediaSelectionSize,
} from '../admin/media/mediaUtils.ts';
import {
  MAX_PDF_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from '../admin/shared/constants.ts';

test('validateMediaSelectionSize permits compressible raw images up to 15 MB and rejects >15 MB', () => {
  assert.equal(
    validateMediaSelectionSize({ name: 'camera.jpg', type: 'image/jpeg', size: 6 * 1024 * 1024 }, 'mr'),
    null
  );
  assert.equal(
    validateMediaSelectionSize({ name: 'raw-limit.png', type: 'image/png', size: MAX_MEDIA_RAW_IMAGE_BYTES }, 'en'),
    null
  );

  const errMr = validateMediaSelectionSize(
    { name: 'too-big.jpg', type: 'image/jpeg', size: MAX_MEDIA_RAW_IMAGE_BYTES + 1 },
    'mr'
  );
  const errEn = validateMediaSelectionSize(
    { name: 'too-big.jpg', type: 'image/jpeg', size: MAX_MEDIA_RAW_IMAGE_BYTES + 1 },
    'en'
  );
  assert.ok(errMr && errMr.includes('१५ MB'));
  assert.ok(errEn && errEn.includes('15 MB'));
});

test('validateMediaSelectionSize enforces PDF limits and MP4 video limits (both MIME and .mp4 extension)', () => {
  assert.equal(
    validateMediaSelectionSize({ name: 'annual.pdf', type: 'application/pdf', size: MAX_PDF_SIZE_BYTES }, 'en'),
    null
  );
  assert.ok(
    validateMediaSelectionSize({ name: 'annual.pdf', type: 'application/pdf', size: MAX_PDF_SIZE_BYTES + 1 }, 'en')
  );

  // Video by MIME
  assert.equal(
    validateMediaSelectionSize({ name: 'clip.mp4', type: 'video/mp4', size: MAX_VIDEO_SIZE_BYTES }, 'mr'),
    null
  );
  assert.ok(
    validateMediaSelectionSize({ name: 'clip.mp4', type: 'video/mp4', size: MAX_VIDEO_SIZE_BYTES + 1 }, 'mr')
  );

  // Video by filename extension when browser omits MIME
  assert.equal(
    validateMediaSelectionSize({ name: 'FIELD_CLIP.MP4', type: '', size: 20 * 1024 * 1024 }, 'en'),
    null
  );
  const tooLargeVideoEn = validateMediaSelectionSize(
    { name: 'FIELD_CLIP.MP4', type: '', size: MAX_VIDEO_SIZE_BYTES + 10 },
    'en'
  );
  assert.ok(tooLargeVideoEn && tooLargeVideoEn.toLowerCase().includes('video'));
});

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(undefined), '0 B');
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(1536), '1.5 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.00 MB');
});

test('Media Library distinguishes API load errors from empty states, accepts video/mp4, and keeps page size 24', () => {
  const projectRoot = process.cwd();
  const hookSource = fs.readFileSync(path.join(projectRoot, 'src/admin/media/useMediaLibrary.ts'), 'utf8');
  const headerSource = fs.readFileSync(path.join(projectRoot, 'src/admin/media/MediaHeader.tsx'), 'utf8');
  const tabSource = fs.readFileSync(path.join(projectRoot, 'src/admin/media/MediaLibraryTab.tsx'), 'utf8');

  assert.match(hookSource, /export const MEDIA_PAGE_SIZE = 24;/);
  assert.match(hookSource, /setLoadError\(/);
  assert.match(headerSource, /accept="[^"]*video\/mp4,\.mp4"/i);
  assert.match(headerSource, /loadError \? '—'/);
  assert.match(tabSource, /loadError/);
  assert.match(tabSource, /totalPages/);
  assert.match(tabSource, /paginatedFiles/);
});
