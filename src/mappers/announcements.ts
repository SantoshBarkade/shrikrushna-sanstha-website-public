import type { AnnouncementItem, CategoryKey } from '../types/index.ts';
import { toBoolean } from './helpers.ts';

export interface DbAnnouncementPhotoRow {
  id?: number | string;
  announcement_id?: string;
  image_url: string;
  caption_mr?: string | null;
  caption_en?: string | null;
  display_order?: number;
}

export interface DbAnnouncementRow {
  id: string;
  title_mr: string;
  title_en: string;
  event_date_mr?: string;
  event_date_en?: string;
  is_upcoming?: number | boolean;
  category?: string;
  summary_mr?: string;
  summary_en?: string;
  content_mr?: string;
  content_en?: string;
  cover_image_url?: string | null;
  display_order?: number;
  published?: number | boolean;
  photos?: Array<DbAnnouncementPhotoRow | string>;
  created_at?: string;
  updated_at?: string;
}

export function mapAnnouncementFromDb(
  row: DbAnnouncementRow,
  additionalPhotos?: Array<DbAnnouncementPhotoRow | string>
): AnnouncementItem {
  const rawPhotos = Array.isArray(additionalPhotos)
    ? additionalPhotos
    : Array.isArray(row.photos)
    ? row.photos
    : [];
  const images = rawPhotos
    .map((p) => (typeof p === 'string' ? p : p?.image_url || ''))
    .filter(Boolean);

  return {
    id: String(row.id || ''),
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    date: row.event_date_mr || '',
    dateEn: row.event_date_en || undefined,
    isUpcoming: toBoolean(row.is_upcoming, true),
    category: (row.category || 'शिक्षण') as CategoryKey,
    summary: row.summary_mr || '',
    summaryEn: row.summary_en || '',
    content: row.content_mr || '',
    contentEn: row.content_en || '',
    coverImageUrl: row.cover_image_url || undefined,
    images: images.length > 0 ? images : undefined,
    published: toBoolean(row.published, true),
  };
}

export function mapAnnouncementToDb(
  item: AnnouncementItem,
  displayOrder = 0
): DbAnnouncementRow {
  return {
    id: item.id,
    title_mr: item.title || '',
    title_en: item.titleEn || '',
    event_date_mr: item.date || '',
    event_date_en: item.dateEn || item.date || '',
    is_upcoming: item.isUpcoming ? 1 : 0,
    category: item.category || 'शिक्षण',
    summary_mr: item.summary || '',
    summary_en: item.summaryEn || '',
    content_mr: item.content || '',
    content_en: item.contentEn || '',
    cover_image_url: item.coverImageUrl || null,
    display_order: displayOrder,
    published: item.published ? 1 : 0,
  };
}
