import { validateVideoSourceUrl, type VideoSourceChoice } from './youtube.ts';

export type AdminLang = 'mr' | 'en';

export type FieldErrorMap<K extends string = string> = Partial<Record<K, string>>;

const UPLOAD_IMAGE_RELATIVE_REGEX =
  /^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(announcements|events|gallery|initiatives|officials|pages|reports|schemes|government_schemes|videos|general)\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i;

const UPLOAD_PDF_RELATIVE_REGEX =
  /^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(reports|schemes|government_schemes|pages|general)\/[a-zA-Z0-9_-]+\.pdf$/i;

const UPLOAD_VIDEO_RELATIVE_REGEX =
  /^(?:\/backend-php-mysql|\/uploads|backend-php-mysql|uploads)?\/?(?:uploads\/)?(videos|general)\/[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v)$/i;

const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const HOSTNAME_REGEX = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_CHARS_REGEX = /^[+\d\s().-]+$/;
const DATE_YMD_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

function msg(lang: AdminLang, mr: string, en: string): string {
  return lang === 'mr' ? mr : en;
}

export function isValidPublicHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host || /\s/.test(host)) {
    return false;
  }
  if (IPV4_REGEX.test(host)) {
    return host.split('.').every((octet) => {
      const n = Number(octet);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
  }
  if (!host.includes('.') || host.startsWith('.') || host.endsWith('.') || host.includes('..')) {
    return false;
  }
  return HOSTNAME_REGEX.test(host);
}

export function isAllowedRelativeUploadImageUrl(value: string): boolean {
  return UPLOAD_IMAGE_RELATIVE_REGEX.test(value.trim());
}

export function isAllowedRelativeUploadPdfUrl(value: string): boolean {
  return UPLOAD_PDF_RELATIVE_REGEX.test(value.trim());
}

export function isAllowedRelativeUploadVideoUrl(value: string): boolean {
  return UPLOAD_VIDEO_RELATIVE_REGEX.test(value.trim());
}

export function validateExternalHttpsUrl(
  value: string,
  lang: AdminLang,
  options: {
    required?: boolean;
    maxLength?: number;
    labelMr?: string;
    labelEn?: string;
  } = {}
): string | null {
  const {
    required = false,
    maxLength = 500,
    labelMr = 'लिंक',
    labelEn = 'URL',
  } = options;
  const trimmed = value.trim();

  if (!trimmed) {
    if (required) {
      return msg(lang, `${labelMr} आवश्यक आहे.`, `${labelEn} is required.`);
    }
    return null;
  }

  if (trimmed.length > maxLength) {
    return msg(
      lang,
      `${labelMr} ${maxLength} अक्षरांपेक्षा लहान असावी.`,
      `${labelEn} must be ${maxLength} characters or fewer.`
    );
  }

  if (/[\s<>"']/.test(trimmed)) {
    return msg(
      lang,
      `${labelMr} मध्ये रिकामी जागा किंवा अवैध चिन्हे असू शकत नाहीत.`,
      `${labelEn} cannot contain spaces or invalid characters.`
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return msg(
      lang,
      `${labelMr} साठी संपूर्ण वैध HTTPS लिंक प्रविष्ट करा (उदा. https://example.com).`,
      `Enter a valid HTTPS ${labelEn} (e.g. https://example.com).`
    );
  }

  if (parsed.protocol !== 'https:') {
    return msg(
      lang,
      `सुरक्षेसाठी ${labelMr} https:// ने सुरू होणे आवश्यक आहे.`,
      `For security, ${labelEn} must use https://.`
    );
  }

  if (!isValidPublicHostname(parsed.hostname)) {
    return msg(
      lang,
      `${labelMr} मध्ये वैध डोमेन नाव (उदा. example.com) आवश्यक आहे.`,
      `${labelEn} must include a valid domain name (e.g. example.com).`
    );
  }

  return null;
}

export function validateImageSourceUrl(
  value: string,
  lang: AdminLang,
  options: {
    required?: boolean;
    maxLength?: number;
    labelMr?: string;
    labelEn?: string;
  } = {}
): string | null {
  const {
    required = false,
    maxLength = 1000,
    labelMr = 'छायाचित्र लिंक',
    labelEn = 'Image URL',
  } = options;
  const trimmed = value.trim();

  if (!trimmed) {
    if (required) {
      return msg(lang, `${labelMr} आवश्यक आहे.`, `${labelEn} is required.`);
    }
    return null;
  }

  if (trimmed.toLowerCase().startsWith('data:')) {
    return msg(
      lang,
      'थेट Base64 डेटा अनुमत नाही. कृपया सर्व्हरवर फोटो अपलोड करा किंवा https:// लिंक वापरा.',
      'Raw Base64 image data is not allowed. Please upload the file or use an https:// link.'
    );
  }

  if (isAllowedRelativeUploadImageUrl(trimmed)) {
    return null;
  }

  if (trimmed.startsWith('/') || trimmed.startsWith('uploads/') || trimmed.startsWith('backend-php-mysql/')) {
    return msg(
      lang,
      'अवैध सर्व्हर अपलोड मार्ग. कृपया वैध फोटो अपलोड करा किंवा संपूर्ण https:// लिंक वापरा.',
      'Invalid server upload path. Please upload a valid JPG/PNG/WebP/GIF file or provide an https:// URL.'
    );
  }

  return validateExternalHttpsUrl(trimmed, lang, {
    required,
    maxLength,
    labelMr,
    labelEn,
  });
}

export function validatePdfSourceUrl(
  value: string,
  lang: AdminLang,
  options: {
    required?: boolean;
    maxLength?: number;
    labelMr?: string;
    labelEn?: string;
  } = {}
): string | null {
  const {
    required = false,
    maxLength = 1000,
    labelMr = 'PDF लिंक',
    labelEn = 'PDF URL',
  } = options;
  const trimmed = value.trim();

  if (!trimmed) {
    if (required) {
      return msg(lang, `${labelMr} आवश्यक आहे.`, `${labelEn} is required.`);
    }
    return null;
  }

  if (isAllowedRelativeUploadPdfUrl(trimmed)) {
    return null;
  }

  if (trimmed.startsWith('/') || trimmed.startsWith('uploads/') || trimmed.startsWith('backend-php-mysql/')) {
    return msg(
      lang,
      'अवैध PDF अपलोड मार्ग. कृपया सर्व्हरवर PDF अपलोड करा किंवा वैध https:// लिंक वापरा.',
      'Invalid PDF upload path. Please upload a valid PDF or provide an https:// URL.'
    );
  }

  return validateExternalHttpsUrl(trimmed, lang, {
    required,
    maxLength,
    labelMr,
    labelEn,
  });
}

export function validateGoogleMapsEmbedUrl(value: string, lang: AdminLang): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const baseError = validateExternalHttpsUrl(trimmed, lang, {
    maxLength: 1000,
    labelMr: 'गुगल मॅप एम्बेड लिंक',
    labelEn: 'Google Maps embed URL',
  });
  if (baseError) {
    return baseError;
  }

  const parsed = new URL(trimmed);
  const host = parsed.hostname.toLowerCase();
  if ((host !== 'www.google.com' && host !== 'maps.google.com') || !parsed.pathname.startsWith('/maps/embed')) {
    return msg(
      lang,
      'कृपया https://www.google.com/maps/embed किंवा https://maps.google.com/maps/embed ने सुरू होणारी वैध लिंक वापरा.',
      'Please enter a valid embed URL starting with https://www.google.com/maps/embed or https://maps.google.com/maps/embed.'
    );
  }

  return null;
}

export function validateEmail(value: string, lang: AdminLang, required = true): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? msg(lang, 'ईमेल पत्ता आवश्यक आहे.', 'Email address is required.') : null;
  }
  if (trimmed.length > 150 || !EMAIL_REGEX.test(trimmed)) {
    return msg(
      lang,
      'कृपया वैध ईमेल पत्ता प्रविष्ट करा (उदा. info@organization.org).',
      'Please enter a valid email address (e.g. info@organization.org).'
    );
  }
  return null;
}

export function validatePhone(
  value: string,
  lang: AdminLang,
  required = true,
  labelMr = 'संपर्क क्रमांक',
  labelEn = 'Phone number'
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? msg(lang, `${labelMr} आवश्यक आहे.`, `${labelEn} is required.`) : null;
  }
  if (!PHONE_ALLOWED_CHARS_REGEX.test(trimmed)) {
    return msg(
      lang,
      `${labelMr} मध्ये केवळ अंक, +, -, ( ) आणि रिकामी जागा वापरता येतील.`,
      `${labelEn} may only contain digits, +, -, (), and spaces.`
    );
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return msg(
      lang,
      `${labelMr} मध्ये ७ ते १५ अंक असणे आवश्यक आहे.`,
      `${labelEn} must contain between 7 and 15 digits.`
    );
  }
  return null;
}

export function validateRequiredText(
  value: string,
  lang: AdminLang,
  labelMr: string,
  labelEn: string,
  maxLength?: number
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return msg(lang, `${labelMr} आवश्यक आहे.`, `${labelEn} is required.`);
  }
  if (maxLength && trimmed.length > maxLength) {
    return msg(
      lang,
      `${labelMr} ${maxLength} अक्षरांपेक्षा लहान असावे.`,
      `${labelEn} must be ${maxLength} characters or fewer.`
    );
  }
  return null;
}

export function validateDateYmd(
  value: string,
  lang: AdminLang,
  options: {
    required?: boolean;
    labelMr?: string;
    labelEn?: string;
  } = {}
): string | null {
  const { required = false, labelMr = 'तारीख', labelEn = 'Date' } = options;
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? msg(lang, `${labelMr} आवश्यक आहे.`, `${labelEn} is required.`) : null;
  }
  const match = DATE_YMD_REGEX.exec(trimmed);
  if (!match) {
    return msg(
      lang,
      `${labelMr} YYYY-MM-DD स्वरूपात असणे आवश्यक आहे.`,
      `${labelEn} must be in YYYY-MM-DD format.`
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return msg(lang, `${labelMr} वैध नाही.`, `${labelEn} is not a valid calendar date.`);
  }
  return null;
}

export function validateDateRange(
  startDate: string,
  endDate: string,
  lang: AdminLang,
  startRequired = true
): { startError: string | null; endError: string | null } {
  const startError = validateDateYmd(startDate, lang, {
    required: startRequired,
    labelMr: 'सुरुवातीची तारीख',
    labelEn: 'Start date',
  });
  const endError = validateDateYmd(endDate, lang, {
    required: false,
    labelMr: 'समाप्तीची तारीख',
    labelEn: 'End date',
  });

  if (!startError && !endError && startDate.trim() && endDate.trim()) {
    if (endDate.trim() < startDate.trim()) {
      return {
        startError: null,
        endError: msg(
          lang,
          'समाप्तीची तारीख सुरुवातीच्या तारखेपेक्षा आधीची असू शकत नाही.',
          'End date cannot be earlier than start date.'
        ),
      };
    }
  }

  return { startError, endError };
}

export function validateNonNegativeInt(
  value: string | number,
  lang: AdminLang,
  labelMr = 'क्रम (Display Order)',
  labelEn = 'Display order',
  max = 100000
): string | null {
  const raw = typeof value === 'number' ? String(value) : value.trim();
  if (raw === '') {
    return msg(lang, `${labelMr} ० किंवा त्यापेक्षा मोठा पूर्णांक असावा.`, `${labelEn} must be 0 or greater.`);
  }
  if (!/^-?\d+$/.test(raw)) {
    return msg(lang, `${labelMr} पूर्णांक असणे आवश्यक आहे.`, `${labelEn} must be a whole number.`);
  }
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num < 0 || num > max) {
    return msg(
      lang,
      `${labelMr} ० ते ${max} दरम्यान असावा.`,
      `${labelEn} must be between 0 and ${max}.`
    );
  }
  return null;
}

export function validateVideoSourceInput(
  url: string,
  choice: VideoSourceChoice,
  lang: AdminLang
): string | null {
  const trimmed = url.trim();
  if (!trimmed) {
    if (choice === 'upload') {
      return msg(
        lang,
        'कृपया संगणकावरून .mp4 व्हिडिओ फाईल अपलोड करा.',
        'Please upload an .mp4 video file from your device.'
      );
    }
    return msg(lang, 'व्हिडिओ लिंक आवश्यक आहे.', 'Video URL is required.');
  }

  if (choice === 'upload') {
    if (isAllowedRelativeUploadVideoUrl(trimmed)) {
      return null;
    }
    if (trimmed.startsWith('/')) {
      return msg(
        lang,
        'अवैध अपलोड केलेली व्हिडिओ फाईल लिंक. कृपया पुन्हा व्हिडिओ अपलोड करा.',
        'Invalid uploaded video path. Please upload the video file again.'
      );
    }
    const httpsErr = validateExternalHttpsUrl(trimmed, lang, {
      maxLength: 500,
      labelMr: 'व्हिडिओ लिंक',
      labelEn: 'Video URL',
    });
    if (httpsErr) {
      return httpsErr;
    }
    if (!/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(trimmed)) {
      return msg(
        lang,
        'अपलोड केलेली व्हिडिओ लिंक .mp4, .webm, .mov किंवा .m4v असावी.',
        'Uploaded video URL must end with .mp4, .webm, .mov, or .m4v.'
      );
    }
    return null;
  }

  const httpsErr = validateExternalHttpsUrl(trimmed, lang, {
    maxLength: 500,
    labelMr: 'व्हिडिओ लिंक',
    labelEn: 'Video URL',
  });
  if (httpsErr) {
    return httpsErr;
  }

  const ytValidation = validateVideoSourceUrl(trimmed, choice);
  if (!ytValidation.isValid) {
    return lang === 'mr'
      ? ytValidation.errorMr || 'अवैध व्हिडिओ लिंक.'
      : ytValidation.errorEn || 'Invalid video link.';
  }

  return null;
}

export function hasFieldErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some((val) => Boolean(val && val.trim()));
}
