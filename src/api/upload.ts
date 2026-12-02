import { API_BASE, getStoredToken, triggerAuthFailure } from './client.ts';
import { prepareImageForUpload } from '../admin/shared/imagePrep.ts';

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

function parseAndValidateUploadResponse(
  rawText: string,
  status: number
): Record<string, unknown> & { url: string; filename?: string; size?: number; fileType?: string; media_id?: number } {
  let data: Record<string, unknown> | null = null;
  try {
    data = JSON.parse(rawText || '{}');
  } catch {
    const jsonStart = rawText.indexOf('{');
    const jsonEnd = rawText.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd > jsonStart) {
      try { data = JSON.parse(rawText.substring(jsonStart, jsonEnd + 1)); } catch { data = null; }
    }
  }

  if (!data || typeof data !== 'object') {
    throw new Error(`Server response error (HTTP ${status})`);
  }

  if (status >= 200 && status < 300 && (data.success || data.status === 'success')) {
    const nested = (typeof data.data === 'object' && data.data !== null) ? (data.data as Record<string, unknown>) : null;
    const filesArr = Array.isArray(data.files) ? (data.files as Array<Record<string, unknown>>) : null;
    const uploadedUrl = data.url || data.filePath || nested?.url || (filesArr && typeof filesArr[0]?.url === 'string' ? filesArr[0].url : null);
    if (typeof uploadedUrl === 'string' && uploadedUrl.trim().length > 0) {
      return { ...data, url: uploadedUrl.trim() };
    }
    throw new Error('सर्व्हरकडून फोटोची फाइल लिंक प्राप्त झाली नाही. (Upload response missing file path.)');
  }

  if (status === 401 || status === 403) triggerAuthFailure();
  throw new Error(typeof data.message === 'string' ? data.message : `Upload failed (HTTP ${status})`);
}

function parseMultiUploadResponse(rawText: string, status: number, defaultFiles: File[]): MultiImageResult[] {
  let data: Record<string, unknown> | null = null;
  try {
    data = JSON.parse(rawText || '{}');
  } catch {
    const s = rawText.indexOf('{');
    const e = rawText.lastIndexOf('}');
    if (s !== -1 && e > s) {
      try { data = JSON.parse(rawText.substring(s, e + 1)); } catch { data = null; }
    }
  }

  if (!data || typeof data !== 'object') {
    throw new Error(`Server response error (HTTP ${status})`);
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
    throw new Error('सर्व्हरकडून फोटोची फाइल लिंक प्राप्त झाली नाही.');
  }

  if (status === 401 || status === 403) triggerAuthFailure();
  throw new Error(typeof data.message === 'string' ? data.message : `Upload failed (HTTP ${status})`);
}

function shouldRetryUpload(err: unknown, status?: number): boolean {
  if (status) {
    if (status === 408 || status === 429 || status >= 500) return true;
    if (status >= 400 && status < 500) return false;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  return !(msg.includes('aborted') || msg.includes('रद्द') || msg.includes('लॉगिन आवश्यक') || msg.includes('Server response error'));
}

const waitMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function uploadImage(
  file: File,
  onProgress?: (percent: number) => void,
  folder: string = 'officials',
  signal?: AbortSignal
): Promise<UploadImageResult> {
  const token = getStoredToken();
  if (!token) {
    triggerAuthFailure();
    throw new Error('प्रशासक लॉगिन आवश्यक आहे. (Administrator login is required.)');
  }

  const processedFile = await prepareImageForUpload(file);
  const targetUrl = `${API_BASE}/upload.php`;
  const timeoutMs = Math.max(60000, 60000 + Math.ceil(processedFile.size / (1024 * 1024)) * 15000);
  const backoffDelays = [1000, 3000];
  let lastError: unknown = null;
  let lastStatus = 0;

  for (let attempt = 0; attempt <= 2; attempt++) {
    if (signal?.aborted) throw new Error('Upload aborted.');

    try {
      const formData = new FormData();
      formData.append('image', processedFile);
      formData.append('folder', folder);

      if (typeof XMLHttpRequest !== 'undefined' && onProgress) {
        return await new Promise<UploadImageResult>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', targetUrl, true);
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
          xhr.setRequestHeader('Accept', 'application/json');
          xhr.timeout = timeoutMs;

          if (signal) signal.addEventListener('abort', () => xhr.abort());
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
          };
          xhr.onload = () => {
            lastStatus = xhr.status;
            try {
              const validated = parseAndValidateUploadResponse(xhr.responseText, xhr.status);
              resolve({
                url: validated.url,
                filename: typeof validated.filename === 'string' ? validated.filename : processedFile.name,
                size: typeof validated.size === 'number' ? validated.size : processedFile.size,
                width: typeof validated.width === 'number' ? validated.width : undefined,
                height: typeof validated.height === 'number' ? validated.height : undefined,
                media_id: typeof validated.media_id === 'number' ? validated.media_id : undefined,
              });
            } catch (err) { reject(err); }
          };
          xhr.onerror = () => { lastStatus = xhr.status; reject(new Error('Network error during file upload.')); };
          xhr.onabort = () => reject(new Error('Upload aborted.'));
          xhr.ontimeout = () => { lastStatus = 408; reject(new Error('Upload timed out.')); };
          xhr.send(formData);
        });
      }

      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        body: formData,
        signal,
      });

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
      if (attempt < 2 && shouldRetryUpload(err, lastStatus) && !signal?.aborted) {
        await waitMs(backoffDelays[attempt]);
        continue;
      }
      break;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError || 'Upload failed'));
}

export async function uploadVideo(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<VideoUploadResult> {
  const token = getStoredToken();
  if (!token) {
    triggerAuthFailure();
    throw new Error('प्रशासक लॉगिन आवश्यक आहे. (Administrator login is required.)');
  }

  const formData = new FormData();
  formData.append('video', file);
  formData.append('type', 'video');
  formData.append('folder', 'videos');

  const targetUrl = `${API_BASE}/upload.php?type=video`;
  const timeoutMs = Math.max(120000, 60000 + Math.ceil(file.size / (1024 * 1024)) * 15000);

  if (typeof XMLHttpRequest !== 'undefined' && onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', targetUrl, true);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Accept', 'application/json');
      xhr.timeout = timeoutMs;

      if (signal) {
        if (signal.aborted) { xhr.abort(); reject(new Error('Upload aborted.')); return; }
        signal.addEventListener('abort', () => { xhr.abort(); reject(new Error('Upload aborted.')); });
      }

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        try {
          const validated = parseAndValidateUploadResponse(xhr.responseText, xhr.status);
          resolve({
            url: validated.url,
            filename: typeof validated.filename === 'string' ? validated.filename : file.name,
            size: typeof validated.size === 'number' ? validated.size : file.size,
            fileType: typeof validated.fileType === 'string' ? validated.fileType : 'video/mp4',
            media_id: typeof validated.media_id === 'number' ? validated.media_id : undefined,
          });
        } catch (err: unknown) { reject(err); }
      };
      xhr.onerror = () => reject(new Error('Network error during file upload.'));
      xhr.onabort = () => reject(new Error('Upload aborted.'));
      xhr.ontimeout = () => reject(new Error('Upload timed out.'));
      xhr.send(formData);
    });
  }

  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    body: formData,
    signal,
  });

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
    throw new Error('प्रशासक लॉगिन आवश्यक आहे. (Administrator login is required.)');
  }

  if (!files || files.length === 0) return [];
  if (files.length > 20) {
    throw new Error('एकाच वेळी कमाल २० फाइल्स अपलोड करण्याची अनुमती आहे. (Maximum 20 files allowed per upload request.)');
  }

  const processedFiles: File[] = [];
  for (const f of files) {
    processedFiles.push(await prepareImageForUpload(f));
  }

  const formData = new FormData();
  formData.append('folder', 'gallery');
  for (let i = 0; i < processedFiles.length; i++) {
    formData.append('images[]', processedFiles[i]);
  }

  const targetUrl = `${API_BASE}/upload.php`;
  const timeoutMs = Math.max(90000, 60000 + files.length * 10000);

  if (typeof XMLHttpRequest !== 'undefined' && onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', targetUrl, true);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Accept', 'application/json');
      xhr.timeout = timeoutMs;

      if (signal) {
        if (signal.aborted) { xhr.abort(); reject(new Error('Upload aborted.')); return; }
        signal.addEventListener('abort', () => { xhr.abort(); reject(new Error('Upload aborted.')); });
      }

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        try {
          resolve(parseMultiUploadResponse(xhr.responseText, xhr.status, processedFiles));
        } catch (err) { reject(err); }
      };
      xhr.onerror = () => reject(new Error('Network error during file upload.'));
      xhr.onabort = () => reject(new Error('Upload aborted.'));
      xhr.ontimeout = () => reject(new Error('Upload timed out.'));
      xhr.send(formData);
    });
  }

  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    body: formData,
    signal,
  });

  const rawText = await response.text();
  return parseMultiUploadResponse(rawText, response.status, processedFiles);
}
