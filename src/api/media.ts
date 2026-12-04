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

export interface BulkDeleteUnusedResult {
  deletedCount: number;
  deletedIds: number[];
  filesDeletedFromDisk: number;
  skippedInUseCount: number;
  skippedInUse: Array<{ id: number; file_name: string; file_path: string; references: any[] }>;
  failedCount: number;
  failed: Array<{ id: number; file_name: string; error: string }>;
  message?: string;
}

/**
 * Protected bulk deletion of verified unused media files:
 * POST /api/content.php?resource=media&action=bulk_delete_unused
 * Always re-verifies usage references server-side across all tables before deleting.
 */
export async function bulkDeleteUnusedMedia(
  mode: 'selected' | 'all_unused',
  ids: number[] = []
): Promise<BulkDeleteUnusedResult> {
  const response = await authFetch(
    `/content.php?resource=media&action=bulk_delete_unused`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mode,
        ids: mode === 'selected' ? ids : [],
      }),
    }
  );

  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to bulk delete unused media (HTTP ${response.status})`);
  }

  const d = resData.data || {};
  return {
    deletedCount: Number(d.deleted_count ?? 0),
    deletedIds: Array.isArray(d.deleted_ids) ? d.deleted_ids.map(Number) : [],
    filesDeletedFromDisk: Number(d.files_deleted_from_disk ?? 0),
    skippedInUseCount: Number(d.skipped_in_use_count ?? 0),
    skippedInUse: Array.isArray(d.skipped_in_use) ? d.skipped_in_use : [],
    failedCount: Number(d.failed_count ?? 0),
    failed: Array.isArray(d.failed) ? d.failed : [],
    message: resData.message,
  };
}
