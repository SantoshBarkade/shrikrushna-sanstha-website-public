import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiClient,
  SESSION_AUTH_KEY,
  UPLOAD_DIAGNOSTICS_FLAG_KEY,
  isUploadDiagnosticsEnabled,
  uploadGalleryImages,
  uploadVideo,
} from '../api/index.ts';

if (typeof globalThis.sessionStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  };
}

if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  };
}

const VALID_TOKEN = 'a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0';

interface CapturedLog {
  level: 'info' | 'error';
  tag: unknown;
  entry: Record<string, unknown>;
}

function captureDiagConsole<T>(fn: (logs: CapturedLog[]) => Promise<T>): Promise<T> {
  const logs: CapturedLog[] = [];
  const origInfo = console.info;
  const origError = console.error;
  console.info = (tag: unknown, entry?: unknown) => {
    if (tag === '[upload-diag]' && entry && typeof entry === 'object') {
      logs.push({ level: 'info', tag, entry: entry as Record<string, unknown> });
    }
  };
  console.error = (tag: unknown, entry?: unknown) => {
    if (tag === '[upload-diag]' && entry && typeof entry === 'object') {
      logs.push({ level: 'error', tag, entry: entry as Record<string, unknown> });
    }
  };
  return fn(logs).finally(() => {
    console.info = origInfo;
    console.error = origError;
  });
}

function withDiagnosticsFlag<T>(enabled: boolean, fn: () => Promise<T> | T): Promise<T> {
  const globalScope = globalThis as { __UPLOAD_DIAGNOSTICS__?: unknown };
  const prevGlobal = globalScope.__UPLOAD_DIAGNOSTICS__;
  const prevStorage = localStorage.getItem(UPLOAD_DIAGNOSTICS_FLAG_KEY);
  globalScope.__UPLOAD_DIAGNOSTICS__ = enabled;

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (prevGlobal === undefined) {
        delete globalScope.__UPLOAD_DIAGNOSTICS__;
      } else {
        globalScope.__UPLOAD_DIAGNOSTICS__ = prevGlobal;
      }
      if (prevStorage === null) {
        localStorage.removeItem(UPLOAD_DIAGNOSTICS_FLAG_KEY);
      } else {
        localStorage.setItem(UPLOAD_DIAGNOSTICS_FLAG_KEY, prevStorage);
      }
    });
}

class LifecycleMockXHR {
  public readyState = 0;
  public status = 0;
  public responseText = '';
  public timeout = 0;
  public headers: Record<string, string> = {};
  public upload = { onprogress: null as ((e: any) => void) | null };
  public onload: (() => void) | null = null;
  public onerror: (() => void) | null = null;
  public onabort: (() => void) | null = null;
  public ontimeout: (() => void) | null = null;
  public onSend: (xhr: LifecycleMockXHR) => void = () => {};

  open(_method: string, _url: string) {
    this.readyState = 1;
  }
  setRequestHeader(name: string, val: string) {
    this.headers[name] = val;
  }
  abort() {
    this.readyState = 4;
    this.status = 0;
    this.onabort?.();
  }
  send(_body?: any) {
    this.onSend(this);
  }
}

test('Diagnostics flag: disabled by default, toggleable via localStorage/global, blocked in production', async () => {
  const globalScope = globalThis as { __UPLOAD_DIAGNOSTICS__?: unknown };
  const prevGlobal = globalScope.__UPLOAD_DIAGNOSTICS__;
  const prevStorage = localStorage.getItem(UPLOAD_DIAGNOSTICS_FLAG_KEY);
  const prevNodeEnv = process.env.NODE_ENV;

  try {
    delete globalScope.__UPLOAD_DIAGNOSTICS__;
    localStorage.removeItem(UPLOAD_DIAGNOSTICS_FLAG_KEY);
    delete process.env.NODE_ENV;

    assert.equal(isUploadDiagnosticsEnabled(), false);

    localStorage.setItem(UPLOAD_DIAGNOSTICS_FLAG_KEY, '1');
    assert.equal(isUploadDiagnosticsEnabled(), true);

    localStorage.removeItem(UPLOAD_DIAGNOSTICS_FLAG_KEY);
    assert.equal(isUploadDiagnosticsEnabled(), false);

    globalScope.__UPLOAD_DIAGNOSTICS__ = true;
    assert.equal(isUploadDiagnosticsEnabled(), true);

    process.env.NODE_ENV = 'production';
    assert.equal(isUploadDiagnosticsEnabled(), false);
  } finally {
    if (prevGlobal === undefined) delete globalScope.__UPLOAD_DIAGNOSTICS__;
    else globalScope.__UPLOAD_DIAGNOSTICS__ = prevGlobal;
    if (prevStorage === null) localStorage.removeItem(UPLOAD_DIAGNOSTICS_FLAG_KEY);
    else localStorage.setItem(UPLOAD_DIAGNOSTICS_FLAG_KEY, prevStorage);
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }
});

test('Diagnostics disabled: emits zero console logs and preserves normal upload', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const file = new File(['abc'], 'quiet.jpg', { type: 'image/jpeg' });
  const origXHR = (globalThis as any).XMLHttpRequest;

  try {
    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = (xhr: LifecycleMockXHR) => {
        xhr.upload.onprogress?.({ lengthComputable: true, loaded: 3, total: 3 });
        xhr.readyState = 4;
        xhr.status = 201;
        xhr.responseText = JSON.stringify({
          status: 'success',
          success: true,
          url: '/backend-php-mysql/uploads/gallery/gal_quiet.jpg',
          filename: 'gal_quiet.jpg',
          size: 3,
        });
        xhr.onload?.();
      };
    };

    await withDiagnosticsFlag(false, async () => {
      await captureDiagConsole(async (logs) => {
        const res = await ApiClient.uploadImage(file, () => {}, 'gallery');
        assert.equal(res.url, '/backend-php-mysql/uploads/gallery/gal_quiet.jpg');
        assert.equal(logs.length, 0);
      });
    });
  } finally {
    (globalThis as any).XMLHttpRequest = origXHR;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('Diagnostics lifecycle: logs start, upload.onprogress, and onload success without leaking secrets', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const file = new File(['secret-file-body-123'], 'sample.jpg', { type: 'image/jpeg' });
  const origXHR = (globalThis as any).XMLHttpRequest;

  try {
    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = (xhr: LifecycleMockXHR) => {
        xhr.upload.onprogress?.({ lengthComputable: true, loaded: 10, total: 20 });
        xhr.readyState = 4;
        xhr.status = 201;
        xhr.responseText = JSON.stringify({
          status: 'success',
          success: true,
          url: '/backend-php-mysql/uploads/events/evt_ok.jpg',
          filename: 'evt_ok.jpg',
          size: 20,
        });
        xhr.onload?.();
      };
    };

    await withDiagnosticsFlag(true, async () => {
      await captureDiagConsole(async (logs) => {
        const res = await ApiClient.uploadImage(file, () => {}, 'events');
        assert.equal(res.url, '/backend-php-mysql/uploads/events/evt_ok.jpg');
        assert.equal(logs.length, 3);
        assert.deepEqual(
          logs.map((l) => l.entry.xhrEvent),
          ['start', 'upload.onprogress', 'onload']
        );

        const reqId = logs[0].entry.requestId;
        assert.match(String(reqId), /^upl_/);
        for (const item of logs) {
          assert.equal(item.level, 'info');
          assert.equal(item.entry.requestId, reqId);
          assert.equal(item.entry.fileName, 'sample.jpg');
          assert.equal(item.entry.destination, 'events');
          const serialized = JSON.stringify(item.entry);
          assert.ok(!serialized.includes(VALID_TOKEN));
          assert.ok(!serialized.includes('Bearer'));
          assert.ok(!serialized.includes('secret-file-body-123'));
        }
        assert.equal(logs[1].entry.loaded, 10);
        assert.equal(logs[1].entry.total, 20);
        assert.equal(logs[1].entry.percent, 50);
        assert.equal(logs[2].entry.ok, true);
        assert.equal(logs[2].entry.readyState, 4);
        assert.equal(logs[2].entry.status, 201);
      });
    });
  } finally {
    (globalThis as any).XMLHttpRequest = origXHR;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('Diagnostics failures: logs full required metadata for onerror, ontimeout, onabort, and onload HTTP error', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const origXHR = (globalThis as any).XMLHttpRequest;
  const origNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: true },
  });

  try {
    // 1. xhr.onerror (status 0)
    const errFile = new File(['jpegbytes'], 'IMG20260731201142.jpg.jpeg', { type: 'image/jpeg' });
    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = (xhr: LifecycleMockXHR) => {
        xhr.readyState = 4;
        xhr.status = 0;
        xhr.onerror?.();
      };
    };

    await withDiagnosticsFlag(true, async () => {
      await captureDiagConsole(async (logs) => {
        await assert.rejects(
          () => ApiClient.uploadImage(errFile, () => {}, 'gallery'),
          (err: any) => err.code === 'NETWORK_TIMEOUT' && err.status === 0
        );
        const failLog = logs.find((l) => l.level === 'error');
        assert.ok(failLog);
        assert.equal(failLog.entry.xhrEvent, 'onerror');
        assert.equal(failLog.entry.fileName, 'IMG20260731201142.jpg.jpeg');
        assert.equal(failLog.entry.fileSize, 9);
        assert.equal(failLog.entry.mimeType, 'image/jpeg');
        assert.equal(failLog.entry.destination, 'gallery');
        assert.equal(failLog.entry.readyState, 4);
        assert.equal(failLog.entry.status, 0);
        assert.equal(typeof failLog.entry.elapsedMs, 'number');
        assert.equal(failLog.entry.online, true);
        assert.equal(failLog.entry.errorCode, 'NETWORK_TIMEOUT');
        assert.match(String(failLog.entry.requestId), /^upl_/);
      });
    });

    // 2. xhr.ontimeout
    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = (xhr: LifecycleMockXHR) => {
        xhr.readyState = 1;
        xhr.status = 0;
        xhr.ontimeout?.();
      };
    };

    await withDiagnosticsFlag(true, async () => {
      await captureDiagConsole(async (logs) => {
        await assert.rejects(
          () => ApiClient.uploadImage(errFile, () => {}, 'events'),
          (err: any) => err.code === 'NETWORK_TIMEOUT' && err.status === 408
        );
        const failLog = logs.find((l) => l.level === 'error');
        assert.ok(failLog);
        assert.equal(failLog.entry.xhrEvent, 'ontimeout');
        assert.equal(failLog.entry.readyState, 1);
        assert.equal(failLog.entry.status, 0);
        assert.equal(failLog.entry.errorStatus, 408);
        assert.equal(failLog.entry.destination, 'events');
      });
    });

    // 3. xhr.onabort
    const controller = new AbortController();
    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = () => {
        setTimeout(() => controller.abort(), 5);
      };
    };

    await withDiagnosticsFlag(true, async () => {
      await captureDiagConsole(async (logs) => {
        await assert.rejects(
          () => ApiClient.uploadImage(errFile, () => {}, 'reports', controller.signal),
          (err: any) => err.code === 'UPLOAD_ABORTED'
        );
        const failLog = logs.find((l) => l.level === 'error');
        assert.ok(failLog);
        assert.equal(failLog.entry.xhrEvent, 'onabort');
        assert.equal(failLog.entry.destination, 'reports');
        assert.equal(failLog.entry.errorCode, 'UPLOAD_ABORTED');
      });
    });

    // 4. xhr.onload with HTTP 500 error & video upload failure
    const videoFile = new File(['mp4bytes'], 'clip.mp4', { type: 'video/mp4' });
    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = (xhr: LifecycleMockXHR) => {
        xhr.readyState = 4;
        xhr.status = 500;
        xhr.responseText = JSON.stringify({ status: 'error', success: false, message: 'Server fail' });
        xhr.onload?.();
      };
    };

    await withDiagnosticsFlag(true, async () => {
      await captureDiagConsole(async (logs) => {
        await assert.rejects(
          () => uploadVideo(videoFile, () => {}),
          (err: any) => err.status === 500
        );
        const failLog = logs.find((l) => l.level === 'error');
        assert.ok(failLog);
        assert.equal(failLog.entry.xhrEvent, 'onload');
        assert.equal(failLog.entry.destination, 'videos');
        assert.equal(failLog.entry.readyState, 4);
        assert.equal(failLog.entry.status, 500);
        assert.equal(failLog.entry.ok, false);
        assert.equal(failLog.entry.errorStatus, 500);
      });
    });

    // 5. uploadGalleryImages multi-file XHR onerror
    const g1 = new File(['a'], 'g1.jpg', { type: 'image/jpeg' });
    const g2 = new File(['bb'], 'g2.png', { type: 'image/png' });
    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = (xhr: LifecycleMockXHR) => {
        xhr.readyState = 4;
        xhr.status = 0;
        xhr.onerror?.();
      };
    };

    await withDiagnosticsFlag(true, async () => {
      await captureDiagConsole(async (logs) => {
        await assert.rejects(
          () => uploadGalleryImages([g1, g2], () => {}),
          (err: any) => err.code === 'NETWORK_TIMEOUT' && err.status === 0
        );
        const failLog = logs.find((l) => l.level === 'error');
        assert.ok(failLog);
        assert.equal(failLog.entry.xhrEvent, 'onerror');
        assert.equal(failLog.entry.destination, 'gallery');
        assert.equal(failLog.entry.fileName, 'g1.jpg, g2.png');
        assert.equal(failLog.entry.fileSize, 3);
      });
    });
  } finally {
    (globalThis as any).XMLHttpRequest = origXHR;
    if (origNavigatorDesc) {
      Object.defineProperty(globalThis, 'navigator', origNavigatorDesc);
    }
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});

test('Diagnostics resilience: throwing console logger does not change upload success, failure, or 503 retry', async () => {
  sessionStorage.setItem(SESSION_AUTH_KEY, VALID_TOKEN);
  const file = new File(['abc'], 'retry.jpg', { type: 'image/jpeg' });
  const origXHR = (globalThis as any).XMLHttpRequest;
  const origInfo = console.info;
  const origError = console.error;
  let attempts = 0;

  try {
    console.info = () => {
      throw new Error('console.info broken');
    };
    console.error = () => {
      throw new Error('console.error broken');
    };

    (globalThis as any).XMLHttpRequest = class extends LifecycleMockXHR {
      onSend = (xhr: LifecycleMockXHR) => {
        attempts++;
        xhr.readyState = 4;
        if (attempts === 1) {
          xhr.status = 503;
          xhr.responseText = JSON.stringify({ success: false, message: 'Busy' });
        } else {
          xhr.status = 201;
          xhr.responseText = JSON.stringify({
            success: true,
            url: '/backend-php-mysql/uploads/officials/off_retry_ok.jpg',
          });
        }
        xhr.onload?.();
      };
    };

    await withDiagnosticsFlag(true, async () => {
      const res = await ApiClient.uploadImage(file, () => {}, 'officials');
      assert.equal(attempts, 2);
      assert.equal(res.url, '/backend-php-mysql/uploads/officials/off_retry_ok.jpg');
    });
  } finally {
    console.info = origInfo;
    console.error = origError;
    (globalThis as any).XMLHttpRequest = origXHR;
    sessionStorage.removeItem(SESSION_AUTH_KEY);
  }
});
