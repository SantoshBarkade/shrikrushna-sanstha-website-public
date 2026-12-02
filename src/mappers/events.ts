import type { EventItem, EventPhoto, EventStatus, CategoryKey } from '../types/index.ts';
import { toBoolean } from './helpers.ts';

export interface DbEventPhotoRow {
  id?: number | string;
  event_id?: string;
  image_url: string;
  caption_mr?: string | null;
  caption_en?: string | null;
  display_order?: number;
}

export interface DbEventRow {
  id: string;
  title_mr: string;
  title_en: string;
  category?: string;
  start_date: string;
  end_date?: string | null;
  event_date_text_mr?: string | null;
  event_date_text_en?: string | null;
  event_time?: string | null;
  venue_mr?: string;
  venue_en?: string;
  summary_mr?: string;
  summary_en?: string;
  description_mr?: string;
  description_en?: string;
  cover_image_url?: string | null;
  status?: string;
  is_featured?: number | boolean;
  published?: number | boolean;
  display_order?: number;
  photos?: DbEventPhotoRow[] | string[];
  created_at?: string;
  updated_at?: string;
}

export function mapEventFromDb(
  row: DbEventRow,
  childPhotos?: DbEventPhotoRow[] | string[]
): EventItem {
  const rawPhotos = childPhotos || row.photos || [];
  const photos: EventPhoto[] = [];
  if (Array.isArray(rawPhotos)) {
    rawPhotos.forEach((p: any, idx: number) => {
      if (typeof p === 'string' && p.trim()) {
        photos.push({
          id: idx + 1,
          eventId: String(row.id || ''),
          imageUrl: p,
          displayOrder: idx + 1,
        });
      } else if (p && typeof p === 'object' && (p.image_url || p.photo_url || p.imageUrl || p.url)) {
        photos.push({
          id: p.id ? Number(p.id) : idx + 1,
          eventId: String(p.event_id || p.eventId || row.id || ''),
          imageUrl: p.image_url || p.imageUrl || p.photo_url || p.url,
          captionMr: p.caption_mr || p.captionMr || undefined,
          captionEn: p.caption_en || p.captionEn || undefined,
          displayOrder: p.display_order !== undefined ? Number(p.display_order) : (p.displayOrder !== undefined ? Number(p.displayOrder) : idx + 1),
        });
      }
    });
  }

  const rawStatus = String(row.status || 'upcoming').toLowerCase();
  const validStatus: EventStatus =
    rawStatus === 'ongoing' || rawStatus === 'completed' || rawStatus === 'cancelled'
      ? rawStatus
      : 'upcoming';

  return {
    id: String(row.id || ''),
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    category: (row.category || 'शिक्षण') as CategoryKey,
    startDate: row.start_date || '',
    endDate: row.end_date || undefined,
    eventDateTextMr: row.event_date_text_mr || undefined,
    eventDateTextEn: row.event_date_text_en || undefined,
    eventTime: row.event_time || undefined,
    venue: row.venue_mr || '',
    venueEn: row.venue_en || '',
    summary: row.summary_mr || '',
    summaryEn: row.summary_en || '',
    description: row.description_mr || '',
    descriptionEn: row.description_en || '',
    coverImageUrl: row.cover_image_url || undefined,
    status: validStatus,
    isFeatured: toBoolean(row.is_featured, false),
    published: toBoolean(row.published, true),
    displayOrder: row.display_order ? Number(row.display_order) : 0,
    photos: photos.length > 0 ? photos : undefined,
  };
}

export function mapEventToDb(
  item: EventItem,
  displayOrder = 0
): DbEventRow {
  const rawPhotos = item.photos || [];
  const dbPhotos: DbEventPhotoRow[] = rawPhotos.map((p: any, idx) => ({
    event_id: item.id,
    image_url: typeof p === 'string' ? p : (p.imageUrl || p.image_url || p.photo_url || p.url || ''),
    caption_mr: typeof p === 'object' && p ? (p.captionMr || p.caption_mr || null) : null,
    caption_en: typeof p === 'object' && p ? (p.captionEn || p.caption_en || null) : null,
    display_order: typeof p === 'object' && p && p.displayOrder !== undefined ? p.displayOrder : (typeof p === 'object' && p && p.display_order ? p.display_order : idx + 1),
  })).filter(p => Boolean(p.image_url));

  return {
    id: item.id,
    title_mr: item.title || '',
    title_en: item.titleEn || '',
    category: item.category || 'शिक्षण',
    start_date: item.startDate || '',
    end_date: item.endDate || null,
    event_date_text_mr: item.eventDateTextMr || null,
    event_date_text_en: item.eventDateTextEn || null,
    event_time: item.eventTime || null,
    venue_mr: item.venue || '',
    venue_en: item.venueEn || '',
    summary_mr: item.summary || '',
    summary_en: item.summaryEn || '',
    description_mr: item.description || '',
    description_en: item.descriptionEn || '',
    cover_image_url: item.coverImageUrl || null,
    status: item.status || 'upcoming',
    is_featured: item.isFeatured ? 1 : 0,
    published: item.published ? 1 : 0,
    display_order: item.displayOrder !== undefined ? item.displayOrder : displayOrder,
    photos: dbPhotos,
  };
}
