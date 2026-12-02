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
  const rawMsg = err instanceof Error ? err.message : String(err || '');

  // 1. Explicit cancellation / abort
  if (rawMsg.includes('aborted') || rawMsg.includes('Upload aborted') || rawMsg.includes('रद्द')) {
    return {
      code: 'UPLOAD_ABORTED',
      messageMr: 'अपलोड रद्द केले.',
      messageEn: 'Upload cancelled.',
      status: 0,
    };
  }

  // 2. Authentication failure (401 / 403)
  if (status === 401 || status === 403 || rawMsg.includes('लॉगिन आवश्यक') || rawMsg.includes('Unauthorized')) {
    return {
      code: 'AUTH_REQUIRED',
      messageMr: 'प्रशासकीय सत्र समाप्त झाले. कृपया पुन्हा लॉगिन करा.',
      messageEn: 'Session expired. Please log in again.',
      status: status || 401,
    };
  }

  // 3. HEIC / HEIF image format
  if (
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

  // 4. Unreadable / Corrupt PDF
  if (
    rawMsg.includes('PDF फाईल वाचता आली नाही') ||
    rawMsg.includes('अवैध PDF') ||
    (status === 415 && (rawMsg.includes('PDF') || rawMsg.includes('pdf')))
  ) {
    return {
      code: 'UNREADABLE_PDF',
      messageMr: 'ही PDF फाईल वाचता आली नाही. दुसरी PDF निवडा किंवा फाईल पुन्हा सेव्ह करून पाहा.',
      messageEn: 'This PDF could not be read. Choose another PDF or save the file again.',
      status: 415,
    };
  }

  // 5. Payload / File Size Limit Exceeded (413 or size messages)
  if (
    status === 413 ||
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

  // 6. General Unsupported Format (415)
  if (
    status === 415 ||
    rawMsg.includes('415') ||
    rawMsg.includes('फॉरमॅट') ||
    rawMsg.includes('format') ||
    rawMsg.includes('समर्थित नाही')
  ) {
    return {
      code: 'UNSUPPORTED_FORMAT',
      messageMr: "ही फाईल समर्थित नाही. JPG, PNG किंवा WebP फोटो निवडा. (iPhone: कॅमेरा सेटिंग्जमध्ये 'Most Compatible' निवडा.)",
      messageEn: "This file is not supported. Please choose a JPG, PNG or WebP photo. (iPhone: set Camera formats to 'Most Compatible'.)",
      status: 415,
    };
  }

  // 7. Network / Connection drops / Server unreachable
  if (
    rawMsg.includes('Network error') ||
    rawMsg.includes('Failed to fetch') ||
    rawMsg.includes('timed out') ||
    rawMsg.includes('Network request failed') ||
    status === 0 ||
    status === 504 ||
    status === 408
  ) {
    return {
      code: 'NETWORK_TIMEOUT',
      messageMr: 'इंटरनेट किंवा सर्व्हरशी संपर्क तुटला. कृपया इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.',
      messageEn: 'The connection was lost. Please check your internet and try again.',
      status: status || 0,
    };
  }

  // 8. Server Internal Error (500)
  if (status && status >= 500) {
    return {
      code: 'SERVER_ERROR',
      messageMr: 'सर्व्हरवर अंतर्गत त्रुटी आली. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
      messageEn: 'Internal server error occurred. Please try again later.',
      status,
    };
  }

  // 9. Specific clean Marathi message if provided by server
  if (rawMsg && !rawMsg.includes('HTTP') && !rawMsg.includes('Error:') && rawMsg.length < 200) {
    return {
      code: 'UPLOAD_FAILED',
      messageMr: rawMsg,
      messageEn: rawMsg,
      status: status || 400,
    };
  }

  return {
    code: 'UPLOAD_FAILED',
    messageMr: 'फाइल अपलोड अयशस्वी झाले. कृपया फाइल तपासा आणि पुन्हा प्रयत्न करा.',
    messageEn: 'File upload failed. Please verify file and try again.',
    status: status || 400,
  };
}

export function formatUploadErrorMessage(err: unknown, lang: 'mr' | 'en', status?: number): string {
  const mapped = mapUploadError(err, status);
  return lang === 'mr' ? mapped.messageMr : mapped.messageEn;
}
