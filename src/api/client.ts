import { isValidTokenFormat } from '../utils/auth.ts';

export const SESSION_AUTH_KEY = 'shrikrushna_admin_token_v2';
export const SESSION_ADMIN_KEY = 'shrikrushna_admin_profile_v2';

export const API_BASE = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  '/backend-php-mysql/api'
).replace(/\/+$/, '');

export interface AdminProfile {
  id: number;
  username: string;
  full_name: string;
  role: string;
  email?: string | null;
}

export interface VerifySessionResult {
  isValid: boolean;
  admin?: AdminProfile;
  expiresAt?: string;
  error?: string;
}

export interface LoginResult {
  success: boolean;
  token?: string;
  admin?: AdminProfile;
  expiresAt?: string;
  error?: string;
  statusCode?: number;
}

let onAuthFailureListeners: Array<() => void> = [];

export function onAuthFailure(callback: () => void): () => void {
  onAuthFailureListeners.push(callback);
  return () => {
    onAuthFailureListeners = onAuthFailureListeners.filter((cb) => cb !== callback);
  };
}

export function triggerAuthFailure(): void {
  clearSession();
  onAuthFailureListeners.forEach((cb) => {
    try {
      cb();
    } catch (err) {
      console.error('Auth failure listener error:', err);
    }
  });
}

export function getStoredToken(): string | null {
  try {
    const token = sessionStorage.getItem(SESSION_AUTH_KEY);
    if (token && isValidTokenFormat(token)) {
      return token;
    }
    return null;
  } catch {
    return null;
  }
}

export function getStoredProfile(): AdminProfile | null {
  try {
    const raw = sessionStorage.getItem(SESSION_ADMIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, admin?: AdminProfile): void {
  if (isValidTokenFormat(token)) {
    sessionStorage.setItem(SESSION_AUTH_KEY, token);
    if (admin) {
      sessionStorage.setItem(SESSION_ADMIN_KEY, JSON.stringify(admin));
    }
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    sessionStorage.removeItem(SESSION_ADMIN_KEY);
  } catch {}
}

export async function authFetch(endpoint: string, init: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();
  if (!token) {
    triggerAuthFailure();
    throw new Error('NO_ACTIVE_AUTH_TOKEN');
  }

  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Accept', 'application/json');

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const response = await fetch(url, { ...init, headers });

  if (response.status === 401 || response.status === 403) {
    triggerAuthFailure();
  }

  return response;
}
