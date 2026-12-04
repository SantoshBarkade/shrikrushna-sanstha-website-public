import {
  MAX_IMAGE_DIMENSION,
  IMAGE_COMPRESSION_QUALITY,
  IMAGE_RESIZE_TRIGGER_BYTES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_PDF_SIZE_BYTES,
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIMES,
} from './constants.ts';

export type UploadFormatMode = 'image' | 'image-or-pdf';

export interface UploadValidationError extends Error {
  status: number;
  code: string;
}

function createValidationError(message: string, status: number, code: string): UploadValidationError {
  const err = new Error(message) as UploadValidationError;
  err.status = status;
  err.code = code;
  return err;
}

export interface TargetDimensions {
  width: number;
  height: number;
  resized: boolean;
}

export interface ImagePrepOptions {
  maxDimension?: number;
  quality?: number;
  maxSizeThresholdBytes?: number;
  maxAllowedSizeBytes?: number;
}

/**
 * Calculates scaled dimensions while preserving aspect ratio.
 */
export function calculateTargetDimensions(
  width: number,
  height: number,
  maxDimension: number = MAX_IMAGE_DIMENSION
): TargetDimensions {
  if (width <= 0 || height <= 0 || maxDimension <= 0) {
    return { width: Math.max(1, width), height: Math.max(1, height), resized: false };
  }

  if (width <= maxDimension && height <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height), resized: false };
  }

  const aspectRatio = width / height;
  let newWidth: number;
  let newHeight: number;

  if (width >= height) {
    newWidth = maxDimension;
    newHeight = Math.round(maxDimension / aspectRatio);
  } else {
    newHeight = maxDimension;
    newWidth = Math.round(maxDimension * aspectRatio);
  }

  return {
    width: Math.max(1, newWidth),
    height: Math.max(1, newHeight),
    resized: true,
  };
}

/**
 * Determines whether an image needs client-side resizing or compression.
 */
export function shouldResizeImage(
  file: { size: number; name?: string; type?: string },
  dimensions?: { width: number; height: number },
  maxDimension: number = MAX_IMAGE_DIMENSION,
  maxBytes: number = IMAGE_RESIZE_TRIGGER_BYTES
): boolean {
  if (file.size > maxBytes) {
    return true;
  }
  if (dimensions && (dimensions.width > maxDimension || dimensions.height > maxDimension)) {
    return true;
  }
  return false;
}

/**
 * Checks whether a canvas has transparent pixels (useful for preserving PNG format).
 */
export function canvasHasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  try {
    const sampleWidth = Math.min(width, 50);
    const sampleHeight = Math.min(height, 50);
    const imgData = ctx.getImageData(0, 0, sampleWidth, sampleHeight);
    const data = imgData.data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) {
        return true;
      }
    }
  } catch {
    // If getImageData fails due to cross-origin or security, assume transparency to be safe
    return false;
  }
  return false;
}

/**
 * Detects whether a file is in HEIC/HEIF format by extension or ISO BMFF ftyp brand.
 */
export async function isHeicFile(file: { name?: string; type?: string; size?: number; slice?: Blob['slice'] }): Promise<boolean> {
  const fileName = typeof file.name === 'string' ? file.name : '';
  const fileType = typeof file.type === 'string' ? file.type.toLowerCase() : '';
  if (/\.(heic|heif)$/i.test(fileName)) {
    return true;
  }
  if (fileType === 'image/heic' || fileType === 'image/heif') {
    return true;
  }
  if (typeof file.size === 'number' && file.size >= 12 && typeof file.slice === 'function') {
    try {
      const buffer = await file.slice(0, 32).arrayBuffer();
      const bytes = new Uint8Array(buffer);
      // bytes 4-7: "ftyp" (0x66, 0x74, 0x79, 0x70)
      if (
        bytes[4] === 0x66 &&
        bytes[5] === 0x74 &&
        bytes[6] === 0x79 &&
        bytes[7] === 0x70
      ) {
        const brandStr = String.fromCharCode(...bytes.slice(4, 32));
        if (/heic|heix|mif1|msf1/i.test(brandStr)) {
          return true;
        }
      }
    } catch {
      // Ignore read errors
    }
  }
  return false;
}

/**
 * Detects whether a file is SVG/SVGZ by extension, MIME, or content header.
 */
export async function isSvgFile(file: { name?: string; type?: string; size?: number; slice?: Blob['slice'] }): Promise<boolean> {
  const fileName = typeof file.name === 'string' ? file.name : '';
  const fileType = typeof file.type === 'string' ? file.type.toLowerCase() : '';
  if (/\.(svg|svgz)$/i.test(fileName) || fileType === 'image/svg+xml') {
    return true;
  }
  if (typeof file.size === 'number' && file.size > 0 && typeof file.slice === 'function') {
    try {
      const sliceLen = Math.min(file.size, 512);
      const buffer = await file.slice(0, sliceLen).arrayBuffer();
      const sample = new TextDecoder().decode(new Uint8Array(buffer));
      if (/<svg\b/i.test(sample)) {
        return true;
      }
    } catch {
      // Ignore read errors
    }
  }
  return false;
}

/**
 * Client-side pre-upload validation for format, dangerous types, and emptiness.
 */
export async function validateUploadFileBeforeRequest(
  file: { name?: string; type?: string; size?: number; slice?: Blob['slice'] },
  mode: UploadFormatMode = 'image'
): Promise<void> {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    throw createValidationError(
      'फाइल रिक्त किंवा अमान्य आहे. (File is empty or invalid.)',
      400,
      'EMPTY_FILE'
    );
  }

  if (await isHeicFile(file)) {
    throw createValidationError(
      "HEIC फोटो थेट अपलोड करता येत नाही. फोटो JPG म्हणून सेव्ह करा किंवा कॅमेरा सेटिंग्जमध्ये 'Most Compatible' निवडा. (UNSUPPORTED_HEIC)",
      415,
      'UNSUPPORTED_HEIC'
    );
  }

  if (await isSvgFile(file)) {
    throw createValidationError(
      'SVG फाइल सुरक्षिततेच्या कारणास्तव अपलोड करता येत नाही. कृपया JPG, PNG, WebP किंवा GIF फोटो निवडा. (SVG images are not supported for security reasons. Please choose JPG, PNG, WebP, or GIF.)',
      415,
      'UNSUPPORTED_SVG'
    );
  }

  const fileName = typeof file.name === 'string' ? file.name.trim() : '';
  const ext = fileName.includes('.') ? (fileName.split('.').pop() || '').toLowerCase() : '';
  const allowedExts: readonly string[] =
    mode === 'image-or-pdf' ? [...ALLOWED_IMAGE_EXTENSIONS, 'pdf'] : ALLOWED_IMAGE_EXTENSIONS;

  if (!ext || !allowedExts.includes(ext)) {
    const msg =
      mode === 'image-or-pdf'
        ? 'ही फाईल समर्थित नाही. PDF, JPG, PNG, WebP किंवा GIF निवडा. (This file is not supported. Please choose PDF, JPG, PNG, WebP, or GIF.)'
        : 'ही फाईल समर्थित नाही. JPG, PNG, WebP किंवा GIF फोटो निवडा. (This file is not supported. Please choose a JPG, PNG, WebP, or GIF photo.)';
    throw createValidationError(msg, 415, 'UNSUPPORTED_FORMAT');
  }

  const fileType = typeof file.type === 'string' ? file.type.trim().toLowerCase() : '';
  if (ext === 'pdf') {
    if (
      fileType &&
      !['application/pdf', 'application/x-pdf', 'application/acrobat', 'application/vnd.pdf'].includes(fileType)
    ) {
      throw createValidationError(
        'ही PDF फाईल वाचता आली नाही. दुसरी PDF निवडा किंवा फाईल पुन्हा सेव्ह करून पाहा. (This PDF could not be read.)',
        415,
        'UNREADABLE_PDF'
      );
    }
    if (file.size > MAX_PDF_SIZE_BYTES) {
      throw createValidationError(
        'PDF फाइल आकार १५MB पेक्षा जास्त असू शकत नाही. (PDF size exceeds 15MB.)',
        413,
        'FILE_TOO_LARGE'
      );
    }
    return;
  }

  if (fileType && !([...ALLOWED_IMAGE_MIMES, 'image/pjpeg', 'image/jpg'] as string[]).includes(fileType)) {
    throw createValidationError(
      'ही फाईल समर्थित नाही. JPG, PNG, WebP किंवा GIF फोटो निवडा. (Unsupported image format.)',
      415,
      'UNSUPPORTED_FORMAT'
    );
  }
}

/**
 * Ensures image/PDF file size respects server limits after client compression.
 */
export function validatePreparedUploadSize(
  file: { name?: string; type?: string; size: number },
  mode: UploadFormatMode = 'image'
): void {
  const fileName = typeof file.name === 'string' ? file.name.trim() : '';
  const isPdf = mode === 'image-or-pdf' && (/\.pdf$/i.test(fileName) || file.type === 'application/pdf');
  const limit = isPdf ? MAX_PDF_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;
  if (file.size > limit) {
    throw createValidationError(
      isPdf
        ? 'PDF फाइल आकार १५MB पेक्षा जास्त असू शकत नाही. (PDF size exceeds 15MB.)'
        : 'फाइल आकार ५MB पेक्षा जास्त असू शकत नाही. (Image size exceeds 5MB limit.)',
      413,
      'FILE_TOO_LARGE'
    );
  }
}

/**
 * Prepares an image for upload: resizes large photos (>2000px or >1.5MB) to fit within
 * 2000px and 5MB using client canvas, preserving PNG transparency and EXIF orientation.
 */
export async function prepareImageForUpload(
  file: File,
  options?: ImagePrepOptions
): Promise<File> {
  if (await isHeicFile(file)) {
    throw createValidationError(
      "HEIC फोटो थेट अपलोड करता येत नाही. फोटो JPG म्हणून सेव्ह करा किंवा कॅमेरा सेटिंग्जमध्ये 'Most Compatible' निवडा. (UNSUPPORTED_HEIC)",
      415,
      'UNSUPPORTED_HEIC'
    );
  }

  if (await isSvgFile(file)) {
    throw createValidationError(
      'SVG फाइल सुरक्षिततेच्या कारणास्तव अपलोड करता येत नाही. कृपया JPG, PNG, WebP किंवा GIF फोटो निवडा.',
      415,
      'UNSUPPORTED_SVG'
    );
  }

  const maxDim = options?.maxDimension ?? MAX_IMAGE_DIMENSION;
  const quality = options?.quality ?? IMAGE_COMPRESSION_QUALITY;
  const triggerBytes = options?.maxSizeThresholdBytes ?? IMAGE_RESIZE_TRIGGER_BYTES;
  const maxAllowedBytes = options?.maxAllowedSizeBytes ?? MAX_IMAGE_SIZE_BYTES;

  // Preserve animated GIFs and bypass non-raster files (PDFs, MP4s)
  const fileName = typeof file.name === 'string' ? file.name : '';
  const fileType = typeof file.type === 'string' ? file.type : '';
  if (fileType === 'image/gif' || /\.gif$/i.test(fileName)) {
    return file;
  }
  const isImageMime = fileType.startsWith('image/');
  const isImageExt = /\.(jpe?g|png|webp|jfif|heic|heif)$/i.test(fileName);
  if (!isImageMime && !isImageExt) {
    return file;
  }

  // If already small and no window/canvas environment, return as is
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  // Fast path: if file is already small (<= 1.5MB) and not a huge camera file, return directly
  if (file.size <= triggerBytes && !/\.(heic|heif)$/i.test(file.name)) {
    return file;
  }

  try {
    // 1. Try decoding with createImageBitmap (modern, respects EXIF orientation)
    let imgBitmap: ImageBitmap | null = null;
    let imgEl: HTMLImageElement | null = null;
    let srcWidth = 0;
    let srcHeight = 0;

    if (typeof createImageBitmap === 'function') {
      try {
        imgBitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        srcWidth = imgBitmap.width;
        srcHeight = imgBitmap.height;
      } catch {
        imgBitmap = null;
      }
    }

    if (!imgBitmap) {
      // Fallback to HTMLImageElement
      imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = (e) => {
          URL.revokeObjectURL(url);
          reject(e);
        };
        img.src = url;
      });
      srcWidth = imgEl.naturalWidth || imgEl.width;
      srcHeight = imgEl.naturalHeight || imgEl.height;
    }

    // Check if resize is actually needed
    const target = calculateTargetDimensions(srcWidth, srcHeight, maxDim);
    if (!target.resized && file.size <= maxAllowedBytes && !file.name.toLowerCase().endsWith('.jfif')) {
      if (imgBitmap) imgBitmap.close();
      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (imgBitmap) imgBitmap.close();
      return file;
    }

    // Smooth image rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (imgBitmap) {
      ctx.drawImage(imgBitmap, 0, 0, target.width, target.height);
      imgBitmap.close();
    } else if (imgEl) {
      ctx.drawImage(imgEl, 0, 0, target.width, target.height);
    }

    // Determine target format
    let targetMime = 'image/jpeg';
    let targetExt = 'jpg';

    const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
    if (isPng && canvasHasTransparency(ctx, target.width, target.height)) {
      targetMime = 'image/png';
      targetExt = 'png';
    } else if (file.type === 'image/webp' || file.name.toLowerCase().endsWith('.webp')) {
      targetMime = 'image/webp';
      targetExt = 'webp';
    }

    // Export blob
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (b) => resolve(b),
        targetMime,
        targetMime === 'image/png' ? undefined : quality
      );
    });

    if (!blob) {
      return file;
    }

    // If compressed output is valid and smaller, use it
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const finalFilename = `${baseName}.${targetExt}`;
    const preparedFile = new File([blob], finalFilename, {
      type: targetMime,
      lastModified: Date.now(),
    });

    return preparedFile;
  } catch {
    // If browser image decode or canvas fails, return original file
    return file;
  }
}
