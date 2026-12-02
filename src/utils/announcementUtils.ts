/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Announcements & Events Active/Expired Classification Utility (ADM-20)
 *
 * Rules:
 * 1. If announcement is explicitly marked `isUpcoming === false`, it is classified as 'expired' (संपन्न कार्यक्रम).
 * 2. If a calendar date is found (ISO YYYY-MM-DD, English '25 March 2025', or Marathi '२५ मार्च २०२५'):
 *    - Compare date with current reference date (at start-of-day 00:00:00).
 *    - If event date >= today: classified as 'active' (सक्रिय).
 *    - If event date < today: classified as 'expired' (मुदत संपलेली).
 * 3. Handling of missing or unparseable dates:
 *    - Institutional notices without explicit expiry dates are considered ongoing and active ('active').
 */

import type { AnnouncementItem } from '../types/index.ts';

const MARATHI_TO_ARABIC: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const MARATHI_MONTHS_MAP: Record<string, string> = {
  'जानेवारी': 'January',
  'फेब्रुवारी': 'February',
  'मार्च': 'March',
  'एप्रिल': 'April',
  'मे': 'May',
  'जून': 'June',
  'जुलै': 'July',
  'ऑगस्ट': 'August',
  'सप्टेंबर': 'September',
  'ऑक्टोबर': 'October',
  'नोव्हेंबर': 'November',
  'डिसेंबर': 'December',
};

/**
 * Parses an ISO, English, or Marathi date string into a Date object.
 * Returns null if the string cannot be parsed into a valid calendar date.
 */
export function parseAnnouncementDate(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  // 1. Try ISO date format (YYYY-MM-DD)
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }

  // 2. Normalize Marathi digits to Western digits
  let normalized = trimmed.replace(/[०-९]/g, (ch) => MARATHI_TO_ARABIC[ch] || ch);

  // 3. Normalize Marathi month names to English
  for (const [mrMonth, enMonth] of Object.entries(MARATHI_MONTHS_MAP)) {
    if (normalized.includes(mrMonth)) {
      normalized = normalized.replace(mrMonth, enMonth);
      break;
    }
  }

  // 4. Try native Date.parse
  const timestamp = Date.parse(normalized);
  if (!isNaN(timestamp)) {
    return new Date(timestamp);
  }

  return null;
}

/**
 * Determines whether an announcement is currently active or expired.
 * Reference date defaults to current system date/time.
 */
export function isAnnouncementActive(
  announcement: Pick<AnnouncementItem, 'isUpcoming' | 'date'> & { dateEn?: string },
  referenceDate: Date = new Date()
): boolean {
  // If explicitly flagged as not upcoming / completed, treat as expired
  if (announcement.isUpcoming === false) {
    return false;
  }

  // Attempt to parse date from dateEn or date
  const parsedDate = parseAnnouncementDate(announcement.dateEn) || parseAnnouncementDate(announcement.date);

  // If no date is present or unparseable, ongoing notices are considered active
  if (!parsedDate) {
    return true;
  }

  // Normalize reference date and target date to start of day (midnight)
  const refStart = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate()).getTime();
  const targetStart = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate()).getTime();

  return targetStart >= refStart;
}
