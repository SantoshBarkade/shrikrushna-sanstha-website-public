import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { ApiClient, SESSION_AUTH_KEY, shouldRetryUpload, uploadVideo } from '../api/index.ts';
import { mapUploadError, formatUploadErrorMessage } from '../api/uploadErrors.ts';
import {
  prepareImageForUpload,
  validateUploadFileBeforeRequest,
} from '../admin/shared/imagePrep.ts';
import { MAX_IMAGE_SIZE_BYTES, MAX_PDF_SIZE_BYTES } from '../admin/shared/constants.ts';
import {
  MAX_MEDIA_RAW_IMAGE_BYTES,
  validateMediaSelectionSize,
  uploadMediaAsset,
} from '../admin/media/mediaUtils.ts';
import {
  UploadQueueCoordinator,
  executeUploadQueue,
} from '../admin/shared/uploadQueue.ts';
import type { FileQueueItem } from '../admin/shared/MultiFileUploadQueue.tsx';
import { LatestContentRequestGuard } from '../context/contentRefreshGuard.ts';
import {
  applyCoverUrlInput,
  resolveCoverImageForSave,
} from '../admin/shared/coverImageState.ts';
import { mapPageSectionToDb } from '../mappers/pages-sections.ts';
import { mapPublicContentPayload } from '../mappers/public-content.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

if (typeof globalThis.sessionStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).sessionStorage = {
    getItem: (k: string) => store.get(k) || null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  };
}

const VALID_TOKEN = 'a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0';

// ============================================================================
// P0-1: UPLOAD RELIABILITY, ERROR STATUS PROPAGATION, RETRIES & FORMAT VALIDATION
// ============================================================================

test('P0-1 Upload: HTTP 500 with empty body preserves status 500, does NOT retry, and does NOT map to connection error', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const file = new File(['fake-image-bytes'], 'photo.jpg', { type: 'image/jpeg' });
  const originalFetch = globalThis.fetch;
  let attempts = 0;

  try {
    globalThis.fetch = async () => {
      attempts++;
      return new Response('', { status: 500 });
    };

    let caughtErr: any = null;
    try {
      await ApiClient.uploadImage(file);
    } catch (err) {
      caughtErr = err;
    }

    assert.ok(caughtErr, 'Should throw error on HTTP 500');
    assert.equal(attempts, 1, 'HTTP 500 must NOT trigger automatic duplicate upload retries');
    assert.equal(caughtErr.status, 500, 'HTTP status 500 must be preserved on thrown Error');

    const mapped = mapUploadError(caughtErr);
    assert.equal(mapped.code, 'SERVER_ERROR', 'Empty HTTP 500 must map to SERVER_ERROR, not NETWORK_TIMEOUT');
    assert.ok(!mapped.messageEn.toLowerCase().includes('connection was lost'));
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('P0-1 Upload: HTTP 413 and network drop do NOT auto-retry blindly', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const file = new File(['fake-image-bytes'], 'large.jpg', { type: 'image/jpeg' });
  const originalFetch = globalThis.fetch;

  try {
    let attempts413 = 0;
    globalThis.fetch = async () => {
      attempts413++;
      return new Response(JSON.stringify({ status: 'error', success: false, message: 'Too large' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    let err413: any = null;
    try {
      await ApiClient.uploadImage(file);
    } catch (e) {
      err413 = e;
    }
    assert.equal(attempts413, 1);
    assert.equal(err413?.status, 413);
    assert.equal(mapUploadError(err413).code, 'FILE_TOO_LARGE');

    let attemptsNet = 0;
    globalThis.fetch = async () => {
      attemptsNet++;
      throw new TypeError('Failed to fetch');
    };

    let errNet: any = null;
    try {
      await ApiClient.uploadImage(file);
    } catch (e) {
      errNet = e;
    }
    assert.equal(attemptsNet, 1, 'Raw network drop must NOT blind-retry and risk duplicate server writes');
    assert.equal(mapUploadError(errNet).code, 'NETWORK_TIMEOUT');
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('P0-1 Upload: transient HTTP 503 retries once and succeeds without exceeding 2 attempts', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const file = new File(['fake-image-bytes'], 'retry.jpg', { type: 'image/jpeg' });
  const originalFetch = globalThis.fetch;
  let attempts = 0;

  try {
    globalThis.fetch = async () => {
      attempts++;
      if (attempts === 1) {
        return new Response(JSON.stringify({ status: 'error', message: 'Busy' }), { status: 503 });
      }
      return new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          url: '/backend-php-mysql/uploads/officials/off_retried.jpg',
          filename: 'off_retried.jpg',
        }),
        { status: 201 }
      );
    };

    const res = await ApiClient.uploadImage(file);
    assert.equal(attempts, 2, 'Transient 503 should retry exactly once and recover');
    assert.equal(res.url, '/backend-php-mysql/uploads/officials/off_retried.jpg');
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('P0-1 Format validation: SVG, HEIC, empty, unsupported ext, and oversize files fail before network', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const originalFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = async () => {
    networkCalls++;
    return new Response('{}', { status: 201 });
  };

  try {
    // SVG extension
    const svgFile = new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], 'logo.svg', {
      type: 'image/svg+xml',
    });
    await assert.rejects(() => ApiClient.uploadImage(svgFile), (err: any) => {
      assert.equal(err.code, 'UNSUPPORTED_SVG');
      assert.equal(err.status, 415);
      assert.ok(formatUploadErrorMessage(err, 'en').includes('SVG'));
      return true;
    });

    // SVGZ extension with gzip-signature payload (\x1f\x8b)
    const svgzGzipBytes = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00]);
    const svgzFile = new File([svgzGzipBytes], 'vector.svgz', {
      type: 'image/svg+xml',
    });
    await assert.rejects(() => ApiClient.uploadImage(svgzFile), (err: any) => {
      assert.equal(err.code, 'UNSUPPORTED_SVG');
      assert.equal(err.status, 415);
      assert.ok(formatUploadErrorMessage(err, 'en').includes('SVG'));
      return true;
    });
    const svgzGzipMimeFile = new File([svgzGzipBytes], 'compressed.SVGZ', {
      type: 'application/gzip',
    });
    await assert.rejects(() => ApiClient.uploadImage(svgzGzipMimeFile), (err: any) => {
      assert.equal(err.code, 'UNSUPPORTED_SVG');
      assert.equal(err.status, 415);
      return true;
    });

    // Disguised SVG payload inside .jpg
    const disguisedSvg = new File(['<svg width="10" height="10"></svg>'], 'fake.jpg', {
      type: 'image/jpeg',
    });
    await assert.rejects(() => ApiClient.uploadImage(disguisedSvg), (err: any) => {
      assert.equal(err.code, 'UNSUPPORTED_SVG');
      return true;
    });

    // Empty file
    const emptyFile = new File([], 'empty.jpg', { type: 'image/jpeg' });
    await assert.rejects(() => ApiClient.uploadImage(emptyFile), (err: any) => {
      assert.equal(err.code, 'EMPTY_FILE');
      assert.equal(err.status, 400);
      return true;
    });

    // Oversized raster (> 5MB) mocked by size descriptor
    const bigMockFile: any = { name: 'huge.jpg', size: MAX_IMAGE_SIZE_BYTES + 1, type: 'image/jpeg' };
    await assert.rejects(() => ApiClient.uploadImage(bigMockFile), (err: any) => {
      assert.equal(err.code, 'FILE_TOO_LARGE');
      assert.equal(err.status, 413);
      return true;
    });

    // PDF rejected on image-only folder, allowed on reports/schemes/general up to 15MB
    const validPdf: any = { name: 'annual.pdf', size: MAX_PDF_SIZE_BYTES - 1024, type: 'application/pdf' };
    await assert.rejects(() => validateUploadFileBeforeRequest(validPdf, 'image'), (err: any) => {
      assert.equal(err.code, 'UNSUPPORTED_FORMAT');
      return true;
    });
    await validateUploadFileBeforeRequest(validPdf, 'image-or-pdf');

    // GIF allowed and bypassed without canvas flattening
    const gifFile = new File(['GIF89a123456'], 'anim.gif', { type: 'image/gif' });
    const preppedGif = await prepareImageForUpload(gifFile);
    assert.equal(preppedGif, gifFile);

    assert.equal(networkCalls, 0, 'Pre-upload client validation must prevent wasted network uploads');
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('P0-1 Backend PHP runtime check: UploadHelper and Validate enforce GIF/folders/SVG/PDF security', () => {
  const phpPath = 'C:\\tools\\php8.4\\php.exe';
  const uploadHelperPath = path.join(projectRoot, 'backend-php-mysql/src/UploadHelper.php').replace(/\\/g, '/');
  const validatePath = path.join(projectRoot, 'backend-php-mysql/src/Validate.php').replace(/\\/g, '/');

  const script = `
    require '${uploadHelperPath}';
    require '${validatePath}';
    echo json_encode([
      'gifAllowed' => in_array('gif', UploadHelper::ALLOWED_IMAGE_EXTS, true),
      'videosFolder' => isset(UploadHelper::FOLDERS_CONFIG['videos']),
      'generalFolder' => isset(UploadHelper::FOLDERS_CONFIG['general']),
      'pdfReportValid' => Validate::pdfUrl('/backend-php-mysql/uploads/reports/rep_abc.pdf'),
      'pdfPagesValid' => Validate::pdfUrl('/backend-php-mysql/uploads/pages/med_abc.pdf'),
      'pdfTraversalInvalid' => Validate::pdfUrl('../secret/test.pdf'),
      'pdfScriptInvalid' => Validate::pdfUrl('vbscript:msgbox(1)'),
      'thumbVideoValid' => Validate::thumbnailUrl('/backend-php-mysql/uploads/videos/vid_abc123.jpg'),
      'thumbDataInvalid' => Validate::thumbnailUrl('data:image/jpeg;base64,AAAA'),
      'thumbSvgzInvalid' => Validate::thumbnailUrl('https://example.org/vector.svgz'),
      'imageSvgzRelativeInvalid' => Validate::imageUrl('uploads/gallery/vector.svgz'),
    ]);
  `;

  const out = JSON.parse(execFileSync(phpPath, ['-r', script], { encoding: 'utf8' }));
  assert.equal(out.gifAllowed, true);
  assert.equal(out.videosFolder, true);
  assert.equal(out.generalFolder, true);
  assert.equal(out.pdfReportValid, true);
  assert.equal(out.pdfPagesValid, true);
  assert.equal(out.pdfTraversalInvalid, false);
  assert.equal(out.pdfScriptInvalid, false);
  assert.equal(out.thumbVideoValid, true);
  assert.equal(out.thumbDataInvalid, false);
  assert.equal(out.thumbSvgzInvalid, false);
  assert.equal(out.imageSvgzRelativeInvalid, false);

  const uploadHelperSrc = fs.readFileSync(
    path.join(projectRoot, 'backend-php-mysql/src/UploadHelper.php'),
    'utf8'
  );
  assert.match(uploadHelperSrc, /in_array\(\$rawExt,\s*\['svg',\s*'svgz'\],\s*true\)/);
  assert.match(uploadHelperSrc, /'UNSUPPORTED_SVG'/);
});

test('P3-01 Part A: uploads/.htaccess denies .svg and .svgz while permitting supported media formats', () => {
  const uploadsHtaccess = fs.readFileSync(
    path.join(projectRoot, 'backend-php-mysql/uploads/.htaccess'),
    'utf8'
  );
  const denyMatch = uploadsHtaccess.match(/<FilesMatch\s+"([^"]+)">[\s\S]*?Require all denied/);
  assert.ok(denyMatch, 'uploads/.htaccess must contain a <FilesMatch> deny rule');
  const rawPattern = denyMatch[1];
  assert.ok(rawPattern.startsWith('(?i)'), 'Deny <FilesMatch> pattern must remain case-insensitive');
  const denyRegex = new RegExp(rawPattern.slice(4), 'i');

  for (const deniedFile of ['evil.svg', 'evil.SVG', 'compressed.svgz', 'compressed.SVGZ', 'shell.php', 'index.html']) {
    assert.ok(denyRegex.test(deniedFile), `uploads/.htaccess deny rule must match ${deniedFile}`);
  }
  for (const allowedFile of ['photo.jpg', 'image.jpeg', 'graphic.png', 'pic.webp', 'anim.gif', 'clip.mp4', 'doc.pdf']) {
    assert.equal(denyRegex.test(allowedFile), false, `uploads/.htaccess deny rule must not block ${allowedFile}`);
  }
});

test('P0-1 Static integration checks: CMS forms use real backend uploads, safe URL validation, retry locks, and error toast variants', () => {
  const newsForm = fs.readFileSync(path.join(projectRoot, 'src/admin/news/NewsForm.tsx'), 'utf8');
  assert.match(newsForm, /ApiClient\.uploadImage\(/);
  assert.match(newsForm, /'announcements'/);

  const initFields = fs.readFileSync(path.join(projectRoot, 'src/admin/initiatives/InitiativesImageFields.tsx'), 'utf8');
  assert.doesNotMatch(initFields, /readAndCompressImage/);
  assert.match(initFields, /MultiFileUploadQueue/);
  assert.match(initFields, /'initiatives'/);

  const initTab = fs.readFileSync(path.join(projectRoot, 'src/admin/initiatives/InitiativesTab.tsx'), 'utf8');
  const adminValidation = fs.readFileSync(path.join(projectRoot, 'src/utils/adminValidation.ts'), 'utf8');
  assert.match(initTab, /validateImageSourceUrl\(/);

  const videoForm = fs.readFileSync(path.join(projectRoot, 'src/admin/videos/VideoForm.tsx'), 'utf8');
  assert.doesNotMatch(videoForm, /readAndCompressImage/);
  assert.match(videoForm, /ApiClient\.uploadImage\(/);
  assert.match(videoForm, /'videos'/);

  const videosTab = fs.readFileSync(path.join(projectRoot, 'src/admin/videos/VideosTab.tsx'), 'utf8');
  assert.match(videosTab, /validateImageSourceUrl\(/);
  assert.match(adminValidation, /backend-php-mysql/);
  assert.match(adminValidation, /isValidPublicHostname/);

  const uploadPhp = fs.readFileSync(path.join(projectRoot, 'backend-php-mysql/api/upload.php'), 'utf8');
  assert.match(uploadPhp, /!isset\(\$_FILES\['image'\]\)\s*&&\s*!isset\(\$_FILES\['images'\]\)/);

  const schemesForm = fs.readFileSync(path.join(projectRoot, 'src/admin/schemes/SchemesForm.tsx'), 'utf8');
  assert.doesNotMatch(schemesForm, /type="url"\s+value=\{schemeCoverUrl\}/);

  const eventsCover = fs.readFileSync(path.join(projectRoot, 'src/admin/events/EventsCoverField.tsx'), 'utf8');
  assert.match(eventsCover, /'events'/);

  const queueComp = fs.readFileSync(path.join(projectRoot, 'src/admin/shared/MultiFileUploadQueue.tsx'), 'utf8');
  assert.match(queueComp, /disabled=\{isUploading\}/);

  const usePhotos = fs.readFileSync(path.join(projectRoot, 'src/admin/gallery/useGalleryPhotos.ts'), 'utf8');
  assert.match(usePhotos, /UploadQueueCoordinator/);
  assert.match(usePhotos, /executeUploadQueue/);
  assert.match(usePhotos, /cancelRun\(\)/);

  const eventsPhotos = fs.readFileSync(path.join(projectRoot, 'src/admin/events/EventsPhotosField.tsx'), 'utf8');
  assert.match(eventsPhotos, /UploadQueueCoordinator/);
  assert.match(eventsPhotos, /executeUploadQueue/);

  const initQueueFields = fs.readFileSync(path.join(projectRoot, 'src/admin/initiatives/InitiativesImageFields.tsx'), 'utf8');
  assert.match(initQueueFields, /UploadQueueCoordinator/);
  assert.match(initQueueFields, /executeUploadQueue/);

  const adminToast = fs.readFileSync(path.join(projectRoot, 'src/admin/shell/AdminToast.tsx'), 'utf8');
  assert.match(adminToast, /variant\s*=\s*'success'/);
  assert.match(adminToast, /bg-\[#8F3426\]/);
});

// ============================================================================
// P0-2: CMS DATA PRESERVATION (SPARSE PAGE_SECTIONS PUT)
// ============================================================================

test('P0-2 Sparse PUT mapping: omitted fields stay undefined while explicit clears and zero order are sent', () => {
  // 1. Toggle publish status only -> must NOT wipe subtitle, image_url, alt, or display_order
  const publishOnly = mapPageSectionToDb({ isPublished: false });
  assert.deepEqual(publishOnly, { is_published: 0 });
  assert.equal('image_url' in publishOnly, false);
  assert.equal('subtitle_mr' in publishOnly, false);
  assert.equal('display_order' in publishOnly, false);

  // 2. Partial homepage text update (hero/identity/mission) -> must NOT wipe image_url or display_order
  const textOnly = mapPageSectionToDb({
    titleMr: 'मुख्य शीर्षक',
    titleEn: 'Main Title',
    contentMr: 'मजकूर',
    isPublished: true,
  });
  assert.deepEqual(textOnly, {
    title_mr: 'मुख्य शीर्षक',
    title_en: 'Main Title',
    content_mr: 'मजकूर',
    is_published: 1,
  });
  assert.equal('image_url' in textOnly, false);
  assert.equal('display_order' in textOnly, false);

  // 3. Explicit empty values & displayOrder: 0 ARE included so fields can be cleared intentionally
  const explicitClear = mapPageSectionToDb({
    subtitleMr: '',
    subtitleEn: null as any,
    imageUrl: '',
    displayOrder: 0,
  });
  assert.deepEqual(explicitClear, {
    subtitle_mr: '',
    subtitle_en: null,
    image_url: '',
    display_order: 0,
  });

  // Static checks on mission & custom section callers
  const missionSrc = fs.readFileSync(path.join(projectRoot, 'src/admin/home-page/HomeMissionSection.tsx'), 'utf8');
  const updateBlock = missionSrc.slice(missionSrc.indexOf('await updatePageSection'), missionSrc.indexOf('await addPageSection'));
  assert.doesNotMatch(updateBlock, /subtitleMr:/);

  const customSrc = fs.readFileSync(path.join(projectRoot, 'src/admin/home-page/HomeCustomSections.tsx'), 'utf8');
  const customUpdateBlock = customSrc.slice(customSrc.indexOf('await updatePageSection'), customSrc.indexOf('} else {'));
  assert.match(customUpdateBlock, /imageUrl:\s*customImageUrl\.trim\(\),/);
});

// ============================================================================
// P0-3: ADMIN PREVIEW DRAFTS & BILINGUAL PRESERVATION
// ============================================================================

test('P0-3 Admin Preview: AdminShell requests adminPreview:true on auth and resets on logout', () => {
  const adminShell = fs.readFileSync(path.join(projectRoot, 'src/admin/AdminShell.tsx'), 'utf8');
  assert.match(adminShell, /refreshContent\(\{\s*adminPreview:\s*true\s*\}\)/);
  assert.match(adminShell, /refreshContent\(\{\s*adminPreview:\s*false\s*\}\)/);
});

test('P0-3 Bilingual preservation: mapPublicContentPayload with isAdminPreview=true preserves drafts and keeps empty English fields empty', () => {
  const adminPayload = {
    status: 'success',
    success: true,
    isAdminPreview: true,
    data: {
      announcements: [{
        id: 'ann-draft',
        title_mr: 'ड्राफ्ट बातमी',
        title_en: '',
        summary_mr: 'सारांश',
        summary_en: '',
        content_mr: 'मजकूर',
        content_en: '',
        published: 0,
      }],
      events: [{
        id: 'evt-draft',
        title_mr: 'ड्राफ्ट कार्यक्रम',
        title_en: '',
        venue_mr: 'नादरपूर',
        venue_en: 'Nadarpur',
        summary_mr: 'सारांश',
        summary_en: '',
        description_mr: 'वर्णन',
        description_en: '',
        published: 0,
      }],
      pageSections: [{
        id: 99,
        page_slug: 'home',
        section_key: 'mission',
        title_mr: 'ध्येय',
        title_en: '',
        subtitle_mr: 'उपशीर्षक',
        subtitle_en: '',
        content_mr: 'सामग्री',
        content_en: '',
        is_published: 0,
      }],
      siteSettings: [{
        key_name: 'hero_badge',
        value_mr: 'नोंदणीकृत',
        value_en: '',
      }],
    },
  };

  const mapped = mapPublicContentPayload(adminPayload);
  assert.equal(mapped.isAdminPreview, true);

  // Draft visibility retained
  assert.equal(mapped.sansthaState.announcements?.length, 1);
  assert.equal(mapped.sansthaState.announcements?.[0].published, false);
  assert.equal(mapped.sansthaState.events?.length, 1);
  assert.equal(mapped.sansthaState.events?.[0].published, false);
  assert.equal(mapped.pageSections?.length, 1);
  assert.equal(mapped.pageSections?.[0].isPublished, false);

  // Marathi fallback MUST NOT overwrite empty English fields (or existing English fields)
  assert.equal(mapped.sansthaState.announcements?.[0].titleEn, '');
  assert.equal(mapped.sansthaState.announcements?.[0].summaryEn, '');
  assert.equal(mapped.sansthaState.events?.[0].titleEn, '');
  assert.equal(mapped.sansthaState.events?.[0].venueEn, 'Nadarpur');
  assert.equal(mapped.pageSections?.[0].titleEn, '');
  assert.equal(mapped.pageSections?.[0].subtitleEn, undefined);
  assert.equal(mapped.siteSettings.hero_badge.en, '');
});

// ============================================================================
// P0 REVIEW FOLLOW-UP BEHAVIORAL REGRESSION TESTS
// ============================================================================

test('Fix 1 Video error: UNSUPPORTED_VIDEO / HTTP 415 shows MP4-specific error without image format message', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const badVideo = new File(['not-an-mp4-container'], 'broken.mp4', { type: 'video/mp4' });
  const originalFetch = globalThis.fetch;

  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          status: 'error',
          success: false,
          code: 'UNSUPPORTED_VIDEO',
          message: 'अवैध MP4 व्हिडिओ फाईल. (Invalid MP4 container)',
        }),
        { status: 415, headers: { 'Content-Type': 'application/json' } }
      );

    let caughtErr: any = null;
    try {
      await uploadVideo(badVideo);
    } catch (err) {
      caughtErr = err;
    }

    assert.ok(caughtErr);
    assert.equal(caughtErr.status, 415);
    assert.equal(caughtErr.code, 'UNSUPPORTED_VIDEO');

    const mapped = mapUploadError(caughtErr);
    assert.equal(mapped.code, 'UNSUPPORTED_VIDEO');
    assert.ok(mapped.messageEn.includes('.mp4'));
    assert.ok(mapped.messageMr.includes('.mp4'));
    assert.ok(!mapped.messageEn.includes('JPG'));

    const formattedEn = formatUploadErrorMessage(caughtErr, 'en');
    assert.ok(formattedEn.toLowerCase().includes('video'));
    assert.ok(!formattedEn.includes('PNG'));

    // Message-based 415 video inference without explicit code
    const heuristicMapped = mapUploadError({
      status: 415,
      message: 'Unsupported video container: expected video/mp4 (.mp4)',
    });
    assert.equal(heuristicMapped.code, 'UNSUPPORTED_VIDEO');

    // Generic image 415 must STILL map to UNSUPPORTED_FORMAT
    const imageMapped = mapUploadError({
      status: 415,
      code: 'UNSUPPORTED_FORMAT',
      message: 'Unsupported image format',
    });
    assert.equal(imageMapped.code, 'UNSUPPORTED_FORMAT');
    assert.ok(imageMapped.messageEn.includes('JPG, PNG, WebP, or GIF'));
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('Fix 2 Media Library compression: allows compressible 5-15 MB images, enforces >15 MB raw cap, post-compression 5 MB cap, and 15 MB PDF cap', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const originalFetch = globalThis.fetch;
  const originalWindow = (globalThis as any).window;
  const originalDocument = (globalThis as any).document;
  const originalCreateImageBitmap = (globalThis as any).createImageBitmap;
  const originalFile = globalThis.File;

  // Test pre-compression raw limit helper directly
  assert.equal(
    validateMediaSelectionSize({ name: 'camera.jpg', type: 'image/jpeg', size: 10 * 1024 * 1024 }, 'en'),
    null
  );
  assert.ok(
    validateMediaSelectionSize(
      { name: 'huge.jpg', type: 'image/jpeg', size: MAX_MEDIA_RAW_IMAGE_BYTES + 1 },
      'en'
    )?.includes('15 MB')
  );
  assert.equal(
    validateMediaSelectionSize({ name: 'doc.pdf', type: 'application/pdf', size: MAX_PDF_SIZE_BYTES }, 'en'),
    null
  );
  assert.ok(
    validateMediaSelectionSize(
      { name: 'too-big.pdf', type: 'application/pdf', size: MAX_PDF_SIZE_BYTES + 1 },
      'en'
    )
  );

  let uploadCalls = 0;
  let uploadedSize = 0;
  let canvasTargetSize = 200 * 1024; // 200 KB simulated compressed output

  try {
    // Minimal canvas/browser environment so prepareImageForUpload executes real compression branch
    (globalThis as any).window = {};
    (globalThis as any).document = {
      createElement: (tag: string) => {
        if (tag !== 'canvas') return {};
        return {
          width: 0,
          height: 0,
          getContext: () => ({
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high',
            drawImage: () => {},
            getImageData: () => ({ data: new Uint8ClampedArray([255, 255, 255, 255]) }),
          }),
          toBlob: (cb: (b: Blob | null) => void, type: string) => {
            cb(new Blob([new Uint8Array(canvasTargetSize)], { type: type || 'image/jpeg' }));
          },
        };
      },
    };
    (globalThis as any).createImageBitmap = async () => ({
      width: 4000,
      height: 3000,
      close: () => {},
    });

    globalThis.fetch = async (_url, init) => {
      uploadCalls++;
      const fd = init?.body as FormData;
      const uploaded = fd?.get('image') as File | null;
      uploadedSize = uploaded?.size ?? 0;
      return new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          url: '/backend-php-mysql/uploads/general/compressed.jpg',
          filename: 'compressed.jpg',
        }),
        { status: 201 }
      );
    };

    // 1. Compressible 6 MB camera photo passes 15 MB pre-check, compresses to 200 KB, and uploads cleanly
    const compressibleBytes = new Uint8Array(6 * 1024 * 1024);
    const compressiblePhoto = new originalFile([compressibleBytes], 'camera-6mb.jpg', {
      type: 'image/jpeg',
    });
    const uploaded = await uploadMediaAsset(compressiblePhoto, 'en', undefined, 'general');
    assert.equal(uploadCalls, 1);
    assert.ok(uploadedSize <= MAX_IMAGE_SIZE_BYTES);
    assert.equal(uploaded.url, '/backend-php-mysql/uploads/general/compressed.jpg');

    // 2. If post-compression output STILL exceeds 5 MB, uploadMediaAsset rejects with 413 without fetch
    canvasTargetSize = MAX_IMAGE_SIZE_BYTES + 1024;
    await assert.rejects(
      () => uploadMediaAsset(compressiblePhoto, 'en', undefined, 'general'),
      (err: any) => {
        assert.equal(err.status, 413);
        assert.equal(err.code, 'FILE_TOO_LARGE');
        return true;
      }
    );
    assert.equal(uploadCalls, 1, 'Post-compression >5 MB image must not hit network');

    // 3. Raw image > 15 MB is rejected before compression and never calls fetch
    const over15MbBytes = new Uint8Array(MAX_MEDIA_RAW_IMAGE_BYTES + 1024);
    const oversizedPhoto = new originalFile([over15MbBytes], 'ultra-15mb.jpg', {
      type: 'image/jpeg',
    });
    await assert.rejects(
      () => uploadMediaAsset(oversizedPhoto, 'en', undefined, 'general'),
      (err: any) => {
        assert.equal(err.status, 413);
        assert.equal(err.code, 'FILE_TOO_LARGE');
        return true;
      }
    );
    assert.equal(uploadCalls, 1, 'Raw image >15 MB must fail before compression/network');
  } finally {
    globalThis.fetch = originalFetch;
    (globalThis as any).window = originalWindow;
    (globalThis as any).document = originalDocument;
    (globalThis as any).createImageBitmap = originalCreateImageBitmap;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('Fix 3 Retry safety: 408/502/504/NETWORK_TIMEOUT never auto-retry while 429/503 retry once', async () => {
  // Direct unit checks on shouldRetryUpload
  assert.equal(shouldRetryUpload(new Error('Request Timeout'), 408), false);
  assert.equal(shouldRetryUpload(new Error('Bad Gateway'), 502), false);
  assert.equal(shouldRetryUpload(new Error('Gateway Timeout'), 504), false);
  assert.equal(shouldRetryUpload(new Error('Server Error'), 500), false);
  assert.equal(shouldRetryUpload(Object.assign(new Error('Timed out'), { status: 408, code: 'NETWORK_TIMEOUT' })), false);
  assert.equal(shouldRetryUpload(new Error('Too Many Requests'), 429), true);
  assert.equal(shouldRetryUpload(new Error('Service Unavailable'), 503), true);

  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const originalFetch = globalThis.fetch;
  const file = new File(['photo-bytes'], 'safe-retry.jpg', { type: 'image/jpeg' });

  try {
    // Ambiguous post-upload / gateway failures must NOT auto-retry via ApiClient.uploadImage
    for (const status of [408, 502, 504]) {
      let attempts = 0;
      globalThis.fetch = async () => {
        attempts++;
        return new Response(JSON.stringify({ status: 'error', message: `HTTP ${status}` }), { status });
      };
      await assert.rejects(() => ApiClient.uploadImage(file));
      assert.equal(attempts, 1, `HTTP ${status} must NOT auto-retry without idempotency`);
    }

    // Explicit backpressure 429 retries once and succeeds
    let attempts429 = 0;
    globalThis.fetch = async () => {
      attempts429++;
      if (attempts429 === 1) {
        return new Response(JSON.stringify({ status: 'error', message: 'Rate limited' }), { status: 429 });
      }
      return new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          url: '/backend-php-mysql/uploads/officials/off_429_ok.jpg',
          filename: 'off_429_ok.jpg',
        }),
        { status: 201 }
      );
    };
    const res429 = await ApiClient.uploadImage(file);
    assert.equal(attempts429, 2);
    assert.equal(res429.url, '/backend-php-mysql/uploads/officials/off_429_ok.jpg');
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('Fix 3 Queue coordinator: Cancel followed by immediate Retry ignores late abort rejection from old run', async () => {
  const coordinator = new UploadQueueCoordinator();
  const f1 = new File(['abc'], 'photo1.jpg', { type: 'image/jpeg' });
  let queue: FileQueueItem[] = [
    { id: 'item-1', file: f1, name: 'photo1.jpg', size: f1.size, status: 'waiting', progress: 0 },
  ];
  let isRunningUi = false;
  const successUrls: string[] = [];

  const updateQueue = (updater: (prev: FileQueueItem[]) => FileQueueItem[]) => {
    queue = updater(queue);
  };

  let rejectRun1!: (err: unknown) => void;
  let resolveRun2!: (res: { url: string }) => void;
  let uploadCall = 0;

  const startQueue = (itemsToRun: FileQueueItem[]) =>
    executeUploadQueue({
      coordinator,
      items: itemsToRun,
      uploadFile: (_file, _onProgress, _signal) => {
        uploadCall++;
        if (uploadCall === 1) {
          return new Promise<{ url: string }>((_resolve, reject) => {
            rejectRun1 = reject;
          });
        }
        return new Promise<{ url: string }>((resolve) => {
          resolveRun2 = resolve;
        });
      },
      formatError: (err) => (err instanceof Error ? err.message : String(err)),
      onRunningChange: (v) => {
        isRunningUi = v;
      },
      onQueueUpdate: updateQueue,
      onItemSuccess: (_item, res) => {
        successUrls.push(res.url);
      },
    });

  // 1. Start Run 1
  const run1Promise = startQueue(queue);
  await Promise.resolve();
  assert.equal(coordinator.isRunning(), true);
  assert.equal(isRunningUi, true);
  assert.equal(queue[0].status, 'uploading');

  // 2. Cancel Run 1, then immediately start Retry (Run 2) before Run 1's promise rejects
  coordinator.cancelRun();
  queue = queue.map((it) => ({ ...it, status: 'waiting', progress: 0, error: undefined }));
  const run2Promise = startQueue(queue);
  await Promise.resolve();
  assert.equal(coordinator.isRunning(), true);
  assert.equal(isRunningUi, true);

  // 3. Aborted Run 1 rejects late -> must NOT unlock Run 2 or mark item-1 failed
  rejectRun1(new Error('Aborted late'));
  await run1Promise;
  assert.equal(coordinator.isRunning(), true, 'Late settle from cancelled run must not release newer run lock');
  assert.equal(isRunningUi, true, 'Late settle from cancelled run must not turn off uploading flag');
  assert.equal(queue[0].status, 'uploading');

  // 4. Complete Run 2 cleanly
  resolveRun2({ url: '/backend-php-mysql/uploads/gallery/retried.jpg' });
  await run2Promise;
  assert.equal(coordinator.isRunning(), false);
  assert.equal(isRunningUi, false);
  assert.equal(queue[0].status, 'done');
  assert.deepEqual(successUrls, ['/backend-php-mysql/uploads/gallery/retried.jpg']);
});

test('Fix 4 Admin preview race: slower public refresh never overwrites newer adminPreview refresh, while logout resets drafts', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const originalFetch = globalThis.fetch;
  const guard = new LatestContentRequestGuard();

  let committedPreview: boolean | null = null;
  let committedTitles: string[] = [];
  let committedTitleEn = '';
  let isLoading = false;
  let latestError: string | null = null;

  let resolvePublic!: (res: Response) => void;
  let resolveAdmin!: (res: Response) => void;

  try {
    globalThis.fetch = async (input) => {
      const url = String(input);
      if (url.includes('&admin=1')) {
        return new Promise<Response>((resolve) => {
          resolveAdmin = resolve;
        });
      }
      return new Promise<Response>((resolve) => {
        resolvePublic = resolve;
      });
    };

    const runRefresh = (adminPreview: boolean) =>
      guard.runLatest(
        () => ApiClient.getMappedPublicContent({ adminPreview }),
        {
          onStart: () => {
            isLoading = true;
            latestError = null;
          },
          onSuccess: (res) => {
            committedPreview = res.isAdminPreview;
            committedTitles = (res.sansthaState.announcements || []).map((a) => a.title);
            committedTitleEn = res.sansthaState.announcements?.[0]?.titleEn ?? '';
          },
          onError: (err) => {
            latestError = err instanceof Error ? err.message : 'error';
          },
          onFinishLatest: () => {
            isLoading = false;
          },
        }
      );

    // 1. Start slow initial public refresh, then faster authenticated adminPreview refresh
    const publicPromise = runRefresh(false);
    await Promise.resolve();
    const adminPromise = runRefresh(true);
    await Promise.resolve();

    // 2. Admin preview resolves FIRST
    resolveAdmin(
      new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          isAdminPreview: true,
          data: {
            announcements: [
              { id: 'draft-1', title_mr: 'ड्राफ्ट जाहिरात', title_en: '', published: 0 },
              { id: 'pub-1', title_mr: 'प्रकाशित बातमी', title_en: 'Published News', published: 1 },
            ],
          },
        }),
        { status: 200 }
      )
    );
    const adminCommitted = await adminPromise;
    assert.equal(adminCommitted, true);
    assert.equal(isLoading, false);
    assert.equal(committedPreview, true);
    assert.deepEqual(committedTitles, ['ड्राफ्ट जाहिरात', 'प्रकाशित बातमी']);
    assert.equal(committedTitleEn, '', 'Admin preview must keep missing English title empty');

    // 3. Stale initial public refresh resolves AFTER admin preview -> MUST be ignored
    resolvePublic(
      new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          isAdminPreview: false,
          data: {
            announcements: [
              { id: 'pub-1', title_mr: 'प्रकाशित बातमी', title_en: 'Published News', published: 1 },
            ],
          },
        }),
        { status: 200 }
      )
    );
    const publicCommitted = await publicPromise;
    assert.equal(publicCommitted, false);
    assert.equal(committedPreview, true, 'Stale public response must not clobber admin preview');
    assert.deepEqual(committedTitles, ['ड्राफ्ट जाहिरात', 'प्रकाशित बातमी']);
    assert.equal(latestError, null);

    // 4. Logout triggers a fresh adminPreview:false request -> now latest, so drafts ARE cleared
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    const logoutPromise = runRefresh(false);
    await Promise.resolve();
    resolvePublic(
      new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          isAdminPreview: false,
          data: {
            announcements: [
              { id: 'pub-1', title_mr: 'प्रकाशित बातमी', title_en: 'Published News', published: 1 },
            ],
          },
        }),
        { status: 200 }
      )
    );
    const logoutCommitted = await logoutPromise;
    assert.equal(logoutCommitted, true);
    assert.equal(committedPreview, false);
    assert.deepEqual(committedTitles, ['प्रकाशित बातमी']);
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

// ============================================================================
// COVER CLEAR FIX: EXPLICIT CLEARED STATE FOR NEWS & INITIATIVES
// ============================================================================

test('Cover state: News preserve, Clear+Save, replacement, and new item without image', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const originalFetch = globalThis.fetch;
  const sentBodies: Array<{ method: string; body: Record<string, any> }> = [];

  try {
    globalThis.fetch = async (_input, init) => {
      const parsed = JSON.parse(String(init?.body || '{}'));
      const method = String(init?.method || 'POST');
      sentBodies.push({ method, body: parsed });
      return new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          data: {
            id: parsed.id || 'ann-1',
            title_mr: parsed.title_mr || 'बातमी',
            cover_image_url: parsed.cover_image_url || null,
          },
        }),
        { status: 200 }
      );
    };

    const existingCover = '/backend-php-mysql/uploads/announcements/old_cover.jpg';

    // 1. Existing image + no change (both unchanged value and untouched empty state) -> retains existing image
    const unchangedCover = resolveCoverImageForSave({
      coverUrl: existingCover,
      isCleared: false,
      isEditing: true,
      existingCoverUrl: existingCover,
      emptyClearedValue: '',
    });
    assert.equal(unchangedCover, existingCover);

    const untouchedEmptyCover = resolveCoverImageForSave({
      coverUrl: '',
      isCleared: false,
      isEditing: true,
      existingCoverUrl: existingCover,
      emptyClearedValue: '',
    });
    assert.equal(untouchedEmptyCover, existingCover);

    await ApiClient.updateAnnouncement('ann-1', {
      title: 'बातमी',
      coverImageUrl: untouchedEmptyCover,
    });
    assert.equal(sentBodies[0].method, 'PUT');
    assert.equal(sentBodies[0].body.cover_image_url, existingCover);

    // 2. Existing image + Clear + Save -> explicitly sends empty string to clear DB column
    const clearedState = { url: '', cleared: true };
    const clearedCover = resolveCoverImageForSave({
      coverUrl: clearedState.url,
      isCleared: clearedState.cleared,
      isEditing: true,
      existingCoverUrl: existingCover,
      emptyClearedValue: '',
    });
    assert.equal(clearedCover, '');

    const clearedResult = await ApiClient.updateAnnouncement('ann-1', {
      title: 'बातमी',
      coverImageUrl: clearedCover,
    });
    assert.equal(sentBodies[1].method, 'PUT');
    assert.equal('cover_image_url' in sentBodies[1].body, true);
    assert.equal(sentBodies[1].body.cover_image_url, '');
    assert.equal(clearedResult.coverImageUrl, undefined);

    // 3. Existing image + Clear then replacement upload/input -> resets cleared flag and saves replacement
    const replacementUrl = '/backend-php-mysql/uploads/announcements/new_cover.jpg';
    const afterUpload = applyCoverUrlInput(replacementUrl, true);
    assert.equal(afterUpload.cleared, false);

    const replacedCover = resolveCoverImageForSave({
      coverUrl: afterUpload.url,
      isCleared: afterUpload.cleared,
      isEditing: true,
      existingCoverUrl: existingCover,
      emptyClearedValue: '',
    });
    assert.equal(replacedCover, replacementUrl);

    await ApiClient.updateAnnouncement('ann-1', {
      title: 'बातमी',
      coverImageUrl: replacedCover,
    });
    assert.equal(sentBodies[2].body.cover_image_url, replacementUrl);

    // 4. New item without image -> remains valid and sends null cover_image_url
    const newNoCover = resolveCoverImageForSave({
      coverUrl: '',
      isCleared: false,
      isEditing: false,
      emptyClearedValue: '',
    });
    assert.equal(newNoCover, undefined);

    const created = await ApiClient.createAnnouncement({
      title: 'नवीन बातमी',
      titleEn: '',
      date: '2026-12-03',
      isUpcoming: true,
      category: 'शिक्षण',
      summary: 'सारांश',
      summaryEn: '',
      content: 'मजकूर',
      contentEn: '',
      coverImageUrl: newNoCover,
      published: true,
    });
    assert.equal(sentBodies[3].method, 'POST');
    assert.equal(sentBodies[3].body.cover_image_url, null);
    assert.equal(created.coverImageUrl, undefined);
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('Cover state: Initiatives preserve, Clear+Save even with extra slides, replacement, and new item without image', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const originalFetch = globalThis.fetch;
  const sentBodies: Array<{ method: string; body: Record<string, any> }> = [];
  const defaultCover =
    'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=800&q=80';

  try {
    globalThis.fetch = async (_input, init) => {
      const parsed = JSON.parse(String(init?.body || '{}'));
      const method = String(init?.method || 'POST');
      sentBodies.push({ method, body: parsed });
      return new Response(
        JSON.stringify({
          status: 'success',
          success: true,
          data: {
            id: parsed.id || 'init-1',
            title_mr: parsed.title_mr || 'उपक्रम',
            image_url: parsed.image_url ?? '',
            photos: [],
          },
        }),
        { status: 200 }
      );
    };

    const existingCover = '/backend-php-mysql/uploads/initiatives/old_init.jpg';
    const extraSlide = '/backend-php-mysql/uploads/initiatives/extra_slide.jpg';

    // 1. Existing image + no change -> retains existing image (even with untouched empty field)
    const retained = resolveCoverImageForSave({
      coverUrl: '',
      isCleared: false,
      isEditing: true,
      existingCoverUrl: existingCover,
      createFallbackUrl: extraSlide || defaultCover,
      emptyClearedValue: '',
      emptyUntouchedValue: '',
    });
    assert.equal(retained, existingCover);

    await ApiClient.updateInitiative('init-1', { title: 'उपक्रम', imageUrl: retained });
    assert.equal(sentBodies[0].method, 'PUT');
    assert.equal(sentBodies[0].body.image_url, existingCover);

    // 2. Existing image + Clear + Save -> clears cover to '' even when extra slides / fallback exist
    const cleared =
      resolveCoverImageForSave({
        coverUrl: '',
        isCleared: true,
        isEditing: true,
        existingCoverUrl: existingCover,
        createFallbackUrl: extraSlide || defaultCover,
        emptyClearedValue: '',
        emptyUntouchedValue: '',
      }) ?? '';
    assert.equal(cleared, '');

    const updatedCleared = await ApiClient.updateInitiative('init-1', {
      title: 'उपक्रम',
      imageUrl: cleared,
      images: [extraSlide],
    });
    assert.equal(sentBodies[1].method, 'PUT');
    assert.equal(sentBodies[1].body.image_url, '');
    assert.equal(updatedCleared.imageUrl, '');

    // 3. Existing image + replacement -> whitespace must not unset clear, replacement resets clear and saves
    const stillClearedOnSpaces = applyCoverUrlInput('   ', true);
    assert.equal(stillClearedOnSpaces.cleared, true);

    const replacedUrl = '/backend-php-mysql/uploads/initiatives/new_init.jpg';
    const afterReplace = applyCoverUrlInput(replacedUrl, stillClearedOnSpaces.cleared);
    assert.equal(afterReplace.cleared, false);

    const resolvedReplace =
      resolveCoverImageForSave({
        coverUrl: afterReplace.url,
        isCleared: afterReplace.cleared,
        isEditing: true,
        existingCoverUrl: existingCover,
        createFallbackUrl: defaultCover,
        emptyClearedValue: '',
        emptyUntouchedValue: '',
      }) ?? '';
    assert.equal(resolvedReplace, replacedUrl);

    await ApiClient.updateInitiative('init-1', { title: 'उपक्रम', imageUrl: resolvedReplace });
    assert.equal(sentBodies[2].body.image_url, replacedUrl);

    // 4. New item without cover image -> remains valid (both default fallback & cleared empty)
    const newWithDefault =
      resolveCoverImageForSave({
        coverUrl: '',
        isCleared: false,
        isEditing: false,
        createFallbackUrl: defaultCover,
        emptyClearedValue: '',
        createClearedValue: '',
      }) ?? '';
    assert.equal(newWithDefault, defaultCover);

    const newExplicitEmpty =
      resolveCoverImageForSave({
        coverUrl: '',
        isCleared: true,
        isEditing: false,
        createFallbackUrl: defaultCover,
        emptyClearedValue: '',
        createClearedValue: '',
      }) ?? '';
    assert.equal(newExplicitEmpty, '');

    await ApiClient.createInitiative({
      title: 'नवीन उपक्रम',
      titleEn: '',
      category: 'शिक्षण',
      date: '2026-12-03',
      summary: 'सारांश',
      summaryEn: '',
      description: 'वर्णन',
      descriptionEn: '',
      imageUrl: newExplicitEmpty,
      isGovernmentSchemeAwareness: false,
      published: true,
      featured: false,
      tags: ['शिक्षण'],
    });
    assert.equal(sentBodies[3].method, 'POST');
    assert.equal(sentBodies[3].body.image_url, '');

    // Verify News and Initiatives tabs wire explicit clear callbacks
    const newsTabSrc = fs.readFileSync(path.join(projectRoot, 'src/admin/news/NewsTab.tsx'), 'utf8');
    assert.match(newsTabSrc, /onClearCover=\{handleClearNewsCover\}/);
    const initTabSrc = fs.readFileSync(path.join(projectRoot, 'src/admin/initiatives/InitiativesTab.tsx'), 'utf8');
    assert.match(initTabSrc, /onClearCover=\{handleClearInitCover\}/);
  } finally {
    globalThis.fetch = originalFetch;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});
