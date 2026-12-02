/**
 * Unit & Behavioral Test Suite for Phase 7.3A Batch 1
 * - ADM-07-CSV: Contact Inquiries CSV Export
 * - ADM-08-CSV: Volunteer Roster CSV Export
 * - ADM-20: Announcements Active / Expired Filtering
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeCsvCell,
  generateCsv,
  formatInquiriesCsv,
  formatVolunteersCsv,
  getExportDateStamp,
  formatInquiryStatusForExport,
  formatVolunteerStatusForExport,
} from './csvExport.ts';
import {
  parseAnnouncementDate,
  isAnnouncementActive,
} from './announcementUtils.ts';
import type { ContactInquiry, VolunteerRegistration, AnnouncementItem } from '../types/index.ts';

test('ADM-CSV: returns empty string for null and undefined', () => {
  assert.equal(sanitizeCsvCell(null), '');
  assert.equal(sanitizeCsvCell(undefined), '');
});

test('ADM-CSV: returns plain alphanumeric and Marathi strings as-is without quotes', () => {
  assert.equal(sanitizeCsvCell('Santosh Nikam'), 'Santosh Nikam');
  assert.equal(sanitizeCsvCell('श्रीकृष्ण संस्था'), 'श्रीकृष्ण संस्था');
  assert.equal(sanitizeCsvCell(100), '100');
});

test('ADM-CSV: wraps strings containing commas in double quotes', () => {
  assert.equal(sanitizeCsvCell('Nadarpur, Kannad'), '"Nadarpur, Kannad"');
  assert.equal(sanitizeCsvCell('नादरपूर, ता. कन्नड'), '"नादरपूर, ता. कन्नड"');
});

test('ADM-CSV: escapes internal quotes by doubling them and wrapping in quotes', () => {
  assert.equal(sanitizeCsvCell('Say "Hello"'), '"Say ""Hello"""');
  assert.equal(sanitizeCsvCell('संस्थेचे "ध्येय"'), '"संस्थेचे ""ध्येय"""');
});

test('ADM-CSV: wraps multiline strings containing CRLF or LF in double quotes', () => {
  assert.equal(sanitizeCsvCell("Line 1\nLine 2"), '"Line 1\nLine 2"');
  assert.equal(sanitizeCsvCell("पहिली ओळ\r\nदुसरी ओळ"), '"पहिली ओळ\r\nदुसरी ओळ"');
});

test('ADM-CSV: formula injection defense prepends single quote for formula triggers', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:B10)'), "'=SUM(A1:B10)");
  assert.equal(sanitizeCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)");
  assert.equal(sanitizeCsvCell('+919876543210'), "'+919876543210");
  assert.equal(sanitizeCsvCell('+91 9876543210'), "'+91 9876543210");
  assert.equal(sanitizeCsvCell('-1000'), "'-1000");
  assert.equal(sanitizeCsvCell('@SUM'), "'@SUM");
  assert.equal(sanitizeCsvCell('@SUM(1,2)'), '"\'@SUM(1,2)"');
  assert.equal(sanitizeCsvCell("\tcmd.exe"), "'\tcmd.exe");
  assert.equal(sanitizeCsvCell("\rcmd.exe"), '"\'\rcmd.exe"');
  assert.equal(sanitizeCsvCell("\ncmd.exe"), '"\'\ncmd.exe"');
});

test('ADM-CSV: formula injection handles leading whitespace, control characters and combinations', () => {
  // Leading spaces followed by operators
  assert.equal(sanitizeCsvCell('   =SUM(A1:A2)'), "'   =SUM(A1:A2)");
  assert.equal(sanitizeCsvCell('   +SUM(A1:A2)'), "'   +SUM(A1:A2)");
  assert.equal(sanitizeCsvCell('   -500'), "'   -500");
  assert.equal(sanitizeCsvCell('   @SUM(1,2)'), '"\'   @SUM(1,2)"');
  assert.equal(sanitizeCsvCell('   +91 9876543210'), "'   +91 9876543210");

  // Leading control characters followed by operators
  assert.equal(sanitizeCsvCell('\x00=cmd'), "'\x00=cmd");
  assert.equal(sanitizeCsvCell('\t\t+cmd'), "'\t\t+cmd");
  assert.equal(sanitizeCsvCell('\x1F-calc'), "'\x1F-calc");

  // Combinations of whitespace and newline before operators
  assert.equal(sanitizeCsvCell(' \r\n  =SUM(A1:A2)'), '"\' \r\n  =SUM(A1:A2)"');
  assert.equal(sanitizeCsvCell('\n=cmd'), '"\'\n=cmd"');
  assert.equal(sanitizeCsvCell('  \n  +123'), '"\'  \n  +123"');

  // Normal text with leading spaces or indentation should NOT have single quote prepended
  assert.equal(sanitizeCsvCell('   Indented paragraph text'), '   Indented paragraph text');
  assert.equal(sanitizeCsvCell('  सामान्य मजकूर'), '  सामान्य मजकूर');
});

test('ADM-CSV: formula injection with comma or quotes wraps safely', () => {
  const sanitized = sanitizeCsvCell('=cmd|"/C calc"!A0,1');
  assert.equal(sanitized, '"\'=cmd|""/C calc""!A0,1"');
});

test('ADM-CSV: begins CSV with UTF-8 Byte Order Mark (\\uFEFF)', () => {
  const csv = generateCsv(['Header1', 'Header2'], [['Val1', 'Val2']]);
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.ok(csv.startsWith('\uFEFFHeader1,Header2'));
});

test('ADM-CSV: preserves Marathi Devanagari script completely', () => {
  const csv = generateCsv(['नाव', 'गाव'], [['संतोष निकम', 'नादरपूर']]);
  assert.ok(csv.includes('संतोष निकम'));
  assert.ok(csv.includes('नादरपूर'));
});

test('ADM-CSV: uses CRLF (\\r\\n) row separators conforming to RFC 4180', () => {
  const csv = generateCsv(['Col1'], [['Row1'], ['Row2']]);
  assert.ok(csv.includes('Col1\r\nRow1\r\nRow2'));
});

test('ADM-CSV: formats consistent YYYY-MM-DD filenames', () => {
  const testDate = new Date(2026, 10, 12); // Nov 12, 2026
  assert.equal(getExportDateStamp(testDate), '2026-11-12');
});

test('ADM-07-CSV: generates inquiries CSV with accurate headers and mapped data', () => {
  const mockInquiries: ContactInquiry[] = [
    {
      id: 101,
      fullName: 'सचिन पाटील',
      contactDetail: '9876543210',
      subject: 'आरोग्य शिबीर चौकशी',
      message: 'शिबीर कधी आयोजित होणार आहे?',
      status: 'new',
      createdAt: '2026-11-10 14:30:00',
      repliedAt: null,
    },
    {
      id: 102,
      fullName: 'Amit Sharma',
      contactDetail: 'amit@example.com',
      subject: 'Donation & Schemes',
      message: 'Interested in supporting child education.',
      status: 'replied',
      createdAt: '2026-11-09 10:15:00',
      repliedAt: '2026-11-09 16:45:00',
    },
  ];

  const csv = formatInquiriesCsv(mockInquiries);
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.ok(csv.includes('ID,Date,Name,Contact Detail,Subject,Message,Status,Replied Date'));
  assert.ok(csv.includes('101,2026-11-10 14:30:00,सचिन पाटील'));
  assert.ok(csv.includes('नवीन (New/Unread)'));
  assert.ok(csv.includes('102,2026-11-09 10:15:00,Amit Sharma'));
  assert.ok(csv.includes('उत्तरे दिलेले (Replied)'));
  assert.ok(csv.includes('2026-11-09 16:45:00'));
});

test('ADM-07-CSV: formats inquiry statuses accurately', () => {
  assert.equal(formatInquiryStatusForExport('new'), 'नवीन (New/Unread)');
  assert.equal(formatInquiryStatusForExport('read'), 'वाचलेले (Read)');
  assert.equal(formatInquiryStatusForExport('replied'), 'उत्तरे दिलेले (Replied)');
  assert.equal(formatInquiryStatusForExport('archived'), 'अभिलेखात (Archived)');
});

test('ADM-08-CSV: generates volunteer CSV with only required administrative fields', () => {
  const mockVolunteers: VolunteerRegistration[] = [
    {
      id: 201,
      fullName: 'प्रशांत सूर्यवंशी',
      phone: '9890123456',
      email: 'prashant@example.com',
      village: 'नादरपूर',
      taluka: 'कन्नड',
      district: 'छत्रपती संभाजीनगर',
      availability: 'शनिवार आणि रविवार',
      occupation: 'शिक्षक',
      areasOfInterest: ['शिक्षण', 'आरोग्यविषयक उपक्रम'],
      status: 'approved',
      adminNotes: 'उत्कृष्ट अनुभव',
      createdAt: '2026-11-01 11:00:00',
    },
  ];

  const csv = formatVolunteersCsv(mockVolunteers);
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.ok(
    csv.includes(
      'ID,Date,Name,Phone,Email,Village,Taluka,District,Availability,Occupation,Areas of Interest,Status,Admin Notes'
    )
  );
  assert.ok(csv.includes('201,2026-11-01 11:00:00,प्रशांत सूर्यवंशी'));
  assert.ok(csv.includes('नादरपूर'));
  assert.ok(csv.includes('कन्नड'));
  assert.ok(csv.includes('शिक्षक'));
  assert.ok(csv.includes('शिक्षण; आरोग्यविषयक उपक्रम'));
  assert.ok(csv.includes('मंजूर (Approved)'));
  assert.ok(csv.includes('उत्कृष्ट अनुभव'));
  assert.ok(!csv.includes('ipAddress'));
});

test('ADM-08-CSV: formats volunteer statuses accurately', () => {
  assert.equal(formatVolunteerStatusForExport('new'), 'नवीन (New)');
  assert.equal(formatVolunteerStatusForExport('reviewing'), 'तपासणी सुरू (Under review)');
  assert.equal(formatVolunteerStatusForExport('approved'), 'मंजूर (Approved)');
  assert.equal(formatVolunteerStatusForExport('contacted'), 'संपर्क झाला (Contacted)');
  assert.equal(formatVolunteerStatusForExport('declined'), 'नाकारले (Declined)');
  assert.equal(formatVolunteerStatusForExport('archived'), 'संग्रहित (Archived)');
});

test('ADM-20: parses ISO, English and Marathi date strings', () => {
  const iso = parseAnnouncementDate('2026-11-20');
  assert.ok(iso);
  assert.equal(iso.getFullYear(), 2026);
  assert.equal(iso.getMonth(), 10);
  assert.equal(iso.getDate(), 20);

  const en = parseAnnouncementDate('November 20, 2026');
  assert.ok(en);
  assert.equal(en.getFullYear(), 2026);
  assert.equal(en.getMonth(), 10);
  assert.equal(en.getDate(), 20);

  const mr = parseAnnouncementDate('२० नोव्हेंबर २०२६');
  assert.ok(mr);
  assert.equal(mr.getFullYear(), 2026);
  assert.equal(mr.getMonth(), 10);
  assert.equal(mr.getDate(), 20);

  assert.equal(parseAnnouncementDate(''), null);
  assert.equal(parseAnnouncementDate(null), null);
  assert.equal(parseAnnouncementDate('विशेष सूचना'), null);
});

test('ADM-20: active vs expired classification logic', () => {
  const refDate = new Date(2026, 10, 15); // 2026-11-15

  // 1. isUpcoming is false -> expired
  assert.equal(
    isAnnouncementActive({ isUpcoming: false, date: '२५ नोव्हेंबर २०२६' }, refDate),
    false
  );

  // 2. Future date -> active
  assert.equal(
    isAnnouncementActive({ isUpcoming: true, date: '२० नोव्हेंबर २०२६' }, refDate),
    true
  );

  // 3. Same-day -> active
  assert.equal(
    isAnnouncementActive({ isUpcoming: true, date: '१५ नोव्हेंबर २०२६' }, refDate),
    true
  );

  // 4. Past date -> expired
  assert.equal(
    isAnnouncementActive({ isUpcoming: true, date: '१० नोव्हेंबर २०२६' }, refDate),
    false
  );

  // 5. Missing date -> active (ongoing notice rule)
  assert.equal(
    isAnnouncementActive({ isUpcoming: true, date: '' }, refDate),
    true
  );

  // 6. Unparseable date text -> active (ongoing notice rule)
  assert.equal(
    isAnnouncementActive({ isUpcoming: true, date: 'प्रवेश सुरू आहेत' }, refDate),
    true
  );

  // 7. Respects dateEn when date is unparseable
  assert.equal(
    isAnnouncementActive({ isUpcoming: true, date: 'विशेष सूचना', dateEn: '2026-11-30' }, refDate),
    true
  );
});

test('ADM-08-CSV: handles missing, null and populated volunteer occupations correctly in CSV export', () => {
  const volunteers: VolunteerRegistration[] = [
    {
      id: 301,
      fullName: 'सुनील पवार',
      phone: '9822110000',
      email: null,
      village: 'नादरपूर',
      taluka: 'कन्नड',
      district: 'छत्रपती संभाजीनगर',
      availability: 'पूर्ण वेळ',
      occupation: 'शेतकरी व सामाजिक कार्यकर्ते',
      areasOfInterest: ['जलसंधारण'],
      status: 'new',
      adminNotes: null,
      createdAt: '2026-11-12 09:00:00',
    },
    {
      id: 302,
      fullName: 'गजानन मोरे',
      phone: '9822110001',
      email: null,
      village: 'कन्नड',
      taluka: 'कन्नड',
      district: 'छत्रपती संभाजीनगर',
      availability: 'रविवार',
      occupation: null,
      areasOfInterest: ['आरोग्य'],
      status: 'new',
      adminNotes: null,
      createdAt: '2026-11-12 10:00:00',
    },
  ];

  const csv = formatVolunteersCsv(volunteers);
  // 301 should include occupation
  assert.ok(csv.includes('शेतकरी व सामाजिक कार्यकर्ते'));
  // 302 with null occupation should have empty occupation field without throwing or printing null
  assert.ok(csv.includes('302,2026-11-12 10:00:00,गजानन मोरे,9822110001,,कन्नड,कन्नड,छत्रपती संभाजीनगर,रविवार,,आरोग्य,नवीन (New),'));
});

test('ADM-CSV: downloadCsv creates object URL and delays revocation via setTimeout', async () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalUrl = globalThis.URL;

  let revoked = false;
  let clicked = false;
  let createdUrl = '';
  let timeoutMs = 0;
  let timeoutCallback: (() => void) | null = null;

  try {
    const mockAnchor = {
      setAttribute: (_k: string, _v: string) => {},
      style: {},
      click: () => { clicked = true; },
    };

    (globalThis as any).document = {
      createElement: (tag: string) => (tag === 'a' ? mockAnchor : {}),
      body: {
        appendChild: (_el: any) => {},
        removeChild: (_el: any) => {},
      },
    };

    (globalThis as any).window = {};

    (globalThis as any).URL = {
      createObjectURL: (_blob: any) => {
        createdUrl = 'blob:http://localhost/test-blob-uuid';
        return createdUrl;
      },
      revokeObjectURL: (url: string) => {
        if (url === createdUrl) {
          revoked = true;
        }
      },
    };

    const originalSetTimeout = globalThis.setTimeout;
    (globalThis as any).setTimeout = ((cb: () => void, ms: number) => {
      timeoutCallback = cb;
      timeoutMs = ms;
      return 123 as any;
    }) as any;

    const { downloadCsv } = await import('./csvExport.ts');
    downloadCsv('test.csv', 'Col1\r\nVal1');

    assert.equal(clicked, true, 'download link should be clicked');
    assert.equal(revoked, false, 'URL should NOT be revoked synchronously');
    assert.equal(timeoutMs, 1000, 'cleanup timeout should be 1000ms');

    // Trigger delayed cleanup
    if (timeoutCallback) {
      (timeoutCallback as any)();
    }
    assert.equal(revoked, true, 'URL should be revoked after timeout callback fires');

    (globalThis as any).setTimeout = originalSetTimeout;
  } finally {
    globalThis.window = originalWindow;
    globalThis.document = originalDocument;
    globalThis.URL = originalUrl;
  }
});
