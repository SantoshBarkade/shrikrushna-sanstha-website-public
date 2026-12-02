import { API_BASE, getStoredToken } from './client.ts';
import { mapPublicContentPayload } from '../mappers/public-content.ts';
import type { PublicContentResponse } from '../mappers/public-content.ts';

export async function getPublicContent(options: { adminPreview?: boolean } = {}): Promise<any> {
  const adminParam = options.adminPreview ? '&admin=1' : '';
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.adminPreview) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE}/content.php?resource=all${adminParam}`, {
    method: 'GET',
    headers,
  });
  if (!response.ok) {
    throw new Error(`Failed to load content (HTTP ${response.status})`);
  }
  return response.json();
}

export async function getMappedPublicContent(
  options: { adminPreview?: boolean } = {}
): Promise<PublicContentResponse> {
  const raw = await getPublicContent(options);
  return mapPublicContentPayload(raw);
}

export async function getPublicResource(resource: string): Promise<any> {
  const sanitized = encodeURIComponent(resource.trim());
  const response = await fetch(`${API_BASE}/content.php?resource=${sanitized}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to load resource '${resource}' (HTTP ${response.status})`);
  }
  return response.json();
}
