/**
 * Pure validation and filtering logic for ShriKrushna Sanstha
 * Adheres to rural bandwidth, sanitization, and category indexing.
 */

/**
 * Sanitizes input text by removing potentially malicious tags or scripts.
 */
export function sanitizeText(input: string): string {
  if (!input) return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export interface ContactFormData {
  name: string;
  contact: string; // phone or email
  subject: string;
  message: string;
}

export interface ContactValidationResult {
  isValid: boolean;
  errors: Partial<Record<keyof ContactFormData, string>>;
  sanitized: ContactFormData;
}

/**
 * Validates and sanitizes contact form submissions
 */
export function validateContactForm(data: ContactFormData): ContactValidationResult {
  const sanitized: ContactFormData = {
    name: sanitizeText(data.name || ''),
    contact: sanitizeText(data.contact || ''),
    subject: sanitizeText(data.subject || ''),
    message: sanitizeText(data.message || ''),
  };

  const errors: Partial<Record<keyof ContactFormData, string>> = {};

  if (!sanitized.name || sanitized.name.length < 2) {
    errors.name = 'कृपया तुमचे पूर्ण नाव प्रविष्ट करा (किमान २ अक्षरे).';
  }

  if (!sanitized.contact) {
    errors.contact = 'कृपया संपर्क क्रमांक किंवा ईमेल पत्ता प्रविष्ट करा.';
  } else {
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitized.contact);
    const isIndianPhone = /^(\+91[\s-]?)?[6789]\d{9}$/.test(sanitized.contact.replace(/[\s-]/g, ''));
    if (!isEmail && !isIndianPhone) {
      errors.contact = 'वैध १०-अंकी भारतीय मोबाईल क्रमांक किंवा वैध ईमेल पत्ता प्रविष्ट करा.';
    }
  }

  if (!sanitized.subject || sanitized.subject.length < 3) {
    errors.subject = 'कृपया संदेशाचा विषय लिहा (किमान ३ अक्षरे).';
  }

  if (!sanitized.message || sanitized.message.length < 5) {
    errors.message = 'कृपया तुमचा सविस्तर संदेश लिहा (किमान ५ अक्षरे).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

export interface VolunteerFormData {
  fullName: string;
  phone: string;
  email?: string;
  village: string;
  taluka?: string;
  district?: string;
  ageBracket?: string;
  gender?: string;
  areasOfInterest: string[];
  availability?: string;
  message?: string;
}

export interface VolunteerValidationResult {
  isValid: boolean;
  errors: Partial<Record<keyof VolunteerFormData, string>>;
  sanitized: VolunteerFormData;
}

/**
 * Validates and sanitizes volunteer registration submissions
 */
export function validateVolunteerForm(data: VolunteerFormData): VolunteerValidationResult {
  const sanitized: VolunteerFormData = {
    fullName: sanitizeText(data.fullName || ''),
    phone: sanitizeText(data.phone || '').replace(/[\s-]/g, ''),
    email: data.email ? sanitizeText(data.email).trim() : '',
    village: sanitizeText(data.village || ''),
    taluka: sanitizeText(data.taluka || 'कन्नड'),
    district: sanitizeText(data.district || 'छत्रपती संभाजीनगर'),
    ageBracket: data.ageBracket ? sanitizeText(data.ageBracket) : '',
    gender: data.gender ? sanitizeText(data.gender) : '',
    areasOfInterest: Array.isArray(data.areasOfInterest)
      ? data.areasOfInterest.map((a) => sanitizeText(a)).filter(Boolean)
      : [],
    availability: data.availability ? sanitizeText(data.availability) : '',
    message: data.message ? sanitizeText(data.message) : '',
  };

  const errors: Partial<Record<keyof VolunteerFormData, string>> = {};

  if (!sanitized.fullName || sanitized.fullName.length < 2) {
    errors.fullName = 'कृपया तुमचे पूर्ण नाव प्रविष्ट करा (किमान २ अक्षरे).';
  }

  if (!sanitized.phone) {
    errors.phone = 'कृपया मोबाईल क्रमांक प्रविष्ट करा.';
  } else {
    const isIndianPhone = /^(\+91)?[6789]\d{9}$/.test(sanitized.phone);
    if (!isIndianPhone) {
      errors.phone = 'कृपया वैध १०-अंकी भारतीय मोबाईल क्रमांक प्रविष्ट करा.';
    }
  }

  if (sanitized.email) {
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitized.email);
    if (!isEmail) {
      errors.email = 'कृपया वैध ईमेल पत्ता प्रविष्ट करा किंवा रिकामे ठेवा.';
    }
  }

  if (!sanitized.village || sanitized.village.length < 2) {
    errors.village = 'कृपया गाव / शहर प्रविष्ट करा.';
  }

  if (sanitized.areasOfInterest.length === 0) {
    errors.areasOfInterest = 'कृपया किमान एक आवडते क्षेत्र निवडा.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

export {
  isYouTubeUrl,
  isDirectVideoUrl,
  isValidHttpUrl,
  validateVideoSourceUrl,
  type VideoSourceChoice,
  type VideoUrlValidationResult,
} from './youtube.ts';

/**
 * Validates external or relative URLs for links (schemes, social, reports).
 * Accepts only http(s) absolute URLs and relative uploads paths.
 * Rejects javascript:, data:, and all other dangerous protocols.
 */
export function isSafeLinkUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#' || trimmed.toLowerCase() === 'javascript:void(0)') {
    return false;
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return false;
  }

  if (trimmed.includes('\0') || lower.includes('%00')) {
    return false;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }

  return /^\/?(?:backend-php-mysql\/)?uploads\/[a-zA-Z0-9_\-\/.]+/i.test(trimmed);
}

/**
 * Determines whether a report PDF URL is valid, real, and downloadable.
 * Accepts only http(s) absolute URLs and relative uploads paths ending in .pdf.
 * Rejects javascript:, data:, and non-downloadable placeholders.
 */
export function isReportPdfAvailable(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#' || trimmed.toLowerCase() === 'javascript:void(0)') {
    return false;
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return false;
  }

  if (trimmed.includes('\0') || lower.includes('%00')) {
    return false;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }

  return /^\/?(?:backend-php-mysql\/)?uploads\/[a-zA-Z0-9_\-\/.]+\.pdf$/i.test(trimmed);
}

/**
 * Returns the appropriate bilingual notice message when a report PDF is unavailable.
 */
export function getReportUnavailableNotice(reportTitle: string, lang: 'mr' | 'en'): string {
  const safeTitle = (reportTitle || '').trim();
  return lang === 'mr'
    ? `'${safeTitle}' या अहवालाची डिजिटल प्रत (PDF) लवकरच उपलब्ध होईल.`
    : `The digital PDF copy for '${safeTitle}' will be available soon.`;
}

/**
 * Defense-in-depth validator for Google Maps iframe embed URLs.
 * Matches backend contact.php validation (https + www.google.com/maps.google.com + /maps/embed).
 */
export function isSafeGoogleMapEmbedUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500 || trimmed.includes('<') || trimmed.includes('>')) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return (
      parsed.protocol === 'https:' &&
      (host === 'www.google.com' || host === 'maps.google.com') &&
      parsed.pathname.startsWith('/maps/embed')
    );
  } catch {
    return false;
  }
}



