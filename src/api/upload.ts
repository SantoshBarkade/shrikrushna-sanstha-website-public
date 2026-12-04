import { API_BASE, getStoredToken, triggerAuthFailure } from './client.ts';
import {
  createUploadDiagnosticsSession,
  type UploadDiagnosticMetadata,
} from './uploadDiagnostics.ts';
import {
  prepareImageForUpload,
  validateUploadFileBeforeRequest,
  validatePreparedUploadSize,
  type UploadFormatMode,
} from '../admin/shared/imagePrep.ts';

export type UploadErrorWithMeta = Error & { status?: number; code?: string };

function createUploadError(message: string, status?: number, code?: string): UploadErrorWithMeta {
  const err = new Error(message) as UploadErrorWithMeta;
  if (typeof status === 'number') {
    err.status = status;
  }
  if (typeof code === 'string' && code) {
    err.code = code;
  }
  return err;
}

export interface VideoUploadResult {
  url: string;
  filename: string;
  size: number;
  fileType: string;
  media_id?: number;
}

export interface UploadImageResult {
  url: string;
  filename: string;
  size: number;
  width?: number;
  height?: number;
  media_id?: number;
}

export interface MultiImageResult {
  url: string;
  filename: string;
  size: number;
  originalName?: string;
}

function parseJsonSafely(rawText: string): Record<string, unknown> | null {
  if (!rawText || !rawText.trim()) {
    return null;
  }
  try {
    return JSON.parse(rawText);
  } catch {
    const jsonStart = rawText.indexOf('{');
    const jsonEnd = rawText.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd > jsonStart) {
      try {
        return JSON.parse(rawText.substring(jsonStart, jsonEnd + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function parseAndValidateUploadResponse(
  rawText: string,
  status: number
): Record<string, unknown> & { url: string; filename?: string; size?: number; fileType?: string; media_id?: number } {
  const data = parseJsonSafely(rawText);

  if (!data || typeof data !== 'object') {
    const fallbackCode = status >= 500 ? 'SERVER_ERROR' : 'INVALID_SERVER_RESPONSE';
    throw createUploadError(`Server response error (HTTP ${status})`, status, fallbackCode);
  }

  if (status >= 200 && status < 300 && (data.success || data.status === 'success')) {
    const nested = (typeof data.data === 'object' && data.data !== null) ? (data.data as Record<string, unknown>) : null;
    const filesArr = Array.isArray(data.files) ? (data.files as Array<Record<string, unknown>>) : null;
    const uploadedUrl = data.url || data.filePath || nested?.url || (filesArr && typeof filesArr[0]?.url === 'string' ? filesArr[0].url : null);
    if (typeof uploadedUrl === 'string' && uploadedUrl.trim().length > 0) {
      return { ...data, url: uploadedUrl.trim() };
    }
    throw createUploadError(
      'सर्व्हरकडून फोटोची फाइल लिंक प्राप्त झाली नाही. (Upload response missing file path.)',
      502,
      'MISSING_FILE_PATH'
    );
  }

  if (status === 401 || status === 403) triggerAuthFailure();
  const serverMsg =
    typeof data.message === 'string' && data.message.trim().length > 0
      ? data.message
      : `Upload failed (HTTP ${status})`;
  const serverCode = typeof data.code === 'string' ? data.code : undefined;
  throw createUploadError(serverMsg, status, serverCode);
}

function parseMultiUploadResponse(rawText: string, status: number, defaultFiles: File[]): MultiImageResult[] {
  const data = parseJsonSafely(rawText);

  if (!data || typeof data !== 'object') {
    const fallbackCode = status >= 500 ? 'SERVER_ERROR' : 'INVALID_SERVER_RESPONSE';
    throw createUploadError(`Server response error (HTTP ${status})`, status, fallbackCode);
  }

  if (status >= 200 && status < 300 && (data.success || data.status === 'success')) {
    const nested = (typeof data.data === 'object' && data.data !== null) ? (data.data as Record<string, unknown>) : null;
    const filesList = (nested?.uploaded || nested?.files || data.uploaded || data.files) as Array<Record<string, unknown>> | undefined;
    if (Array.isArray(filesList) && filesList.length > 0) {
      return filesList.map((u, idx) => ({
        url: (typeof u.url === 'string' ? u.url : typeof u.filePath === 'string' ? u.filePath : '') as string,
        filename: (typeof u.filename === 'string' ? u.filename : typeof u.safeFilename === 'string' ? u.safeFilename : defaultFiles[idx]?.name || '') as string,
        size: (typeof u.size === 'number' ? u.size : defaultFiles[idx]?.size || 0) as number,
        originalName: (typeof u.original_name === 'string' ? u.original_name : typeof u.originalName === 'string' ? u.originalName : defaultFiles[idx]?.name || '') as string,
      }));
    }
    if (typeof data.url === 'string') {
      return [{
        url: data.url,
        filename: typeof data.filename === 'string' ? data.filename : defaultFiles[0]?.name || '',
        size: typeof data.size === 'number' ? data.size : defaultFiles[0]?.size || 0,
        originalName: defaultFiles[0]?.name || '',
      }];
    }
    throw createUploadError('सर्व्हरकडून फोटोची फाइल लिंक प्राप्त झाली नाही.', 502, 'MISSING_FILE_PATH');
  }

  if (status === 401 || status === 403) triggerAuthFailure();
  const serverMsg =
    typeof data.message === 'string' && data.message.trim().length > 0
      ? data.message
      : `Upload failed (HTTP ${status})`;
  const serverCode = typeof data.code === 'string' ? data.code : undefined;
  throw createUploadError(serverMsg, status, serverCode);
}

export function shouldRetryUpload(err: unknown, status?: number): boolean {
  const errCode =
    typeof (err as UploadErrorWithMeta | null)?.code === 'string'
      ? (err as UploadErrorWithMeta).code
      : undefined;
  if (
    errCode === 'MISSING_FILE_PATH' ||
    errCode === 'INVALID_SERVER_RESPONSE' ||
    errCode === 'UPLOAD_ABORTED' ||
    errCode === 'NETWORK_TIMEOUT'
  ) {
    return false;
  }

  const errStatus =
    typeof status === 'number' && status > 0
      ? status
      : typeof (err as UploadErrorWithMeta | null)?.status === 'number'
      ? (err as UploadErrorWithMeta).status
      : undefined;

  if (!errStatus || errStatus < 400) {
    return false;
  }

  // Without idempotency keys, do not auto-retry 408/502/504/500/timeouts where the server
  // may already have received and stored the uploaded file; only retry explicit pre-storage
  // backpressure or temporary unavailability (429/503).
  return errStatus === 429 || errStatus === 503;
}

const waitMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface SendXhrUploadOptions<T> {
  targetUrl: string;
  token: string;
  formData: FormData;
  timeoutMs: number;
  diagMeta: UploadDiagnosticMetadata;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
  rejectOnSignalAbort?: boolean;
  onStatusUpdate?: (status: number) => void;
  parseSuccess: (xhr: XMLHttpRequest) => T;
}

function sendXhrUpload<T>(opts: SendXhrUploadOptions<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const diag = createUploadDiagnosticsSession(opts.diagMeta);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', opts.targetUrl, true);
    xhr.setRequestHeader('Authorization', `Bearer ${opts.token}`);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.timeout = opts.timeoutMs;

    const cleanup = () => {
      if (opts.signal) opts.signal.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      xhr.abort();
      if (opts.rejectOnSignalAbort) {
        cleanup();
        const abortErr = createUploadError('Upload aborted.', 0, 'UPLOAD_ABORTED');
        diag.logFailure('onabort', xhr, abortErr);
        reject(abortErr);
      }
    };

    if (opts.signal) {
      if (opts.rejectOnSignalAbort && opts.signal.aborted) {
        xhr.abort();
        const abortErr = createUploadError('Upload aborted.', 0, 'UPLOAD_ABORTED');
        diag.logFailure('onabort', xhr, abortErr);
        reject(abortErr);
        return;
      }
      opts.signal.addEventListener('abort', onAbort, { once: true });
    }

    if (xhr.upload) {
      xhr.upload.onprogress = (e) => {
        diag.logProgress(xhr, e);
        if (e.lengthComputable && opts.onProgress) {
          opts.onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
    }

    xhr.onload = () => {
      cleanup();
      opts.onStatusUpdate?.(xhr.status);
      try {
        const result = opts.parseSuccess(xhr);
        diag.logLoadSuccess(xhr);
        resolve(result);
      } catch (err: unknown) {
        diag.logFailure('onload', xhr, err);
        reject(err);
      }
    };

    xhr.onerror = () => {
      cleanup();
      const errStatus = xhr.status || 0;
      opts.onStatusUpdate?.(errStatus);
      const err = createUploadError('Network error during file upload.', errStatus, 'NETWORK_TIMEOUT');
      diag.logFailure('onerror', xhr, err);
      reject(err);
    };

    xhr.onabort = () => {
      cleanup();
      const err = createUploadError('Upload aborted.', 0, 'UPLOAD_ABORTED');
      diag.logFailure('onabort', xhr, err);
      reject(err);
    };

    xhr.ontimeout = () => {
      cleanup();
      opts.onStatusUpdate?.(408);
      const err = createUploadError('Upload timed out.', 408, 'NETWORK_TIMEOUT');
      diag.logFailure('ontimeout', xhr, err);
      reject(err);
    };

    diag.logStart(xhr);
    xhr.send(opts.formData);
  });
}

async function fetchWithUploadTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  if (externalSignal?.aborted) {
    throw createUploadError('Upload aborted.', 0, 'UPLOAD_ABORTED');
  }

  const controller = new AbortController();
  let timedOut = false;
  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (timedOut) {
      throw createUploadError('Upload timed out.', 408, 'NETWORK_TIMEOUT');
    }
    if (externalSignal?.aborted) {
      throw createUploadError('Upload aborted.', 0, 'UPLOAD_ABORTED');
    }
    throw err;
  } finally {
    clearTimeout(timerId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function uploadImage(
  file: File,
  onProgress?: (percent: number) => void,
  folder: string = 'officials',
  signal?: AbortSignal
): Promise<UploadImageResult> {
  const token = getStoredToken();
  if (!token) {
    triggerAuthFailure();
    throw createUploadError('प्रशासक लॉगिन आवश्यक आहे. (Administrator login is required.)', 401, 'AUTH_REQUIRED');
  }

  const uploadMode: UploadFormatMode =
    folder === 'reports' || folder === 'schemes' || folder === 'general' ? 'image-or-pdf' : 'image';
  await validateUploadFileBeforeRequest(file, uploadMode);

  const processedFile = await prepareImageForUpload(file);
  validatePreparedUploadSize(processedFile, uploadMode);

  const targetUrl = `${API_BASE}/upload.php`;
  const timeoutMs = Math.max(60000, 60000 + Math.ceil((processedFile.size || 0) / (1024 * 1024)) * 15000);
  const backoffDelays = [800];
  let lastError: unknown = null;
  let lastStatus = 0;

  for (let attempt = 0; attempt <= 1; attempt++) {
    if (signal?.aborted) throw createUploadError('Upload aborted.', 0, 'UPLOAD_ABORTED');

    try {
      const formData = new FormData();
      formData.append('image', processedFile);
      formData.append('folder', folder);

      if (typeof XMLHttpRequest !== 'undefined' && onProgress) {
        return await sendXhrUpload<UploadImageResult>({
          targetUrl,
          token,
          formData,
          timeoutMs,
          onProgress,
          signal,
          onStatusUpdate: (s) => {
            lastStatus = s;
          },
          diagMeta: {
            fileName: processedFile.name || file.name || 'unknown',
            fileSize: processedFile.size || 0,
            mimeType: processedFile.type || file.type || 'unknown',
            destination: folder,
            endpoint: targetUrl,
            attempt,
            timeoutMs,
            rawFileSize: file.size || 0,
            wasPreprocessed: processedFile !== file,
          },
          parseSuccess: (xhr) => {
            const validated = parseAndValidateUploadResponse(xhr.responseText, xhr.status);
            return {
              url: validated.url,
              filename: typeof validated.filename === 'string' ? validated.filename : processedFile.name,
              size: typeof validated.size === 'number' ? validated.size : processedFile.size,
              width: typeof validated.width === 'number' ? validated.width : undefined,
              height: typeof validated.height === 'number' ? validated.height : undefined,
              media_id: typeof validated.media_id === 'number' ? validated.media_id : undefined,
            };
          },
        });
      }

      const response = await fetchWithUploadTimeout(
        targetUrl,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          body: formData,
        },
        timeoutMs,
        signal
      );

      lastStatus = response.status;
      const rawText = await response.text();
      const validated = parseAndValidateUploadResponse(rawText, response.status);
      return {
        url: validated.url,
        filename: typeof validated.filename === 'string' ? validated.filename : processedFile.name,
        size: typeof validated.size === 'number' ? validated.size : processedFile.size,
        width: typeof validated.width === 'number' ? validated.width : undefined,
        height: typeof validated.height === 'number' ? validated.height : undefined,
        media_id: typeof validated.media_id === 'number' ? validated.media_id : undefined,
      };
    } catch (err: unknown) {
      lastError = err;
      const errStatus =
        typeof (err as UploadErrorWithMeta | null)?.status === 'number'
          ? (err as UploadErrorWithMeta).status
          : lastStatus;
      if (attempt < 1 && shouldRetryUpload(err, errStatus) && !signal?.aborted) {
        await waitMs(backoffDelays[attempt]);
        continue;
      }
      break;
    }
  }

  throw lastError instanceof Error ? lastError : createUploadError(String(lastError || 'Upload failed'));
}

export async function uploadVideo(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<VideoUploadResult> {
  const token = getStoredToken();
  if (!token) {
    triggerAuthFailure();
    throw createUploadError('प्रशासक लॉगिन आवश्यक आहे. (Administrator login is required.)', 401, 'AUTH_REQUIRED');
  }

  const formData = new FormData();
  formData.append('video', file);
  formData.append('type', 'video');
  formData.append('folder', 'videos');

  const targetUrl = `${API_BASE}/upload.php?type=video`;
  const timeoutMs = Math.max(120000, 60000 + Math.ceil((file.size || 0) / (1024 * 1024)) * 15000);

  if (typeof XMLHttpRequest !== 'undefined' && onProgress) {
    return sendXhrUpload<VideoUploadResult>({
      targetUrl,
      token,
      formData,
      timeoutMs,
      onProgress,
      signal,
      rejectOnSignalAbort: true,
      diagMeta: {
        fileName: file.name || 'unknown',
        fileSize: file.size || 0,
        mimeType: file.type || 'unknown',
        destination: 'videos',
        endpoint: targetUrl,
        timeoutMs,
      },
      parseSuccess: (xhr) => {
        const validated = parseAndValidateUploadResponse(xhr.responseText, xhr.status);
        return {
          url: validated.url,
          filename: typeof validated.filename === 'string' ? validated.filename : file.name,
          size: typeof validated.size === 'number' ? validated.size : file.size,
          fileType: typeof validated.fileType === 'string' ? validated.fileType : 'video/mp4',
          media_id: typeof validated.media_id === 'number' ? validated.media_id : undefined,
        };
      },
    });
  }

  const response = await fetchWithUploadTimeout(
    targetUrl,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body: formData,
    },
    timeoutMs,
    signal
  );

  const rawText = await response.text();
  const validated = parseAndValidateUploadResponse(rawText, response.status);
  return {
    url: validated.url,
    filename: typeof validated.filename === 'string' ? validated.filename : file.name,
    size: typeof validated.size === 'number' ? validated.size : file.size,
    fileType: typeof validated.fileType === 'string' ? validated.fileType : 'video/mp4',
    media_id: typeof validated.media_id === 'number' ? validated.media_id : undefined,
  };
}

export async function uploadGalleryImages(
  files: File[],
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<MultiImageResult[]> {
  const token = getStoredToken();
  if (!token) {
    triggerAuthFailure();
    throw createUploadError('प्रशासक लॉगिन आवश्यक आहे. (Administrator login is required.)', 401, 'AUTH_REQUIRED');
  }

  if (!files || files.length === 0) return [];
  if (files.length > 20) {
    throw createUploadError('एकाच वेळी कमाल २० फाइल्स अपलोड करण्याची अनुमती आहे. (Maximum 20 files allowed per upload request.)', 400, 'MAX_FILES_EXCEEDED');
  }

  const processedFiles: File[] = [];
  for (const f of files) {
    await validateUploadFileBeforeRequest(f, 'image');
    const prepared = await prepareImageForUpload(f);
    validatePreparedUploadSize(prepared, 'image');
    processedFiles.push(prepared);
  }

  const formData = new FormData();
  formData.append('folder', 'gallery');
  for (let i = 0; i < processedFiles.length; i++) {
    formData.append('images[]', processedFiles[i]);
  }

  const targetUrl = `${API_BASE}/upload.php`;
  const timeoutMs = Math.max(90000, 60000 + files.length * 10000);

  if (typeof XMLHttpRequest !== 'undefined' && onProgress) {
    return sendXhrUpload<MultiImageResult[]>({
      targetUrl,
      token,
      formData,
      timeoutMs,
      onProgress,
      signal,
      rejectOnSignalAbort: true,
      diagMeta: {
        fileName: processedFiles.map((f) => f.name).join(', '),
        fileSize: processedFiles.reduce((sum, f) => sum + (f.size || 0), 0),
        mimeType: processedFiles.map((f) => f.type || 'unknown').join(', '),
        destination: 'gallery',
        endpoint: targetUrl,
        timeoutMs,
        rawFileSize: files.reduce((sum, f) => sum + (f.size || 0), 0),
        wasPreprocessed: processedFiles.some((f, idx) => f !== files[idx]),
      },
      parseSuccess: (xhr) => parseMultiUploadResponse(xhr.responseText, xhr.status, processedFiles),
    });
  }

  const response = await fetchWithUploadTimeout(
    targetUrl,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body: formData,
    },
    timeoutMs,
    signal
  );

  const rawText = await response.text();
  return parseMultiUploadResponse(rawText, response.status, processedFiles);
}
