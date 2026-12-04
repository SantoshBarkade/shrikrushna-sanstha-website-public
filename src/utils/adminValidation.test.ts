import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasFieldErrors,
  isAllowedRelativeUploadImageUrl,
  isAllowedRelativeUploadPdfUrl,
  validateDateRange,
  validateDateYmd,
  validateEmail,
  validateExternalHttpsUrl,
  validateGoogleMapsEmbedUrl,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validatePdfSourceUrl,
  validatePhone,
  validateRequiredText,
  validateVideoSourceInput,
} from './adminValidation.ts';

test('validateExternalHttpsUrl accepts valid HTTPS URLs and rejects malformed or non-HTTPS links', () => {
  assert.equal(validateExternalHttpsUrl('', 'en'), null);
  assert.ok(validateExternalHttpsUrl('', 'en', { required: true }));
  assert.equal(validateExternalHttpsUrl('https://sjsa.maharashtra.gov.in', 'en'), null);
  assert.equal(validateExternalHttpsUrl('https://example.com/path?a=1&b=2#top', 'mr'), null);

  for (const bad of [
    'htp://wrong-link',
    'http://example.com',
    'example.com',
    'random text',
    'https://wrong',
    'https://example..com',
    'https://exa mple.com/test',
    'javascript:alert(1)',
  ]) {
    assert.ok(
      validateExternalHttpsUrl(bad, 'en'),
      `Expected "${bad}" to fail HTTPS URL validation`
    );
  }
});

test('validateImageSourceUrl supports relative uploads including general folder and rejects data URIs or invalid hosts', () => {
  assert.equal(validateImageSourceUrl('/backend-php-mysql/uploads/general/photo_1.webp', 'mr'), null);
  assert.equal(validateImageSourceUrl('/backend-php-mysql/uploads/schemes/scheme_a.jpg', 'en'), null);
  assert.equal(validateImageSourceUrl('uploads/events/img-2.png', 'en'), null);
  assert.equal(validateImageSourceUrl('https://cdn.example.org/banner.jpg', 'en'), null);
  assert.equal(isAllowedRelativeUploadImageUrl('/backend-php-mysql/uploads/general/img_9.gif'), true);

  for (const bad of [
    'data:image/png;base64,iVBORw0KGgo=',
    '/backend-php-mysql/uploads/evil/hack.svg',
    '/backend-php-mysql/uploads/general/doc.pdf',
    'http://example.com/photo.jpg',
    'https://wrong/photo.jpg',
  ]) {
    assert.ok(validateImageSourceUrl(bad, 'en'), `Expected image URL "${bad}" to be rejected`);
  }
});

test('validatePdfSourceUrl supports reports/schemes/general PDFs and valid HTTPS links', () => {
  assert.equal(isAllowedRelativeUploadPdfUrl('/backend-php-mysql/uploads/general/doc-1.pdf'), true);
  assert.equal(validatePdfSourceUrl('/backend-php-mysql/uploads/general/doc-1.pdf', 'en'), null);
  assert.equal(validatePdfSourceUrl('/backend-php-mysql/uploads/reports/annual_2025.pdf', 'mr'), null);
  assert.equal(validatePdfSourceUrl('https://gov.in/scheme-guidelines.pdf', 'en'), null);

  assert.ok(validatePdfSourceUrl('/backend-php-mysql/uploads/general/photo.jpg', 'en'));
  assert.ok(validatePdfSourceUrl('http://gov.in/report.pdf', 'en'));
  assert.ok(validatePdfSourceUrl('not a pdf url', 'en'));
});

test('validateGoogleMapsEmbedUrl restricts map URLs to Google Maps embed HTTPS paths', () => {
  assert.equal(validateGoogleMapsEmbedUrl('', 'en'), null);
  assert.equal(validateGoogleMapsEmbedUrl('https://www.google.com/maps/embed?pb=!1m18', 'en'), null);
  assert.equal(validateGoogleMapsEmbedUrl('https://maps.google.com/maps/embed?pb=abc', 'mr'), null);

  assert.ok(validateGoogleMapsEmbedUrl('https://www.google.com/maps/place/Nadarpur', 'en'));
  assert.ok(validateGoogleMapsEmbedUrl('https://evil.com/maps/embed?pb=1', 'en'));
  assert.ok(validateGoogleMapsEmbedUrl('http://www.google.com/maps/embed?pb=1', 'en'));
});

test('validateEmail and validatePhone enforce realistic contact formats', () => {
  assert.equal(validateEmail('contact@shrikrushnasanstha.org', 'en'), null);
  assert.ok(validateEmail('not-an-email', 'en'));
  assert.ok(validateEmail('bad @email.com', 'en'));
  assert.ok(validateEmail('', 'en', true));
  assert.equal(validateEmail('', 'en', false), null);

  assert.equal(validatePhone('+91 9923512482', 'en'), null);
  assert.equal(validatePhone('02435-221122', 'mr'), null);
  assert.ok(validatePhone('12345', 'en'));
  assert.ok(validatePhone('9876543210123456', 'en'));
  assert.ok(validatePhone('9876abc210', 'en'));
  assert.ok(validatePhone('', 'mr', true));
});

test('validateDateYmd and validateDateRange catch bad dates, nonexistent dates, and reversed ranges', () => {
  assert.equal(validateDateYmd('2024-02-29', 'en'), null);
  assert.ok(validateDateYmd('2025-02-29', 'en'));
  assert.ok(validateDateYmd('15-04-2025', 'en'));

  const reversed = validateDateRange('2026-05-10', '2026-05-01', 'en', true);
  assert.equal(reversed.startError, null);
  assert.ok(reversed.endError);

  const sameDay = validateDateRange('2026-05-10', '2026-05-10', 'en', true);
  assert.equal(sameDay.startError, null);
  assert.equal(sameDay.endError, null);
});

test('validateNonNegativeInt, validateRequiredText, validateVideoSourceInput, and hasFieldErrors work consistently', () => {
  assert.equal(validateNonNegativeInt(0, 'en'), null);
  assert.equal(validateNonNegativeInt('12', 'mr'), null);
  assert.ok(validateNonNegativeInt(-1, 'en'));
  assert.ok(validateNonNegativeInt('3.5', 'en'));
  assert.ok(validateRequiredText('   ', 'mr', 'शीर्षक', 'Title'));
  assert.equal(validateRequiredText('वैध शीर्षक', 'mr', 'शीर्षक', 'Title'), null);

  assert.equal(
    validateVideoSourceInput('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube', 'en'),
    null
  );
  assert.ok(validateVideoSourceInput('https://cdn.example.org/clip.mp4', 'youtube', 'en'));
  assert.equal(validateVideoSourceInput('https://cdn.example.org/clip.mp4', 'direct', 'en'), null);
  assert.equal(validateVideoSourceInput('/backend-php-mysql/uploads/videos/clip_1.mp4', 'upload', 'en'), null);
  assert.ok(validateVideoSourceInput('', 'upload', 'en'));

  assert.equal(hasFieldErrors({ a: undefined, b: '' }), false);
  assert.equal(hasFieldErrors({ a: undefined, b: 'Error' }), true);
});
