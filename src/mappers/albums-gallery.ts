import type { GalleryAlbumItem, GalleryItem, CategoryKey } from '../types/index.ts';
import { toBoolean } from './helpers.ts';

export interface DbGalleryAlbumRow {
  id: string;
  title_mr: string;
  title_en: string;
  description_mr?: string | null;
  description_en?: string | null;
  category?: string;
  cover_image_url?: string | null;
  event_date?: string | null;
  display_mode?: string;
  display_order?: number;
  published?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface DbGalleryPhotoRow {
  id: string;
  album_id?: string | null;
  activity_id?: string | null;
  title_mr: string;
  title_en: string;
  caption_mr?: string;
  caption_en?: string;
  alt_text_mr?: string | null;
  alt_text_en?: string | null;
  category?: string;
  image_url: string;
  year?: number;
  featured_on_home?: number | boolean;
  display_order?: number;
  published?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export function mapGalleryAlbumFromDb(row: DbGalleryAlbumRow): GalleryAlbumItem {
  return {
    id: String(row.id || ''),
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    description: row.description_mr || undefined,
    descriptionEn: row.description_en || undefined,
    category: row.category || 'इतर',
    coverImageUrl: row.cover_image_url || undefined,
    eventDate: row.event_date || undefined,
    displayMode: (row.display_mode === 'carousel' ? 'carousel' : 'grid') as 'grid' | 'carousel',
    displayOrder: row.display_order !== undefined && row.display_order !== null ? Number(row.display_order) : 0,
    published: toBoolean(row.published, true),
  };
}

export function mapGalleryAlbumToDb(item: GalleryAlbumItem, displayOrder = 0): DbGalleryAlbumRow {
  return {
    id: item.id,
    title_mr: item.title || '',
    title_en: item.titleEn || item.title || '',
    description_mr: item.description || null,
    description_en: item.descriptionEn || null,
    category: item.category || 'इतर',
    cover_image_url: item.coverImageUrl || '',
    event_date: item.eventDate || null,
    display_mode: item.displayMode === 'carousel' ? 'carousel' : 'grid',
    display_order: item.displayOrder !== undefined ? item.displayOrder : displayOrder,
    published: item.published ? 1 : 0,
  };
}

export function mapGalleryPhotoFromDb(row: DbGalleryPhotoRow): GalleryItem {
  return {
    id: String(row.id || ''),
    albumId: row.album_id || undefined,
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    caption: row.caption_mr || '',
    captionEn: row.caption_en || '',
    altText: row.alt_text_mr || row.title_mr || '',
    altTextEn: row.alt_text_en || undefined,
    category: (row.category || 'सर्व') as CategoryKey,
    imageUrl: row.image_url || '',
    year: row.year ? Number(row.year) : 2026,
    activityId: row.activity_id || undefined,
    featuredOnHome: toBoolean(row.featured_on_home, false),
    displayOrder: row.display_order !== undefined && row.display_order !== null ? Number(row.display_order) : 0,
    published: toBoolean(row.published, true),
  };
}

export function mapGalleryPhotoToDb(item: GalleryItem, displayOrder = 0): DbGalleryPhotoRow {
  return {
    id: item.id,
    album_id: item.albumId || null,
    activity_id: item.activityId || null,
    title_mr: item.title || '',
    title_en: item.titleEn || item.title || '',
    caption_mr: item.caption || item.title || '',
    caption_en: item.captionEn || item.titleEn || item.title || '',
    alt_text_mr: item.altText || item.title || null,
    alt_text_en: item.altTextEn || item.titleEn || null,
    category: item.category || 'सर्व',
    image_url: item.imageUrl || '',
    year: item.year || 2026,
    featured_on_home: item.featuredOnHome ? 1 : 0,
    display_order: item.displayOrder !== undefined ? item.displayOrder : displayOrder,
    published: item.published ? 1 : 0,
  };
}
