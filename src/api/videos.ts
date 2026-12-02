import { authFetch } from './client.ts';
import type { VideoItem } from '../types/index.ts';
import { mapVideoFromDb, mapVideoToDb } from '../mappers/videos.ts';

/**
 * Protected administrative video mutation: Create new video in MySQL.
 * POST /api/content.php?resource=videos
 */
export async function createVideo(item: Omit<VideoItem, 'id'> & { id?: string }): Promise<VideoItem> {
  const tempId = item.id || `vid-${Date.now()}`;
  const fullItem: VideoItem = {
    ...item,
    id: tempId,
  };
  const dbPayload = mapVideoToDb(fullItem);

  const response = await authFetch(`/content.php?resource=videos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create video (HTTP ${response.status})`);
  }

  return mapVideoFromDb(data.data);
}

/**
 * Protected administrative video mutation: Update existing video in MySQL.
 * PUT /api/content.php?resource=videos&id=:id
 */
export async function updateVideo(id: string, item: Partial<VideoItem>): Promise<VideoItem> {
  // Map camelCase fields to snake_case payload for MySQL
  const payload: Record<string, any> = { id };
  if (item.title !== undefined) payload.title_mr = item.title;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if (item.description !== undefined) payload.description_mr = item.description;
  if (item.descriptionEn !== undefined) payload.description_en = item.descriptionEn;
  if (item.category !== undefined) payload.category = item.category;
  if (item.videoUrl !== undefined) payload.video_url = item.videoUrl;
  if (item.thumbnailUrl !== undefined) payload.thumbnail_url = item.thumbnailUrl;
  if (item.date !== undefined) payload.publish_date = item.date;
  if (item.relatedActivityTitle !== undefined) payload.related_activity_title = item.relatedActivityTitle;
  if (item.durationSeconds !== undefined) payload.duration_seconds = item.durationSeconds;
  if (item.durationFormatted !== undefined) payload.duration_formatted = item.durationFormatted;
  if (item.durationFormattedEn !== undefined) payload.duration_formatted_en = item.durationFormattedEn;
  if ((item as any).displayOrder !== undefined) payload.display_order = (item as any).displayOrder;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;
  if (item.featured !== undefined) payload.featured = item.featured ? 1 : 0;

  const response = await authFetch(`/content.php?resource=videos&id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to update video (HTTP ${response.status})`);
  }

  return mapVideoFromDb(data.data);
}

/**
 * Protected administrative video mutation: Delete video from MySQL.
 * DELETE /api/content.php?resource=videos&id=:id
 */
export async function deleteVideo(id: string): Promise<boolean> {
  const response = await authFetch(`/content.php?resource=videos&id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete video (HTTP ${response.status})`);
  }

  return true;
}
