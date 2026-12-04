import {
  MAX_PDF_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  MAX_VIDEO_SIZE_MB,
  getPdfSizeErrorMessage,
} from '../shared/constants.ts';
import { ApiClient, uploadVideo, type UploadImageResult } from '../../api/index.ts';

export const MAX_MEDIA_RAW_IMAGE_BYTES = 15 * 1024 * 1024;

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isVideoSelection(file: { name?: string; type?: string }): boolean {
  const fileName = typeof file.name === 'string' ? file.name : '';
  return file.type === 'video/mp4' || /\.mp4$/i.test(fileName);
}

/**
 * Validates raw Media Library selections before compression/upload.
 * Allows raw images up to 15 MB so prepareImageForUpload() can compress camera photos to <= 5 MB,
 * PDFs up to MAX_PDF_SIZE_BYTES, and MP4 videos up to MAX_VIDEO_SIZE_BYTES.
 */
export function validateMediaSelectionSize(
  file: { name?: string; type?: string; size: number },
  lang: 'mr' | 'en'
): string | null {
  const fileName = typeof file.name === 'string' ? file.name : '';
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(fileName);
  if (isPdf && file.size > MAX_PDF_SIZE_BYTES) {
    return getPdfSizeErrorMessage(lang);
  }
  if (isVideoSelection(file)) {
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      return lang === 'mr'
        ? `व्हिडिओ फाइल आकार ${MAX_VIDEO_SIZE_MB} MB पेक्षा जास्त असू नये.`
        : `Video file size must not exceed ${MAX_VIDEO_SIZE_MB} MB.`;
    }
    return null;
  }
  if (!isPdf && file.size > MAX_MEDIA_RAW_IMAGE_BYTES) {
    return lang === 'mr'
      ? 'फाइल आकार १५ MB पेक्षा कमी असावा.'
      : 'File size must be under 15 MB before compression.';
  }
  return null;
}

export async function uploadMediaAsset(
  file: File,
  lang: 'mr' | 'en',
  onProgress?: (pct: number) => void,
  category: string = 'general'
): Promise<UploadImageResult> {
  const sizeError = validateMediaSelectionSize(file, lang);
  if (sizeError) {
    const err = new Error(sizeError) as Error & { status?: number; code?: string };
    err.status = 413;
    err.code = 'FILE_TOO_LARGE';
    throw err;
  }
  if (isVideoSelection(file)) {
    const vid = await uploadVideo(file, onProgress);
    return {
      url: vid.url,
      filename: vid.filename,
      size: vid.size,
      media_id: vid.media_id,
    };
  }
  return ApiClient.uploadImage(file, onProgress, category);
}
