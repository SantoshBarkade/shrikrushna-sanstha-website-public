import { authFetch } from './client.ts';
import type { EventItem } from '../types/index.ts';
import { mapEventToDb } from '../mappers/events.ts';

/**
 * Protected administrative event mutation: Create new event in MySQL.
 * POST /api/content.php?resource=events
 */
export async function createEvent(
  item: (Omit<EventItem, 'id'> & { id?: string }) | Record<string, any>
): Promise<any> {
  const tempId = item.id || `evt-${Date.now()}`;
  let dbPayload: Record<string, any>;

  if ('title_mr' in item) {
    dbPayload = { id: tempId, ...item };
  } else {
    const fullItem: EventItem = {
      ...(item as any),
      id: tempId,
    };
    dbPayload = mapEventToDb(fullItem);
  }

  const response = await authFetch(`/content.php?resource=events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create event (HTTP ${response.status})`);
  }

  return data.data;
}

/**
 * Protected administrative event mutation: Update existing event in MySQL.
 * PUT /api/content.php?resource=events&id=:id
 */
export async function updateEvent(
  id: string,
  item: Partial<EventItem> | Record<string, any>
): Promise<any> {
  const payload: Record<string, any> = { id };
  if ('title' in item && item.title !== undefined) payload.title_mr = item.title;
  if ('titleEn' in item && item.titleEn !== undefined) payload.title_en = item.titleEn;
  if ('category' in item && item.category !== undefined) payload.category = item.category;
  if ('startDate' in item && item.startDate !== undefined) payload.start_date = item.startDate;
  if ('endDate' in item) payload.end_date = item.endDate || null;
  if ('eventDateTextMr' in item) payload.event_date_text_mr = item.eventDateTextMr || null;
  if ('eventDateTextEn' in item) payload.event_date_text_en = item.eventDateTextEn || null;
  if ('eventTime' in item) payload.event_time = item.eventTime || null;
  if ('venue' in item && item.venue !== undefined) payload.venue_mr = item.venue;
  if ('venueEn' in item && item.venueEn !== undefined) payload.venue_en = item.venueEn;
  if ('summary' in item && item.summary !== undefined) payload.summary_mr = item.summary;
  if ('summaryEn' in item && item.summaryEn !== undefined) payload.summary_en = item.summaryEn;
  if ('description' in item && item.description !== undefined) payload.description_mr = item.description;
  if ('descriptionEn' in item && item.descriptionEn !== undefined) payload.description_en = item.descriptionEn;
  if ('coverImageUrl' in item) payload.cover_image_url = item.coverImageUrl || null;
  if ('status' in item && item.status !== undefined) payload.status = item.status;
  if ('isFeatured' in item && item.isFeatured !== undefined) payload.is_featured = item.isFeatured ? 1 : 0;
  if ('published' in item && item.published !== undefined) payload.published = item.published ? 1 : 0;
  if ('displayOrder' in item && item.displayOrder !== undefined) payload.display_order = item.displayOrder;
  if ('photos' in item) {
    if (Array.isArray(item.photos)) {
      payload.photos = item.photos
        .map((p: any, idx: number) => ({
          event_id: id,
          image_url: typeof p === 'string' ? p : (p.imageUrl || p.image_url || p.photo_url || p.url || ''),
          caption_mr: typeof p === 'object' && p ? (p.captionMr || p.caption_mr || null) : null,
          caption_en: typeof p === 'object' && p ? (p.captionEn || p.caption_en || null) : null,
          display_order: typeof p === 'object' && p && p.displayOrder !== undefined ? p.displayOrder : (typeof p === 'object' && p && p.display_order ? p.display_order : idx + 1),
        }))
        .filter((p: any) => Boolean(p.image_url));
    } else {
      payload.photos = [];
    }
  }

  // Merge any raw DB fields directly passed
  for (const [k, v] of Object.entries(item)) {
    if (k.includes('_') && !(k in payload)) {
      payload[k] = v;
    } else if (k === 'status' && !(k in payload)) {
      payload.status = v;
    }
  }

  const response = await authFetch(
    `/content.php?resource=events&id=${encodeURIComponent(id)}`,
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
    throw new Error(data?.message || `Failed to update event (HTTP ${response.status})`);
  }

  return data.data;
}

/**
 * Protected administrative event mutation: Delete event from MySQL.
 * DELETE /api/content.php?resource=events&id=:id
 */
export async function deleteEvent(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=events&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete event (HTTP ${response.status})`);
  }

  return true;
}
