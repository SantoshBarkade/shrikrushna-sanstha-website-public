import { API_BASE } from '../api/client.ts';

function getConfiguredMediaBase(): string {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_MEDIA_BASE_URL) {
    return String(import.meta.env.VITE_MEDIA_BASE_URL);
  }
  return '';
}

function normalizeUrlSlashes(value: string): string {
  return value.replace(/\/+$/, '');
}

/**
 * Derives the backend origin/base URL (without trailing `/api` or `/backend-php-mysql/api`)
 * for resolving uploaded media paths when the API runs cross-origin (e.g. Vercel preview
 * talking to a remote PHP backend). Returns `''` when using same-origin relative API paths
 * such as local Vite dev proxy or cPanel same-origin deployment.
 */
export function getMediaBaseUrl(
  apiBase: string = API_BASE,
  explicitMediaBase: string = getConfiguredMediaBase()
): string {
  const override = explicitMediaBase.trim();
  if (/^https?:\/\//i.test(override)) {
    try {
      const parsed = new URL(override);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const cleanPath = parsed.pathname
          .replace(/\/(?:backend-php-mysql\/)?uploads\/?$/i, '')
          .replace(/\/+$/, '');
        return `${parsed.origin}${cleanPath}`;
      }
    } catch {
      // Ignore malformed explicit override and fall back to apiBase
    }
  }

  const normalizedApiBase = apiBase.trim();
  if (!/^https?:\/\//i.test(normalizedApiBase)) {
    return '';
  }

  try {
    const parsed = new URL(normalizedApiBase);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const basePath = parsed.pathname
      .replace(/\/(?:backend-php-mysql\/)?api\/?$/i, '')
      .replace(/\/+$/, '');
    return normalizeUrlSlashes(`${parsed.origin}${basePath}`);
  } catch {
    return '';
  }
}

/**
 * Resolves uploaded media paths (`/backend-php-mysql/uploads/...`, `/uploads/...`,
 * `uploads/...`, or localhost upload URLs) against the remote backend host when
 * configured cross-origin via `VITE_API_BASE_URL` / `VITE_MEDIA_BASE_URL`, while
 * preserving:
 * - Same-origin `/backend-php-mysql/uploads/...` paths for cPanel & Vite proxy
 * - Static `public/` assets on the frontend origin (e.g. `/hero-village-bg.jpg`)
 * - External HTTPS URLs (`https://...`), `data:`, `blob:`, `mailto:`, `tel:`
 */
export function resolveMediaUrl(
  url?: string | null,
  apiBase: string = API_BASE,
  explicitMediaBase: string = getConfiguredMediaBase()
): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#') return '';

  // Never rewrite embedded/local browser URLs or contact schemes
  if (/^(?:data:|blob:|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }

  // Reject protocol-relative //host URLs cleanly by not blindly resolving them
  if (trimmed.startsWith('//')) {
    return trimmed;
  }

  let candidate = trimmed;

  // Normalize localhost / 127.0.0.1 PHP dev server upload URLs back into canonical relative upload paths
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const isLocalHost =
        parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      if (isLocalHost && /^\/(?:backend-php-mysql\/)?uploads\//i.test(parsed.pathname)) {
        candidate = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      } else {
        return trimmed;
      }
    } catch {
      return trimmed;
    }
  }

  // Separate query & hash fragment before normalizing path
  let pathPart = candidate;
  let suffix = '';
  const suffixIdx = candidate.search(/[?#]/);
  if (suffixIdx !== -1) {
    pathPart = candidate.slice(0, suffixIdx);
    suffix = candidate.slice(suffixIdx);
  }

  const uploadMatch = pathPart.match(/^\/?(?:backend-php-mysql\/)?uploads\/(.+)$/i);
  if (!uploadMatch) {
    // Non-upload frontend assets (e.g. /sanstha-building.jpg, /about-landscape.jpg) stay on frontend origin
    return trimmed;
  }

  const canonicalUploadPath = `/backend-php-mysql/uploads/${uploadMatch[1]}${suffix}`;
  const mediaBase = getMediaBaseUrl(apiBase, explicitMediaBase);
  return mediaBase ? `${mediaBase}${canonicalUploadPath}` : canonicalUploadPath;
}
