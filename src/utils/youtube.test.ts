import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getYouTubeId,
  isYouTubeUrl,
  getYouTubeEmbedUrl,
  isUploadedVideoPath,
  resolveVideoUrl,
} from './youtube.ts';

test('YouTube Utils: getYouTubeId parses standard, short, shorts, and embed URLs', () => {
  const watchUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  assert.equal(getYouTubeId(watchUrl), 'dQw4w9WgXcQ');

  const shortUrl = 'https://youtu.be/dQw4w9WgXcQ';
  assert.equal(getYouTubeId(shortUrl), 'dQw4w9WgXcQ');

  const shortsUrl = 'https://www.youtube.com/shorts/dQw4w9WgXcQ';
  assert.equal(getYouTubeId(shortsUrl), 'dQw4w9WgXcQ');

  const embedUrl = 'https://www.youtube.com/embed/dQw4w9WgXcQ';
  assert.equal(getYouTubeId(embedUrl), 'dQw4w9WgXcQ');

  const invalidUrl = 'https://example.com/not-youtube';
  assert.equal(getYouTubeId(invalidUrl), null);
});

test('YouTube Utils: isYouTubeUrl correctly identifies YouTube URLs', () => {
  assert.equal(isYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), true);
  assert.equal(isYouTubeUrl('https://youtu.be/dQw4w9WgXcQ'), true);
  assert.equal(isYouTubeUrl('https://example.com/video.mp4'), false);
  assert.equal(isYouTubeUrl('/uploads/videos/0123456789abcdef0123456789abcdef.mp4'), false);
  assert.equal(isYouTubeUrl(null), false);
  assert.equal(isYouTubeUrl(''), false);
});

test('YouTube Utils: getYouTubeEmbedUrl generates privacy-enhanced embed URL with autoplay control', () => {
  const standard = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  const embedNoAutoplay = getYouTubeEmbedUrl(standard, false);
  assert.equal(
    embedNoAutoplay,
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1'
  );

  const embedAutoplay = getYouTubeEmbedUrl(standard, true);
  assert.equal(
    embedAutoplay,
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&autoplay=1'
  );

  assert.equal(getYouTubeEmbedUrl('https://not-a-video.com'), null);
  assert.equal(getYouTubeEmbedUrl(null), null);
});

test('YouTube Utils: isUploadedVideoPath identifies valid uploaded 32-hex MP4 filenames', () => {
  const validHash = '0123456789abcdef0123456789abcdef';
  assert.equal(isUploadedVideoPath(`uploads/videos/${validHash}.mp4`), true);
  assert.equal(isUploadedVideoPath(`/uploads/videos/${validHash}.mp4`), true);
  assert.equal(isUploadedVideoPath(`/backend-php-mysql/uploads/videos/${validHash}.mp4`), true);
  assert.equal(isUploadedVideoPath(`http://localhost:8088/uploads/videos/${validHash}.mp4`), true);

  assert.equal(isUploadedVideoPath('uploads/videos/short.mp4'), false);
  assert.equal(isUploadedVideoPath('uploads/documents/report.pdf'), false);
  assert.equal(isUploadedVideoPath(null), false);
});

test('YouTube Utils: resolveVideoUrl normalizes uploaded paths and preserves external URLs', () => {
  const validHash = '0123456789abcdef0123456789abcdef';

  assert.equal(
    resolveVideoUrl(`uploads/videos/${validHash}.mp4`),
    `/backend-php-mysql/uploads/videos/${validHash}.mp4`
  );
  assert.equal(
    resolveVideoUrl(`/uploads/videos/${validHash}.mp4`),
    `/backend-php-mysql/uploads/videos/${validHash}.mp4`
  );
  assert.equal(
    resolveVideoUrl(`/backend-php-mysql/uploads/videos/${validHash}.mp4`),
    `/backend-php-mysql/uploads/videos/${validHash}.mp4`
  );
  assert.equal(
    resolveVideoUrl(`http://127.0.0.1:8088/uploads/videos/${validHash}.mp4`),
    `/backend-php-mysql/uploads/videos/${validHash}.mp4`
  );

  const externalDirect = 'https://example.com/stream/rural-work.mp4';
  assert.equal(resolveVideoUrl(externalDirect), externalDirect);

  assert.equal(resolveVideoUrl(null), '');
  assert.equal(resolveVideoUrl(''), '');
  assert.equal(resolveVideoUrl('   '), '');
});

test('YouTube Utils: parses query parameters from youtu.be short URLs with tracking params', () => {
  const shortWithTracking = 'https://youtu.be/ReuriohyHg0?si=CFWTGEkpfodzmVXM';
  assert.equal(getYouTubeId(shortWithTracking), 'ReuriohyHg0');
  assert.equal(isYouTubeUrl(shortWithTracking), true);
  assert.equal(
    getYouTubeEmbedUrl(shortWithTracking),
    'https://www.youtube-nocookie.com/embed/ReuriohyHg0?rel=0&modestbranding=1'
  );
});
