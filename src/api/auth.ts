import { isValidTokenFormat } from '../utils/auth.ts';
import {
  API_BASE,
  getStoredToken,
  saveSession,
  clearSession,
} from './client.ts';
import type {
  VerifySessionResult,
  LoginResult,
} from './client.ts';

export async function verifySession(token: string): Promise<VerifySessionResult> {
  if (!isValidTokenFormat(token)) {
    clearSession();
    return { isValid: false, error: 'INVALID_TOKEN_FORMAT' };
  }

  try {
    const response = await fetch(`${API_BASE}/auth.php?action=verify`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      clearSession();
      return {
        isValid: false,
        error: response.status === 401 ? 'TOKEN_EXPIRED_OR_REVOKED' : 'VERIFICATION_FAILED',
      };
    }

    const data = await response.json();
    if (data && (data.success || data.status === 'success') && data.admin) {
      return {
        isValid: true,
        admin: data.admin,
        expiresAt: data.expires_at,
      };
    }

    clearSession();
    return { isValid: false, error: 'MALFORMED_VERIFY_RESPONSE' };
  } catch (err) {
    return { isValid: false, error: 'NETWORK_ERROR' };
  }
}

export async function login(username: string, password: string): Promise<LoginResult> {
  try {
    const response = await fetch(`${API_BASE}/auth.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        username: username.trim(),
        password,
      }),
    });

    const data = await response.json().catch(() => null);

    if (response.ok && data && (data.success || data.status === 'success') && data.token) {
      if (isValidTokenFormat(data.token)) {
        saveSession(data.token, data.admin);
        return {
          success: true,
          token: data.token,
          admin: data.admin,
          expiresAt: data.expires_at,
        };
      }
      return {
        success: false,
        error: 'INVALID_TOKEN_FORMAT_FROM_SERVER',
        statusCode: 502,
      };
    }

    return {
      success: false,
      error: data?.message || 'Invalid username or password.',
      statusCode: response.status,
    };
  } catch (err) {
    return {
      success: false,
      error: 'NETWORK_ERROR',
      statusCode: 0,
    };
  }
}

export async function logout(): Promise<void> {
  const token = getStoredToken();
  if (token) {
    try {
      await fetch(`${API_BASE}/auth.php?action=logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.warn('Backend logout notification failed:', err);
    }
  }
  clearSession();
}
