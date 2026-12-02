/**
 * Video upload limits and configuration constants.
 * Defined once for application-wide consistency.
 */
export const MAX_VIDEO_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
export const MAX_VIDEO_FILE_SIZE_MB = 100;
export const MAX_VIDEO_DURATION_SECONDS = 300; // 5 minutes
export const ALLOWED_VIDEO_EXTENSION = 'mp4';
export const ALLOWED_VIDEO_MIME = 'video/mp4';
