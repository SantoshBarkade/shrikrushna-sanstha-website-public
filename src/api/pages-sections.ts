import { API_BASE, authFetch, getStoredToken } from './client.ts';
import type { PageSectionItem } from '../types/index.ts';
import { mapPageSectionFromDb, mapPageSectionToDb } from '../mappers/pages-sections.ts';

/**
 * Fetch page sections (public or admin preview).
 * GET /api/content.php?resource=page_sections
 */
export async function getPageSections(pageSlug?: string): Promise<PageSectionItem[]> {
  const slugParam = pageSlug ? `&page_slug=${encodeURIComponent(pageSlug)}` : '';
  const token = getStoredToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}/content.php?resource=page_sections${slugParam}`, {
    headers,
  });
  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to fetch page sections (HTTP ${response.status})`);
  }

  return Array.isArray(resData.data) ? resData.data.map(mapPageSectionFromDb) : [];
}

/**
 * Protected administrative section creation:
 * POST /api/content.php?resource=page_sections
 */
export async function createPageSection(
  section: Omit<PageSectionItem, 'id'>
): Promise<PageSectionItem> {
  const payload = mapPageSectionToDb(section);

  const response = await authFetch(`/content.php?resource=page_sections`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to create section (HTTP ${response.status})`);
  }

  return mapPageSectionFromDb(resData.data);
}

/**
 * Protected administrative section update:
 * PUT /api/content.php?resource=page_sections&id=:id
 */
export async function updatePageSection(
  id: number,
  section: Partial<PageSectionItem>
): Promise<PageSectionItem> {
  const payload = mapPageSectionToDb(section);

  const response = await authFetch(
    `/content.php?resource=page_sections&id=${encodeURIComponent(String(id))}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to update section (HTTP ${response.status})`);
  }

  return mapPageSectionFromDb(resData.data);
}

/**
 * Protected administrative section deletion:
 * DELETE /api/content.php?resource=page_sections&id=:id
 */
export async function deletePageSection(id: number): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=page_sections&id=${encodeURIComponent(String(id))}`,
    {
      method: 'DELETE',
    }
  );

  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to delete section (HTTP ${response.status})`);
  }

  return true;
}
