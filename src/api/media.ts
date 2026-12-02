import { authFetch } from './client.ts';
import type { MediaFileItem } from '../types/index.ts';
import { mapMediaFileFromDb } from '../mappers/media.ts';

/**
 * Protected administrative media inventory read:
 * GET /api/content.php?resource=media
 */
export async function getMediaFiles(): Promise<MediaFileItem[]> {
  const response = await authFetch(`/content.php?resource=media`);
  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to fetch media inventory (HTTP ${response.status})`);
  }

  return Array.isArray(resData.data) ? resData.data.map(mapMediaFileFromDb) : [];
}

/**
 * Protected administrative media metadata update:
 * PUT /api/content.php?resource=media&id=:id
 */
export async function updateMediaFile(
  id: number,
  meta: { altTextMr?: string; altTextEn?: string }
): Promise<MediaFileItem> {
  const payload = {
    alt_text_mr: meta.altTextMr ?? null,
    alt_text_en: meta.altTextEn ?? null,
  };

  const response = await authFetch(
    `/content.php?resource=media&id=${encodeURIComponent(String(id))}`,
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
    throw new Error(resData?.message || `Failed to update media (HTTP ${response.status})`);
  }

  return mapMediaFileFromDb(resData.data);
}

/**
 * Protected administrative media deletion with dependency protection:
 * DELETE /api/content.php?resource=media&id=:id
 */
export async function deleteMediaFile(id: number): Promise<{
  success: boolean;
  message?: string;
  inUse?: boolean;
  references?: any[];
}> {
  const response = await authFetch(
    `/content.php?resource=media&id=${encodeURIComponent(String(id))}`,
    {
      method: 'DELETE',
    }
  );

  const resData = await response.json().catch(() => null);
  if (response.status === 409 || resData?.error_code === 'MEDIA_IN_USE') {
    return {
      success: false,
      inUse: true,
      message: resData?.message || 'हा मीडिया घटक इतरत्र वापरात असल्याने हटवता येत नाही.',
      references: resData?.references || [],
    };
  }

  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to delete media (HTTP ${response.status})`);
  }

  return {
    success: true,
    message: resData?.message,
  };
}
