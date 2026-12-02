import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isReportPdfAvailable, isSafeLinkUrl, getReportUnavailableNotice } from './validation.ts';

test('isReportPdfAvailable: identifies valid, downloadable URLs accurately', () => {
  assert.equal(isReportPdfAvailable('https://example.com/report-2024.pdf'), true);
  assert.equal(isReportPdfAvailable('/uploads/reports/annual_2023_24.pdf'), true);
  assert.equal(isReportPdfAvailable('/backend-php-mysql/uploads/reports/annual_2023_24.pdf'), true);
  assert.equal(isReportPdfAvailable('http://localhost:5173/doc.pdf'), true);
  assert.equal(isReportPdfAvailable('  https://sanstha.org/audit.pdf  '), true);
});

test('isReportPdfAvailable: safely treats placeholder and malicious links as unavailable', () => {
  assert.equal(isReportPdfAvailable('#'), false);
  assert.equal(isReportPdfAvailable('  #  '), false);
  assert.equal(isReportPdfAvailable(''), false);
  assert.equal(isReportPdfAvailable('   '), false);
  assert.equal(isReportPdfAvailable(null), false);
  assert.equal(isReportPdfAvailable(undefined), false);
  assert.equal(isReportPdfAvailable('javascript:void(0)'), false);
  assert.equal(isReportPdfAvailable('javascript:alert(1)'), false);
  assert.equal(isReportPdfAvailable('data:application/pdf;base64,JVBERi0...'), false);
  assert.equal(isReportPdfAvailable('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isReportPdfAvailable('vbscript:msgbox(1)'), false);
  assert.equal(isReportPdfAvailable('file:///etc/passwd'), false);
  assert.equal(isReportPdfAvailable('https://example.com/doc.pdf\0.php'), false);
  assert.equal(isReportPdfAvailable('arbitrary/relative/path.pdf'), false);
});

test('isSafeLinkUrl: accepts http(s) absolute URLs and authentic uploads paths', () => {
  assert.equal(isSafeLinkUrl('https://facebook.com/sanstha'), true);
  assert.equal(isSafeLinkUrl('https://youtube.com/@sanstha'), true);
  assert.equal(isSafeLinkUrl('https://instagram.com/sanstha'), true);
  assert.equal(isSafeLinkUrl('https://maharashtra.gov.in/schemes'), true);
  assert.equal(isSafeLinkUrl('/uploads/schemes/guidelines.pdf'), true);
  assert.equal(isSafeLinkUrl('/backend-php-mysql/uploads/reports/audit.pdf'), true);
});

test('isSafeLinkUrl: rejects dangerous pseudo-protocols, invalid schemes, and null bytes', () => {
  assert.equal(isSafeLinkUrl('javascript:alert(1)'), false);
  assert.equal(isSafeLinkUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeLinkUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeLinkUrl('file:///C:/passwords.txt'), false);
  assert.equal(isSafeLinkUrl('#'), false);
  assert.equal(isSafeLinkUrl(''), false);
  assert.equal(isSafeLinkUrl(null), false);
  assert.equal(isSafeLinkUrl(undefined), false);
  assert.equal(isSafeLinkUrl('https://example.com/link%00evil'), false);
});

test('getReportUnavailableNotice: produces correct Marathi and English messages', () => {
  const titleMr = 'वार्षिक अहवाल २०२३-२४';
  const noticeMr = getReportUnavailableNotice(titleMr, 'mr');
  assert.equal(noticeMr, `'वार्षिक अहवाल २०२३-२४' या अहवालाची डिजिटल प्रत (PDF) लवकरच उपलब्ध होईल.`);

  const titleEn = 'Annual Report 2023-24';
  const noticeEn = getReportUnavailableNotice(titleEn, 'en');
  assert.equal(noticeEn, `The digital PDF copy for 'Annual Report 2023-24' will be available soon.`);
});

test('getReportUnavailableNotice: safely trims titles and handles empty or symbol-laden titles', () => {
  const notice = getReportUnavailableNotice('  Audit Report & Balance Sheet <2023>  ', 'en');
  assert.equal(notice, `The digital PDF copy for 'Audit Report & Balance Sheet <2023>' will be available soon.`);

  const fallback = getReportUnavailableNotice('', 'mr');
  assert.equal(fallback, `'' या अहवालाची डिजिटल प्रत (PDF) लवकरच उपलब्ध होईल.`);
});
