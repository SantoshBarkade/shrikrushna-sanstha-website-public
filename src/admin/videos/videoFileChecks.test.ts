import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkVideoFileType,
  checkVideoFileSize,
  checkVideoDuration,
  validateVideoFile,
  formatDurationBilingual,
  toMarathiDigits,
} from './videoFileChecks.ts';
import {
  isUploadedVideoPath,
  isDirectVideoUrl,
  validateVideoSourceUrl,
} from '../../utils/youtube.ts';

test('videoFileChecks: checkVideoFileType accepts .mp4 and rejects non-mp4', () => {
  assert.equal(checkVideoFileType({ name: 'community_event.mp4', type: 'video/mp4' }), null);
  assert.equal(checkVideoFileType({ name: 'ANNUAL_MEET.MP4' }), null);

  const webmErr = checkVideoFileType({ name: 'video.webm', type: 'video/webm' });
  assert.ok(webmErr);
  assert.match(webmErr.mr, /केवळ \.mp4/);
  assert.match(webmErr.en, /Only \.mp4/);

  const mimeMismatch = checkVideoFileType({ name: 'fake.mp4', type: 'video/x-matroska' });
  assert.ok(mimeMismatch);
  assert.match(mimeMismatch.en, /only video\/mp4 is allowed/);
});

test('videoFileChecks: checkVideoFileSize enforces 100 MB limit', () => {
  const max100Mb = 100 * 1024 * 1024;
  assert.equal(checkVideoFileSize(1024), null); // 1 KB
  assert.equal(checkVideoFileSize(max100Mb), null); // 100 MB exactly

  const zeroErr = checkVideoFileSize(0);
  assert.ok(zeroErr);
  assert.match(zeroErr.mr, /रिकामी आहे/);

  const overErr = checkVideoFileSize(max100Mb + 1);
  assert.ok(overErr);
  assert.match(overErr.mr, /१०० MB/);
  assert.match(overErr.en, /100 MB/);
});

test('videoFileChecks: checkVideoDuration enforces 5 minutes limit', () => {
  assert.equal(checkVideoDuration(60), null); // 1 minute
  assert.equal(checkVideoDuration(195), null); // 3m 15s
  assert.equal(checkVideoDuration(300), null); // 5 minutes exactly

  const invalidDuration = checkVideoDuration(0);
  assert.ok(invalidDuration);

  const overDuration = checkVideoDuration(301);
  assert.ok(overDuration);
  assert.match(overDuration.mr, /५ मिनिटे/);
  assert.match(overDuration.en, /5 minutes/);
});

test('videoFileChecks: formatDurationBilingual converts seconds to Marathi and English formats', () => {
  const d1 = formatDurationBilingual(195);
  assert.equal(d1.seconds, 195);
  assert.equal(d1.formattedEn, '03:15');
  assert.equal(d1.formattedMr, '०३:१५');

  const d2 = formatDurationBilingual(0);
  assert.equal(d2.formattedEn, '00:00');
  assert.equal(d2.formattedMr, '००:००');

  assert.equal(toMarathiDigits('1234567890'), '१२३४५६७८९०');
});

test('videoUrl: isUploadedVideoPath accepts authentic 32-hex server video paths and rejects others', () => {
  const validHex32 = '0123456789abcdef0123456789abcdef';
  assert.equal(
    isUploadedVideoPath(`/backend-php-mysql/uploads/videos/${validHex32}.mp4`),
    true
  );
  assert.equal(
    isUploadedVideoPath(`backend-php-mysql/uploads/videos/${validHex32}.mp4`),
    true
  );
  assert.equal(
    isUploadedVideoPath(`/uploads/videos/${validHex32}.mp4`),
    true
  );
  assert.equal(
    isUploadedVideoPath(`https://shrikrushnasanstha.org/backend-php-mysql/uploads/videos/${validHex32}.mp4`),
    true
  );

  // Rejected variants
  assert.equal(isUploadedVideoPath('/backend-php-mysql/uploads/videos/short.mp4'), false);
  assert.equal(isUploadedVideoPath(`/backend-php-mysql/uploads/videos/${validHex32}.php`), false);
  assert.equal(isUploadedVideoPath(`/backend-php-mysql/uploads/officials/${validHex32}.mp4`), false);
  assert.equal(isUploadedVideoPath('https://external.com/video.mp4'), false);
  assert.equal(isUploadedVideoPath(''), false);
});

test('videoUrl: validateVideoSourceUrl validates upload, direct, and youtube sources correctly', () => {
  const validHex32 = 'aabbccddeeff00112233445566778899';
  const uploadPath = `/backend-php-mysql/uploads/videos/${validHex32}.mp4`;

  // 1. Upload source validation
  const vUpload = validateVideoSourceUrl(uploadPath, 'upload');
  assert.equal(vUpload.isValid, true);
  assert.equal(vUpload.sourceType, 'upload');

  const vUploadMismatch = validateVideoSourceUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'upload');
  assert.equal(vUploadMismatch.isValid, false);

  // 2. Direct source validation
  const vDirectWeb = validateVideoSourceUrl('https://commondatastorage.googleapis.com/sample.mp4', 'direct');
  assert.equal(vDirectWeb.isValid, true);
  assert.equal(vDirectWeb.sourceType, 'direct');

  // Insecure HTTP is rejected
  const vHttpInsecure = validateVideoSourceUrl('http://commondatastorage.googleapis.com/sample.mp4', 'direct');
  assert.equal(vHttpInsecure.isValid, false);

  // Uploaded path is also valid for direct/auto
  const vAuto = validateVideoSourceUrl(uploadPath, 'auto');
  assert.equal(vAuto.isValid, true);
  assert.equal(vAuto.sourceType, 'upload');

  // 3. YouTube validation remains untouched
  const vYt = validateVideoSourceUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube');
  assert.equal(vYt.isValid, true);
  assert.equal(vYt.sourceType, 'youtube');
});
