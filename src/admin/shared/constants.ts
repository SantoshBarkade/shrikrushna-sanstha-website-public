export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

export const MAX_PDF_SIZE_MB = 15;
export const MAX_PDF_SIZE_BYTES = MAX_PDF_SIZE_MB * 1024 * 1024;

export const MAX_VIDEO_SIZE_MB = 100;
export const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

export const MAX_IMAGE_DIMENSION = 2000;
export const IMAGE_COMPRESSION_QUALITY = 0.82;
export const IMAGE_RESIZE_TRIGGER_BYTES = 1.5 * 1024 * 1024;
export const MAX_FILES_PER_BATCH = 20;
export const MAX_IMAGE_MEGAPIXELS = 40;

export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'jfif', 'gif'] as const;
export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;

export const IMAGE_INPUT_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.jfif,.gif,.JPG,.JPEG,.PNG,.WEBP,.GIF';
export const PDF_INPUT_ACCEPT = '.pdf,application/pdf,.PDF';
export const VIDEO_INPUT_ACCEPT = 'video/mp4,.mp4,.MP4';

export const getImageSizeErrorMessage = (lang: 'mr' | 'en'): string =>
  lang === 'mr'
    ? `प्रतिमेचा आकार ${MAX_IMAGE_SIZE_MB} MB पेक्षा कमी असावा.`
    : `Image size must be under ${MAX_IMAGE_SIZE_MB} MB.`;

export const getPdfSizeErrorMessage = (lang: 'mr' | 'en'): string =>
  lang === 'mr'
    ? `PDF फाइल आकार ${MAX_PDF_SIZE_MB} MB पेक्षा जास्त असू शकत नाही.`
    : `PDF size must not exceed ${MAX_PDF_SIZE_MB} MB.`;

