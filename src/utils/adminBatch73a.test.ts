/**
 * Phase 7.3A Batch 1 Behavioral & Acceptance Test Suite
 *
 * Scope:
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

// ============================================================================
// 1. ADM-07-CSV: CONTACT INQUIRIES CSV EXPORT
// ============================================================================
test('ADM-07-CSV: Inquiries CSV includes exact 8 approved columns in order', () => {
  const sampleInquiry: ContactInquiry = {
    id: 1,
    fullName: 'शंकरराव गायकवाड',
    contactDetail: 'shankarrao@example.com',
    subject: 'शेतकरी मदत योजना',
    message: 'संस्थेमार्फत शेतकऱ्यांना मार्गदर्शन शिबीर कधी आहे?',
    status: 'new',
    createdAt: '2026-11-12 10:00:00',
    repliedAt: null,
  };

  const csv = formatInquiriesCsv([sampleInquiry]);
  assert.equal(csv.charCodeAt(0), 0xFEFF, 'Must start with UTF-8 BOM');

  const lines = csv.substring(1).split('\r\n');
  assert.equal(lines[0], 'ID,Date,Name,Contact Detail,Subject,Message,Status,Replied Date');
  assert.ok(lines[1].includes('1,2026-11-12 10:00:00,शंकरराव गायकवाड'));
  assert.ok(lines[1].includes('नवीन (New/Unread)'));
  assert.ok(lines[1].endsWith(',')); // Empty replied date
});

test('ADM-07-CSV: Inquiries CSV respects search filter subset', () => {
  const inquiries: ContactInquiry[] = [
    {
      id: 1,
      fullName: 'सचिन पाटील',
      contactDetail: 'sachin@example.com',
      subject: 'सामान्य चौकशी',
      message: 'माहिती हवी आहे',
      status: 'read',
      createdAt: '2026-11-10 09:00:00',
      repliedAt: null,
    },
    {
      id: 2,
      fullName: 'आनंद जाधव',
      contactDetail: 'anand@example.com',
      subject: 'आरोग्य शिबीर',
      message: 'शिबीर कधी आहे?',
      status: 'replied',
      createdAt: '2026-11-11 11:30:00',
      repliedAt: '2026-11-11 15:00:00',
    },
  ];

  // Simulate filter by search query 'आरोग्य'
  const filtered = inquiries.filter((inq) =>
    inq.subject.includes('आरोग्य') || inq.message.includes('आरोग्य')
  );
  assert.equal(filtered.length, 1);

  const csv = formatInquiriesCsv(filtered);
  assert.ok(csv.includes('आनंद जाधव'));
  assert.ok(!csv.includes('सचिन पाटील'));
});

// ============================================================================
// 2. ADM-08-CSV: VOLUNTEER ROSTER CSV EXPORT
// ============================================================================
test('ADM-08-CSV: Volunteer CSV includes exact 13 approved administrative columns', () => {
  const sampleVolunteer: VolunteerRegistration = {
    id: 10,
    fullName: 'राहुल निकम',
    phone: '+919876543210',
    email: 'rahul@example.com',
    village: 'नादरपूर',
    taluka: 'कन्नड',
    district: 'छत्रपती संभाजीनगर',
    availability: 'रविवार',
    occupation: 'कृषी पदवीधर',
    areasOfInterest: ['पर्यावरण संवर्धन', 'सामाजिक कल्याण'],
    status: 'approved',
    adminNotes: 'सक्रिय कार्यकर्ते',
    createdAt: '2026-11-05 14:00:00',
  };

  const csv = formatVolunteersCsv([sampleVolunteer]);
  assert.equal(csv.charCodeAt(0), 0xFEFF, 'Must start with UTF-8 BOM');

  const lines = csv.substring(1).split('\r\n');
  assert.equal(
    lines[0],
    'ID,Date,Name,Phone,Email,Village,Taluka,District,Availability,Occupation,Areas of Interest,Status,Admin Notes'
  );

  // Phone should be sanitized against formula injection ('+91...)
  assert.ok(lines[1].includes("'+919876543210"));
  assert.ok(lines[1].includes('राहुल निकम'));
  assert.ok(lines[1].includes('कृषी पदवीधर'));
  assert.ok(lines[1].includes('पर्यावरण संवर्धन; सामाजिक कल्याण'));
  assert.ok(lines[1].includes('मंजूर (Approved)'));
  assert.ok(!csv.includes('ipAddress'), 'Sensitive ipAddress must not be exported');
});

test('ADM-08-CSV: Volunteer CSV exports only current filtered subset', () => {
  const volunteers: VolunteerRegistration[] = [
    {
      id: 1,
      fullName: 'अमित मोरे',
      phone: '9811111111',
      village: 'नादरपूर',
      taluka: 'कन्नड',
      district: 'छत्रपती संभाजीनगर',
      areasOfInterest: ['शिक्षण'],
      status: 'new',
      createdAt: '2026-11-01',
    },
    {
      id: 2,
      fullName: 'सुनील पवार',
      phone: '9822222222',
      village: 'हडस पिंपळगाव',
      taluka: 'कन्नड',
      district: 'छत्रपती संभाजीनगर',
      areasOfInterest: ['आरोग्यविषयक उपक्रम'],
      status: 'approved',
      createdAt: '2026-11-02',
    },
  ];

  // Simulate filter by status 'approved'
  const filtered = volunteers.filter((v) => v.status === 'approved');
  assert.equal(filtered.length, 1);

  const csv = formatVolunteersCsv(filtered);
  assert.ok(csv.includes('सुनील पवार'));
  assert.ok(!csv.includes('अमित मोरे'));
});

// ============================================================================
// 3. ADM-20: ANNOUNCEMENTS ACTIVE / EXPIRED FILTERING
// ============================================================================
test('ADM-20: Announcements Active / Expired filtering partitions announcements properly', () => {
  const referenceDate = new Date(2026, 10, 15); // 2026-11-15

  const announcements: AnnouncementItem[] = [
    {
      id: 'ann-future',
      title: 'आगामी वृक्षारोपण मोहीम',
      titleEn: 'Upcoming Tree Plantation Drive',
      date: '२० नोव्हेंबर २०२६',
      dateEn: 'November 20, 2026',
      isUpcoming: true,
      category: 'पर्यावरण संवर्धन',
      summary: 'सर्व नागरिकांना आवाहन',
      summaryEn: 'Invitation to all citizens',
      content: 'सविस्तर तपशील',
      contentEn: 'Full details',
      published: true,
    },
    {
      id: 'ann-past',
      title: 'आरोग्य शिबीर संपन्न',
      titleEn: 'Health Camp Concluded',
      date: '१२ ऑक्टोबर २०२६',
      dateEn: 'October 12, 2026',
      isUpcoming: true, // past date
      category: 'आरोग्यविषयक उपक्रम',
      summary: 'शिबीर संपन्न झाले',
      summaryEn: 'Camp concluded successfully',
      content: 'अहवाल',
      contentEn: 'Report',
      published: true,
    },
    {
      id: 'ann-completed-flag',
      title: 'क्रीडा महोत्सव',
      titleEn: 'Sports Festival',
      date: '२५ नोव्हेंबर २०२६', // future date, but marked completed
      dateEn: 'November 25, 2026',
      isUpcoming: false,
      category: 'सामाजिक कल्याण',
      summary: 'क्रीडा महोत्सव',
      summaryEn: 'Sports fest',
      content: 'माहिती',
      contentEn: 'Info',
      published: true,
    },
    {
      id: 'ann-ongoing-nodate',
      title: 'CSC बाल विद्यालय प्रवेश सुरू',
      titleEn: 'CSC Bal Vidyalaya Admissions Open',
      date: '',
      dateEn: '',
      isUpcoming: true, // ongoing notice with no expiry date
      category: 'शिक्षण',
      summary: 'प्रवेश सुरू आहेत',
      summaryEn: 'Admissions are open',
      content: 'माहिती',
      contentEn: 'Info',
      published: true,
    },
  ];

  // Active filter tab
  const activeList = announcements.filter((a) => isAnnouncementActive(a, referenceDate));
  // Expired filter tab
  const expiredList = announcements.filter((a) => !isAnnouncementActive(a, referenceDate));

  assert.equal(activeList.length, 2, 'Should have 2 active announcements');
  assert.equal(expiredList.length, 2, 'Should have 2 expired announcements');

  assert.ok(activeList.some((a) => a.id === 'ann-future'), 'Future date is active');
  assert.ok(activeList.some((a) => a.id === 'ann-ongoing-nodate'), 'Ongoing notice without date is active');

  assert.ok(expiredList.some((a) => a.id === 'ann-past'), 'Past date is expired');
  assert.ok(expiredList.some((a) => a.id === 'ann-completed-flag'), 'isUpcoming: false is expired');
});
