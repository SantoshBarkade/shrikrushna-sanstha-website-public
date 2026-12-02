/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Client-Side CSV Export Utility (RFC 4180 Compliant with UTF-8 BOM & Formula Injection Defense)
 *
 * Requirements:
 * - UTF-8 BOM (\uFEFF) for Microsoft Excel compatibility with Marathi Devanagari text.
 * - RFC 4180 escaping: fields with commas, double quotes, or newlines are enclosed in quotes.
 * - Double quotes inside fields are escaped by doubling them ("").
 * - Formula injection prevention: values starting with =, +, -, @, \t, or \r are sanitized by prepending a single quote (').
 * - Dates in filenames are standardized to YYYY-MM-DD.
 * - Strictly client-side: no external network requests or sensitive tracking data leakage.
 */

import type { ContactInquiry, InquiryStatus, VolunteerRegistration, VolunteerStatus } from '../types/index.ts';
import { getVolunteerStatusLabel, normalizeVolunteerStatus } from '../admin/volunteers/volunteerStatuses.ts';

/**
 * Returns YYYY-MM-DD datestamp for consistent export filenames.
 */
export function getExportDateStamp(d: Date = new Date()): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Regular expression matching CSV formula injection triggers:
 * - Any string starting with optional whitespace or control characters followed by =, +, -, @
 * - Any string starting with tab (\t), carriage return (\r), or line feed (\n)
 */
export const FORMULA_TRIGGER_REGEX = /^([\x00-\x20\s]*[=\+\-@]|[\t\r\n])/;

/**
 * Sanitizes a single cell value for CSV formatting:
 * 1. Converts null/undefined to empty string.
 * 2. Defends against CSV / Formula Injection (DDE) if cell begins with =, +, -, @,
 *    or leading whitespace/control characters followed by formula operators,
 *    or leading tab, CR, LF.
 * 3. Escapes according to RFC 4180 rules if cell contains quotes, commas, CRLF, or LF.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  let str = String(value);

  // Defend against CSV formula injection (OWASP guideline)
  // If value starts with formula trigger characters or whitespace-prefixed operators, prepend single quote
  if (FORMULA_TRIGGER_REGEX.test(str)) {
    str = `'${str}`;
  }

  // RFC 4180 check: wrap in quotes if contains comma, double quote, CR, or LF
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Generates an RFC 4180 CSV string with a leading UTF-8 BOM.
 */
export function generateCsv(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): string {
  const headerLine = headers.map(sanitizeCsvCell).join(',');
  const rowLines = rows.map((row) => row.map(sanitizeCsvCell).join(','));
  return '\uFEFF' + [headerLine, ...rowLines].join('\r\n');
}

/**
 * Initiates a browser file download of CSV content using a temporary anchor link.
 * Does not transmit data outside the browser session.
 */
export function downloadCsv(filename: string, csvContent: string): void {
  const contentWithBom = csvContent.startsWith('\uFEFF') ? csvContent : '\uFEFF' + csvContent;
  const blob = new Blob([contentWithBom], { type: 'text/csv;charset=utf-8;' });

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Delayed cleanup to ensure browser has initiated the download before revoking the Blob URL
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Safe fallback if context was torn down
      }
    }, 1000);
  }
}

/**
 * Translates inquiry status for administrative export clarity.
 */
export function formatInquiryStatusForExport(status: InquiryStatus): string {
  switch (status) {
    case 'new': return 'नवीन (New/Unread)';
    case 'read': return 'वाचलेले (Read)';
    case 'replied': return 'उत्तरे दिलेले (Replied)';
    case 'archived': return 'अभिलेखात (Archived)';
    default: return status || '';
  }
}

/**
 * Translates volunteer status for administrative export clarity.
 */
export function formatVolunteerStatusForExport(status: VolunteerStatus): string {
  const norm = normalizeVolunteerStatus(status);
  const mr = getVolunteerStatusLabel(norm, 'mr');
  const en = getVolunteerStatusLabel(norm, 'en');
  return `${mr} (${en})`;
}

/**
 * Formats inquiries dataset into RFC 4180 CSV string.
 * Required fields:
 * - ID
 * - Date (createdAt)
 * - Name (fullName)
 * - Contact detail (contactDetail)
 * - Subject (subject)
 * - Message (message)
 * - Status (status)
 * - Replied date (repliedAt)
 */
export function formatInquiriesCsv(inquiries: ContactInquiry[]): string {
  const headers = [
    'ID',
    'Date',
    'Name',
    'Contact Detail',
    'Subject',
    'Message',
    'Status',
    'Replied Date',
  ];

  const rows = inquiries.map((inq) => [
    inq.id,
    inq.createdAt || '',
    inq.fullName || '',
    inq.contactDetail || '',
    inq.subject || '',
    inq.message || '',
    formatInquiryStatusForExport(inq.status),
    inq.repliedAt || '',
  ]);

  return generateCsv(headers, rows);
}

/**
 * Formats volunteers dataset into RFC 4180 CSV string.
 * Strictly includes only necessary administrative fields:
 * - ID
 * - Date (createdAt)
 * - Name (fullName)
 * - Phone (phone)
 * - Email (email)
 * - Village (village)
 * - Taluka (taluka)
 * - District (district)
 * - Availability (availability)
 * - Occupation (occupation)
 * - Areas of interest (areasOfInterest)
 * - Status (status)
 * - Admin notes (adminNotes)
 */
export function formatVolunteersCsv(volunteers: VolunteerRegistration[]): string {
  const headers = [
    'ID',
    'Date',
    'Name',
    'Phone',
    'Email',
    'Village',
    'Taluka',
    'District',
    'Availability',
    'Occupation',
    'Areas of Interest',
    'Status',
    'Admin Notes',
  ];

  const rows = volunteers.map((vol) => [
    vol.id,
    vol.createdAt || '',
    vol.fullName || '',
    vol.phone || '',
    vol.email || '',
    vol.village || '',
    vol.taluka || '',
    vol.district || '',
    vol.availability || '',
    vol.occupation || '',
    Array.isArray(vol.areasOfInterest) ? vol.areasOfInterest.join('; ') : (vol.areasOfInterest || ''),
    formatVolunteerStatusForExport(vol.status),
    vol.adminNotes || '',
  ]);

  return generateCsv(headers, rows);
}

/**
 * Downloads contact inquiries as a CSV file.
 */
export function exportInquiriesCsv(inquiries: ContactInquiry[], filename?: string): void {
  const finalFilename = filename || `shrikrushna_inquiries_${getExportDateStamp()}.csv`;
  const csv = formatInquiriesCsv(inquiries);
  downloadCsv(finalFilename, csv);
}

/**
 * Downloads volunteer registrations as a CSV file.
 */
export function exportVolunteersCsv(volunteers: VolunteerRegistration[], filename?: string): void {
  const finalFilename = filename || `shrikrushna_volunteers_${getExportDateStamp()}.csv`;
  const csv = formatVolunteersCsv(volunteers);
  downloadCsv(finalFilename, csv);
}
