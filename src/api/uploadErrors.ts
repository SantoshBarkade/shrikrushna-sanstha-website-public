export interface UploadErrorResult {
  code: string;
  messageMr: string;
  messageEn: string;
  status?: number;
}

/**
 * Centralized mapping of raw errors, HTTP status codes, and exceptions into plain bilingual feedback.
 * No technical jargon, no ports, no signatures, Marathi first.
 */
export function mapUploadError(err: unknown, status?: number): UploadErrorResult {
  const rawMsg =
    err instanceof Error
      ? err.message
      : typeof (err as { message?: unknown } | null)?.message === 'string'
      ? (err as { message: string }).message
      : String(err || '');
  const lowerMsg = rawMsg.toLowerCase();
  const resolvedStatus =
    typeof status === 'number'
      ? status
      : typeof (err as { status?: unknown } | null)?.status === 'number'
      ? (err as { status: number }).status
      : undefined;
  const resolvedCode =
    typeof (err as { code?: unknown } | null)?.code === 'string'
      ? (err as { code: string }).code
      : undefined;

  // 1. Explicit cancellation / abort
  if (
    resolvedCode === 'UPLOAD_ABORTED' ||
    rawMsg.includes('aborted') ||
    rawMsg.includes('Upload aborted') ||
    rawMsg.includes('रद्द')
  ) {
    return {
      code: 'UPLOAD_ABORTED',
      messageMr: 'अपलोड रद्द केले.',
      messageEn: 'Upload cancelled.',
      status: 0,
    };
  }

  // 2. Authentication failure (401 / 403)
  if (
    resolvedCode === 'AUTH_REQUIRED' ||
    resolvedStatus === 401 ||
    resolvedStatus === 403 ||
    rawMsg.includes('लॉगिन आवश्यक') ||
    rawMsg.includes('Unauthorized')
  ) {
    return {
      code: 'AUTH_REQUIRED',
      messageMr: 'प्रशासकीय सत्र समाप्त झाले. कृपया पुन्हा लॉगिन करा.',
      messageEn: 'Session expired. Please log in again.',
      status: resolvedStatus || 401,
    };
  }

  // 3. HEIC / HEIF image format
  if (
    resolvedCode === 'UNSUPPORTED_HEIC' ||
    rawMsg.includes('UNSUPPORTED_HEIC') ||
    rawMsg.includes('HEIC') ||
    rawMsg.includes('heic') ||
    rawMsg.includes('.heif')
  ) {
    return {
      code: 'UNSUPPORTED_HEIC',
      messageMr: "HEIC फोटो थेट अपलोड करता येत नाही. फोटो JPG म्हणून सेव्ह करा किंवा कॅमेरा सेटिंग्जमध्ये 'Most Compatible' निवडा.",
      messageEn: "HEIC photos cannot be uploaded directly. Save the photo as JPG, or set Camera formats to 'Most Compatible'.",
      status: 415,
    };
  }

  // 4. SVG / SVGZ blocked for XSS security
  if (
    resolvedCode === 'UNSUPPORTED_SVG' ||
    rawMsg.includes('SVG') ||
    rawMsg.includes('.svg') ||
    rawMsg.includes('image/svg+xml')
  ) {
    return {
      code: 'UNSUPPORTED_SVG',
      messageMr: 'SVG फाइल सुरक्षिततेच्या कारणास्तव अपलोड करता येत नाही. कृपया JPG, PNG, WebP किंवा GIF फोटो निवडा.',
      messageEn: 'SVG files cannot be uploaded for security reasons. Please choose a JPG, PNG, WebP, or GIF image.',
      status: 415,
    };
  }

  // 5. Unreadable / Corrupt PDF
  if (
    resolvedCode === 'UNREADABLE_PDF' ||
    rawMsg.includes('PDF फाईल वाचता आली नाही') ||
    rawMsg.includes('अवैध PDF') ||
    (resolvedStatus === 415 && (rawMsg.includes('PDF') || rawMsg.includes('pdf')))
  ) {
    return {
      code: 'UNREADABLE_PDF',
      messageMr: 'ही PDF फाईल वाचता आली नाही. दुसरी PDF निवडा किंवा फाईल पुन्हा सेव्ह करून पाहा.',
      messageEn: 'This PDF could not be read. Choose another PDF or save the file again.',
      status: 415,
    };
  }

  // 5b. Unsupported or malformed MP4 video (handle before generic image 415 fallback)
  if (
    resolvedCode === 'UNSUPPORTED_VIDEO' ||
    ((!resolvedStatus || resolvedStatus === 415) &&
      (lowerMsg.includes('video/mp4') ||
        lowerMsg.includes('.mp4') ||
        lowerMsg.includes('mp4') ||
        lowerMsg.includes('video') ||
        rawMsg.includes('व्हिडिओ')))
  ) {
    return {
      code: 'UNSUPPORTED_VIDEO',
      messageMr: 'ही व्हिडिओ फाइल समर्थित नाही. कृपया वैध .mp4 व्हिडिओ फाइल निवडा.',
      messageEn: 'This video file is not supported. Please choose a valid .mp4 video file.',
      status: 415,
    };
  }

  // 6. Empty / malformed client file
  if (resolvedCode === 'EMPTY_FILE' || rawMsg.includes('रिक्त किंवा अमान्य')) {
    return {
      code: 'EMPTY_FILE',
      messageMr: 'निवडलेली फाइल रिक्त किंवा अमान्य आहे. कृपया वैध फाइल निवडा.',
      messageEn: 'The selected file is empty or invalid. Please choose a valid file.',
      status: 400,
    };
  }

  // 7. Payload / File Size Limit Exceeded (413 or size messages)
  if (
    resolvedCode === 'FILE_TOO_LARGE' ||
    resolvedStatus === 413 ||
    rawMsg.includes('413') ||
    rawMsg.includes('मर्यादेपेक्षा जास्त') ||
    rawMsg.includes('exceed') ||
    rawMsg.includes('size limit') ||
    rawMsg.includes('post_max_size')
  ) {
    return {
      code: 'FILE_TOO_LARGE',
      messageMr: 'फाइल आकार जास्त आहे. (फोटो कमाल ५MB, PDF कमाल १५MB, व्हिडिओ कमाल १००MB).',
      messageEn: 'File size exceeds limit. (Photos max 5MB, PDFs max 15MB, Videos max 100MB).',
      status: 413,
    };
  }

  // 8. General Unsupported Format (415)
  if (
    resolvedCode === 'UNSUPPORTED_FORMAT' ||
    resolvedCode === 'UNSUPPORTED_IMAGE' ||
    resolvedStatus === 415 ||
    rawMsg.includes('415') ||
    rawMsg.includes('फॉरमॅट') ||
    rawMsg.includes('format') ||
    rawMsg.includes('समर्थित नाही')
  ) {
    return {
      code: 'UNSUPPORTED_FORMAT',
      messageMr: "ही फाईल समर्थित नाही. JPG, PNG, WebP किंवा GIF फोटो निवडा. (iPhone: कॅमेरा सेटिंग्जमध्ये 'Most Compatible' निवडा.)",
      messageEn: "This file is not supported. Please choose a JPG, PNG, WebP, or GIF photo. (iPhone: set Camera formats to 'Most Compatible'.)",
      status: 415,
    };
  }

  // 9. Server Internal Error (5xx except 504 gateway timeout) — check BEFORE network heuristics!
  if (resolvedStatus && resolvedStatus >= 500 && resolvedStatus !== 504) {
    return {
      code: 'SERVER_ERROR',
      messageMr: 'सर्व्हरवर अंतर्गत त्रुटी आली. कृपया पुन्हा प्रयत्न करा.',
      messageEn: 'Internal server error occurred. Please try again.',
      status: resolvedStatus,
    };
  }

  // 10. Real Network / Connection drops / Timeouts
  if (
    resolvedCode === 'NETWORK_TIMEOUT' ||
    rawMsg.includes('Network error') ||
    rawMsg.includes('Failed to fetch') ||
    rawMsg.includes('timed out') ||
    rawMsg.includes('Network request failed') ||
    resolvedStatus === 504 ||
    resolvedStatus === 408
  ) {
    return {
      code: 'NETWORK_TIMEOUT',
      messageMr: 'इंटरनेट किंवा सर्व्हरशी संपर्क तुटला. कृपया इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.',
      messageEn: 'The connection was lost. Please check your internet and try again.',
      status: resolvedStatus || 0,
    };
  }

  // 11. Specific clean message if provided by server (400 / 422 / 429)
  if (rawMsg && !rawMsg.includes('HTTP') && !rawMsg.includes('Error:') && !rawMsg.includes('{') && rawMsg.length < 300) {
    return {
      code: 'UPLOAD_FAILED',
      messageMr: rawMsg,
      messageEn: rawMsg,
      status: resolvedStatus || 400,
    };
  }

  return {
    code: 'UPLOAD_FAILED',
    messageMr: 'फाइल अपलोड अयशस्वी झाले. कृपया फाइल तपासा आणि पुन्हा प्रयत्न करा.',
    messageEn: 'File upload failed. Please verify file and try again.',
    status: resolvedStatus || 400,
  };
}

export function formatUploadErrorMessage(err: unknown, lang: 'mr' | 'en', status?: number): string {
  const mapped = mapUploadError(err, status);
  return lang === 'mr' ? mapped.messageMr : mapped.messageEn;
}
