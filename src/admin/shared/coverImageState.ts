export interface CoverUrlInputState {
  url: string;
  cleared: boolean;
}

export interface ResolveCoverImageForSaveOptions {
  coverUrl: string;
  isCleared: boolean;
  isEditing: boolean;
  existingCoverUrl?: string;
  createFallbackUrl?: string;
  emptyClearedValue: string;
  emptyUntouchedValue?: string;
  createClearedValue?: string;
}

/**
 * Updates cover URL state when the user enters or uploads a URL while preserving
 * an explicit cleared flag if only whitespace is supplied.
 */
export function applyCoverUrlInput(nextUrl: string, currentCleared: boolean): CoverUrlInputState {
  return {
    url: nextUrl,
    cleared: nextUrl.trim() ? false : currentCleared,
  };
}

/**
 * Resolves the cover URL for create vs update payloads.
 * Distinguishes an intentionally cleared field (isCleared = true) from an untouched empty field.
 */
export function resolveCoverImageForSave(
  opts: ResolveCoverImageForSaveOptions
): string | undefined {
  const trimmed = opts.coverUrl.trim();

  if (opts.isEditing) {
    if (opts.isCleared && !trimmed) {
      return opts.emptyClearedValue;
    }
    if (trimmed) {
      return trimmed;
    }
    const existingTrimmed =
      typeof opts.existingCoverUrl === 'string' ? opts.existingCoverUrl.trim() : '';
    return existingTrimmed || opts.emptyUntouchedValue;
  }

  if (opts.isCleared && !trimmed) {
    return opts.createClearedValue;
  }
  if (trimmed) {
    return trimmed;
  }
  return opts.createFallbackUrl;
}
