export const UPLOAD_DIAGNOSTICS_FLAG_KEY = 'shrikrushna_upload_diagnostics';

export type UploadXhrEvent =
  | 'start'
  | 'upload.onprogress'
  | 'onload'
  | 'onerror'
  | 'ontimeout'
  | 'onabort';

export interface UploadDiagnosticMetadata {
  fileName: string;
  fileSize: number;
  mimeType: string;
  destination: string;
  endpoint: string;
  attempt?: number;
  timeoutMs?: number;
  rawFileSize?: number;
  wasPreprocessed?: boolean;
}

export interface XhrDiagnosticTarget {
  readyState?: number;
  status?: number;
}

export interface UploadDiagnosticEntry {
  requestId: string;
  xhrEvent: UploadXhrEvent;
  fileName: string;
  fileSize: number;
  mimeType: string;
  destination: string;
  endpoint: string;
  readyState: number | null;
  status: number;
  elapsedMs: number;
  online: boolean | null;
  loaded?: number;
  total?: number;
  lengthComputable?: boolean;
  percent?: number;
  attempt?: number;
  timeoutMs?: number;
  rawFileSize?: number;
  wasPreprocessed?: boolean;
  ok?: boolean;
  errorCode?: string;
  errorStatus?: number;
}

export interface UploadDiagnosticsSession {
  readonly requestId: string;
  readonly enabled: boolean;
  logStart: (xhr: XhrDiagnosticTarget) => void;
  logProgress: (
    xhr: XhrDiagnosticTarget,
    progress: { lengthComputable?: boolean; loaded?: number; total?: number }
  ) => void;
  logLoadSuccess: (xhr: XhrDiagnosticTarget) => void;
  logFailure: (xhrEvent: Exclude<UploadXhrEvent, 'start' | 'upload.onprogress'>, xhr: XhrDiagnosticTarget, err?: unknown) => void;
}

let uploadRequestCounter = 0;

function isDevelopmentRuntime(): boolean {
  const viteEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: { DEV?: boolean; PROD?: boolean } }).env
      : undefined;

  if (viteEnv !== undefined) {
    return Boolean(viteEnv.DEV) && !Boolean(viteEnv.PROD);
  }

  const nodeEnv =
    typeof process !== 'undefined' && process.env ? process.env.NODE_ENV : undefined;
  return nodeEnv !== 'production';
}

/**
 * Checks whether temporary upload diagnostic logging is enabled.
 * Strictly disabled in production builds (`import.meta.env.DEV === false`).
 */
export function isUploadDiagnosticsEnabled(): boolean {
  if (!isDevelopmentRuntime()) {
    return false;
  }

  const globalScope = globalThis as { __UPLOAD_DIAGNOSTICS__?: unknown };
  if (typeof globalScope.__UPLOAD_DIAGNOSTICS__ === 'boolean') {
    return globalScope.__UPLOAD_DIAGNOSTICS__;
  }

  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      const stored = localStorage.getItem(UPLOAD_DIAGNOSTICS_FLAG_KEY);
      if (stored === '1' || stored === 'true') return true;
      if (stored === '0' || stored === 'false') return false;
    }
  } catch {
    // Ignore storage access failures in restricted environments
  }

  const viteEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: { VITE_UPLOAD_DIAGNOSTICS?: string } }).env
      : undefined;
  const envFlag = viteEnv?.VITE_UPLOAD_DIAGNOSTICS;
  return envFlag === '1' || envFlag === 'true';
}

export function createUploadRequestId(): string {
  uploadRequestCounter = (uploadRequestCounter + 1) % 1_000_000;
  const ts = Date.now().toString(36);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `upl_${ts}_${uploadRequestCounter}_${suffix}`;
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function getBrowserOnlineStatus(): boolean | null {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return navigator.onLine;
    }
  } catch {
    // Ignore restricted navigator access
  }
  return null;
}

function getXhrReadyState(xhr: XhrDiagnosticTarget): number | null {
  return typeof xhr.readyState === 'number' ? xhr.readyState : null;
}

function getXhrStatus(xhr: XhrDiagnosticTarget): number {
  return typeof xhr.status === 'number' ? xhr.status : 0;
}

function extractSafeErrorDetails(err: unknown): { errorCode?: string; errorStatus?: number } {
  if (!err || typeof err !== 'object') {
    return {};
  }
  const meta = err as { code?: unknown; status?: unknown };
  const details: { errorCode?: string; errorStatus?: number } = {};
  if (typeof meta.code === 'string' && meta.code) {
    details.errorCode = meta.code;
  }
  if (typeof meta.status === 'number') {
    details.errorStatus = meta.status;
  }
  return details;
}

function buildBaseEntry(
  requestId: string,
  xhrEvent: UploadXhrEvent,
  meta: UploadDiagnosticMetadata,
  xhr: XhrDiagnosticTarget,
  startedAtMs: number
): UploadDiagnosticEntry {
  const entry: UploadDiagnosticEntry = {
    requestId,
    xhrEvent,
    fileName: meta.fileName,
    fileSize: meta.fileSize,
    mimeType: meta.mimeType || 'unknown',
    destination: meta.destination,
    endpoint: meta.endpoint,
    readyState: getXhrReadyState(xhr),
    status: getXhrStatus(xhr),
    elapsedMs: Math.max(0, Math.round(nowMs() - startedAtMs)),
    online: getBrowserOnlineStatus(),
  };

  if (typeof meta.attempt === 'number') entry.attempt = meta.attempt;
  if (typeof meta.timeoutMs === 'number') entry.timeoutMs = meta.timeoutMs;
  if (typeof meta.rawFileSize === 'number') entry.rawFileSize = meta.rawFileSize;
  if (typeof meta.wasPreprocessed === 'boolean') entry.wasPreprocessed = meta.wasPreprocessed;

  return entry;
}

/**
 * Creates a fail-safe, development-only diagnostic logger for a single XHR upload lifecycle.
 * Logs strictly non-sensitive metadata (never auth tokens, headers, passwords, or file contents).
 */
export function createUploadDiagnosticsSession(
  meta: UploadDiagnosticMetadata
): UploadDiagnosticsSession {
  const enabled = isUploadDiagnosticsEnabled();
  const requestId = createUploadRequestId();
  const startedAtMs = nowMs();
  let terminalLogged = false;

  const emitInfo = (entry: UploadDiagnosticEntry) => {
    try {
      console.info('[upload-diag]', entry);
    } catch {
      // Never allow diagnostic logging to affect upload behavior
    }
  };

  const emitError = (entry: UploadDiagnosticEntry) => {
    try {
      console.error('[upload-diag]', entry);
    } catch {
      // Never allow diagnostic logging to affect upload behavior
    }
  };

  return {
    requestId,
    enabled,
    logStart(xhr) {
      if (!enabled) return;
      try {
        emitInfo(buildBaseEntry(requestId, 'start', meta, xhr, startedAtMs));
      } catch {
        // Safe no-op
      }
    },
    logProgress(xhr, progress) {
      if (!enabled) return;
      try {
        const entry = buildBaseEntry(requestId, 'upload.onprogress', meta, xhr, startedAtMs);
        const computable = Boolean(progress?.lengthComputable);
        const loaded = typeof progress?.loaded === 'number' ? progress.loaded : 0;
        const total = typeof progress?.total === 'number' ? progress.total : 0;
        entry.lengthComputable = computable;
        entry.loaded = loaded;
        entry.total = total;
        if (computable && total > 0) {
          entry.percent = Math.round((loaded / total) * 100);
        }
        emitInfo(entry);
      } catch {
        // Safe no-op
      }
    },
    logLoadSuccess(xhr) {
      if (!enabled || terminalLogged) return;
      terminalLogged = true;
      try {
        const entry = buildBaseEntry(requestId, 'onload', meta, xhr, startedAtMs);
        entry.ok = true;
        emitInfo(entry);
      } catch {
        // Safe no-op
      }
    },
    logFailure(xhrEvent, xhr, err) {
      if (!enabled || terminalLogged) return;
      terminalLogged = true;
      try {
        const entry = buildBaseEntry(requestId, xhrEvent, meta, xhr, startedAtMs);
        entry.ok = false;
        const errMeta = extractSafeErrorDetails(err);
        if (errMeta.errorCode) entry.errorCode = errMeta.errorCode;
        if (typeof errMeta.errorStatus === 'number') entry.errorStatus = errMeta.errorStatus;
        emitError(entry);
      } catch {
        // Safe no-op
      }
    },
  };
}
