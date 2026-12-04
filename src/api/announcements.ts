import { authFetch } from './client.ts';
import type { AnnouncementItem } from '../types/index.ts';
import { mapAnnouncementFromDb, mapAnnouncementToDb } from '../mappers/announcements.ts';

/**
 * Protected administrative announcement mutation: Create new announcement in MySQL.
 * POST /api/content.php?resource=announcements
 */
export async function createAnnouncement(
  item: Omit<AnnouncementItem, 'id'> & { id?: string }
): Promise<AnnouncementItem> {
  const tempId = item.id || `ann-${Date.now()}`;
  const fullItem: AnnouncementItem = {
    ...item,
    id: tempId,
  };
  const dbPayload = {
    ...mapAnnouncementToDb(fullItem),
    photos: Array.isArray(fullItem.images) ? fullItem.images : [],
  };

  const response = await authFetch(`/content.php?resource=announcements`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create announcement (HTTP ${response.status})`);
  }

  return mapAnnouncementFromDb(data.data, data.data?.photos);
}

/**
 * Protected administrative announcement mutation: Update existing announcement in MySQL.
 * PUT /api/content.php?resource=announcements&id=:id
 */
export async function updateAnnouncement(
  id: string,
  item: Partial<AnnouncementItem>
): Promise<AnnouncementItem> {
  const payload: Record<string, any> = { id };
  if (item.title !== undefined) payload.title_mr = item.title;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if (item.summary !== undefined) payload.summary_mr = item.summary;
  if (item.summaryEn !== undefined) payload.summary_en = item.summaryEn;
  if (item.content !== undefined) payload.content_mr = item.content;
  if (item.contentEn !== undefined) payload.content_en = item.contentEn;
  if (item.category !== undefined) payload.category = item.category;
  if (item.date !== undefined) payload.event_date_mr = item.date;
  if (item.dateEn !== undefined) payload.event_date_en = item.dateEn;
  if (item.isUpcoming !== undefined) payload.is_upcoming = item.isUpcoming ? 1 : 0;
  if (item.coverImageUrl !== undefined) payload.cover_image_url = item.coverImageUrl;
  if (item.images !== undefined) payload.photos = Array.isArray(item.images) ? item.images : [];
  if ((item as any).displayOrder !== undefined) payload.display_order = (item as any).displayOrder;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;

  const response = await authFetch(
    `/content.php?resource=announcements&id=${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to update announcement (HTTP ${response.status})`);
  }

  return mapAnnouncementFromDb(data.data, data.data?.photos);
}

/**
 * Protected administrative announcement mutation: Delete announcement from MySQL.
 * DELETE /api/content.php?resource=announcements&id=:id
 */
export async function deleteAnnouncement(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=announcements&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete announcement (HTTP ${response.status})`);
  }

  return true;
}
