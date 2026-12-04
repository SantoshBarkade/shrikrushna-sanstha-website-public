export const INTRO_STORAGE_KEY = 'shrikrushna_intro_completed_v1';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

// Process-local fallback ensures Skip/Completion never traps a visitor when storage APIs are blocked
let memoryCompletedFallback = false;

export const resetIntroMemoryFallbackForTest = (): void => {
  memoryCompletedFallback = false;
};

export const hasCompletedIntro = (
  localStore?: StorageLike | null,
  sessionStore?: StorageLike | null
): boolean => {
  if (memoryCompletedFallback) return true;

  const resolvedLocal =
    localStore !== undefined
      ? localStore
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;

  try {
    if (resolvedLocal?.getItem(INTRO_STORAGE_KEY) === 'true') {
      return true;
    }
  } catch {
    // Ignore restricted localStorage and try session fallback
  }

  const resolvedSession =
    sessionStore !== undefined
      ? sessionStore
      : typeof window !== 'undefined'
      ? window.sessionStorage
      : null;

  try {
    if (resolvedSession?.getItem(INTRO_STORAGE_KEY) === 'true') {
      return true;
    }
  } catch {
    // Ignore restricted sessionStorage; rely on in-memory fallback
  }

  return memoryCompletedFallback;
};

export const markIntroCompleted = (
  localStore?: StorageLike | null,
  sessionStore?: StorageLike | null
): void => {
  memoryCompletedFallback = true;

  const resolvedLocal =
    localStore !== undefined
      ? localStore
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;

  try {
    resolvedLocal?.setItem(INTRO_STORAGE_KEY, 'true');
  } catch {
    // Continue safely to sessionStorage fallback
  }

  const resolvedSession =
    sessionStore !== undefined
      ? sessionStore
      : typeof window !== 'undefined'
      ? window.sessionStorage
      : null;

  try {
    resolvedSession?.setItem(INTRO_STORAGE_KEY, 'true');
  } catch {
    // In-memory flag remains set for this visit
  }
};

export const isHomepageInitialHash = (rawHash: string): boolean => {
  const normalized = (rawHash || '').trim().toLowerCase();
  return normalized === '' || normalized === '#' || normalized === '#/' || normalized === '#/home';
};

export const shouldAutoShowIntro = (
  rawHash: string,
  localStore?: StorageLike | null,
  sessionStore?: StorageLike | null
): boolean => {
  if (!isHomepageInitialHash(rawHash)) {
    return false;
  }
  return !hasCompletedIntro(localStore, sessionStore);
};
