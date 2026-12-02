import {
  MAX_VIDEO_FILE_SIZE_BYTES,
  MAX_VIDEO_FILE_SIZE_MB,
  MAX_VIDEO_DURATION_SECONDS,
  ALLOWED_VIDEO_EXTENSION,
  ALLOWED_VIDEO_MIME,
} from './videoConstants.ts';

export interface BilingualError {
  mr: string;
  en: string;
}

/**
 * Checks whether an uploaded file has the valid MP4 extension and MIME type.
 */
export function checkVideoFileType(file: { name: string; type?: string }): BilingualError | null {
  const name = file.name || '';
  const ext = name.split('.').pop()?.toLowerCase() || '';

  if (ext !== ALLOWED_VIDEO_EXTENSION) {
    return {
      mr: 'केवळ .mp4 फॉरमॅटमधील व्हिडिओ फाइल्स समर्थित आहेत.',
      en: 'Only .mp4 video files are supported.',
    };
  }

  // If MIME type is supplied by browser, verify it is video/mp4
  if (file.type && file.type !== ALLOWED_VIDEO_MIME) {
    return {
      mr: 'अवैध व्हिडिओ प्रकार (केवळ video/mp4 अनुमत आहे).',
      en: 'Invalid video type (only video/mp4 is allowed).',
    };
  }

  return null;
}

/**
 * Checks whether the video file size is within the allowed limit (max 100 MB).
 */
export function checkVideoFileSize(sizeBytes: number): BilingualError | null {
  if (sizeBytes <= 0) {
    return {
      mr: 'व्हिडिओ फाइल रिकामी आहे.',
      en: 'Video file is empty.',
    };
  }

  if (sizeBytes > MAX_VIDEO_FILE_SIZE_BYTES) {
    const mbMr = toMarathiDigits(MAX_VIDEO_FILE_SIZE_MB);
    return {
      mr: `व्हिडिओ फाइल आकार ${mbMr} MB (${MAX_VIDEO_FILE_SIZE_MB} MB) पेक्षा जास्त असू नये.`,
      en: `Video file size must not exceed ${MAX_VIDEO_FILE_SIZE_MB} MB.`,
    };
  }

  return null;
}

/**
 * Checks whether the video duration is within the allowed limit (max 5 minutes).
 */
export function checkVideoDuration(durationSeconds: number): BilingualError | null {
  if (durationSeconds <= 0 || !Number.isFinite(durationSeconds)) {
    return {
      mr: 'व्हिडिओचा कालावधी वाचता आला नाही.',
      en: 'Unable to read video duration.',
    };
  }

  if (durationSeconds > MAX_VIDEO_DURATION_SECONDS) {
    const maxMinutes = Math.floor(MAX_VIDEO_DURATION_SECONDS / 60);
    const minsMr = toMarathiDigits(maxMinutes);
    return {
      mr: `व्हिडिओ कालावधी कमाल ${minsMr} मिनिटे (${minsMr}:००) मर्यादेत असावा.`,
      en: `Video duration must not exceed ${maxMinutes} minutes (5:00).`,
    };
  }

  return null;
}

/**
 * Runs all synchronous and duration checks on a video file.
 */
export function validateVideoFile(file: File, durationSeconds?: number): BilingualError | null {
  const typeError = checkVideoFileType(file);
  if (typeError) return typeError;

  const sizeError = checkVideoFileSize(file.size);
  if (sizeError) return sizeError;

  if (durationSeconds !== undefined) {
    const durationError = checkVideoDuration(durationSeconds);
    if (durationError) return durationError;
  }

  return null;
}

/**
 * Converts English digits (0-9) to Marathi Devanagari numerals.
 */
export function toMarathiDigits(val: string | number): string {
  const marathiDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(val).replace(/\d/g, (d) => marathiDigits[Number(d)]);
}

/**
 * Formats duration in seconds into bilingual "MM:SS" strings (e.g. "03:15" and "०३:१५").
 */
export function formatDurationBilingual(totalSeconds: number): {
  seconds: number;
  formattedEn: string;
  formattedMr: string;
} {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const formattedEn = `${mm}:${ss}`;
  const formattedMr = toMarathiDigits(formattedEn);
  return { seconds: clamped, formattedEn, formattedMr };
}
