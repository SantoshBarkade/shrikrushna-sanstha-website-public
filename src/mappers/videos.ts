import type { VideoItem, CategoryKey } from '../types/index.ts';
import { toBoolean } from './helpers.ts';

export interface DbVideoRow {
  id: string;
  title_mr: string;
  title_en: string;
  description_mr?: string;
  description_en?: string;
  category?: string;
  duration_seconds?: number;
  duration_formatted?: string;
  duration_formatted_en?: string;
  thumbnail_url?: string;
  video_url: string;
  publish_date?: string;
  related_activity_title?: string | null;
  display_order?: number;
  published?: number | boolean;
  featured?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export function mapVideoFromDb(row: DbVideoRow): VideoItem {
  return {
    id: String(row.id || ''),
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    description: row.description_mr || '',
    descriptionEn: row.description_en || '',
    category: (row.category || 'शिक्षण') as CategoryKey,
    durationSeconds: row.duration_seconds ? Number(row.duration_seconds) : 180,
    durationFormatted: row.duration_formatted || '०३:००',
    durationFormattedEn: row.duration_formatted_en || '03:00',
    thumbnailUrl: row.thumbnail_url || '',
    videoUrl: row.video_url || '',
    date: row.publish_date || '',
    published: toBoolean(row.published, true),
    featured: toBoolean(row.featured, false),
    relatedActivityTitle: row.related_activity_title || undefined,
  };
}

export function mapVideoToDb(item: VideoItem, displayOrder = 0): DbVideoRow {
  return {
    id: item.id,
    title_mr: item.title || '',
    title_en: item.titleEn || '',
    description_mr: item.description || '',
    description_en: item.descriptionEn || '',
    category: item.category || 'शिक्षण',
    duration_seconds: item.durationSeconds || 180,
    duration_formatted: item.durationFormatted || '०३:००',
    duration_formatted_en: item.durationFormattedEn || '03:00',
    thumbnail_url: item.thumbnailUrl || '',
    video_url: item.videoUrl || '',
    publish_date: item.date || '',
    related_activity_title: item.relatedActivityTitle || null,
    display_order: displayOrder,
    published: item.published ? 1 : 0,
    featured: item.featured ? 1 : 0,
  };
}
