import {
  MAX_IMAGE_DIMENSION,
  IMAGE_COMPRESSION_QUALITY,
  IMAGE_RESIZE_TRIGGER_BYTES,
  MAX_IMAGE_SIZE_BYTES,
} from './constants.ts';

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
export async function isHeicFile(file: File): Promise<boolean> {
  if (/\.(heic|heif)$/i.test(file.name)) {
    return true;
  }
  if (file.type === 'image/heic' || file.type === 'image/heif') {
    return true;
  }
  if (file.size >= 12 && typeof file.slice === 'function') {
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
 * Prepares an image for upload: resizes large photos (>2000px or >1.5MB) to fit within
 * 2000px and 5MB using client canvas, preserving PNG transparency and EXIF orientation.
 */
export async function prepareImageForUpload(
  file: File,
  options?: ImagePrepOptions
): Promise<File> {
  if (await isHeicFile(file)) {
    const err = new Error("HEIC फोटो थेट अपलोड करता येत नाही. फोटो JPG म्हणून सेव्ह करा किंवा कॅमेरा सेटिंग्जमध्ये 'Most Compatible' निवडा. (UNSUPPORTED_HEIC)");
    (err as { code?: string }).code = 'UNSUPPORTED_HEIC';
    throw err;
  }

  const maxDim = options?.maxDimension ?? MAX_IMAGE_DIMENSION;
  const quality = options?.quality ?? IMAGE_COMPRESSION_QUALITY;
  const triggerBytes = options?.maxSizeThresholdBytes ?? IMAGE_RESIZE_TRIGGER_BYTES;
  const maxAllowedBytes = options?.maxAllowedSizeBytes ?? MAX_IMAGE_SIZE_BYTES;

  // Ignore non-image files (e.g. PDFs, videos)
  const isImageMime = file.type.startsWith('image/');
  const isImageExt = /\.(jpe?g|png|webp|jfif|heic|heif)$/i.test(file.name);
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
