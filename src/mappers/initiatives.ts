import type { InitiativeItem, CategoryKey } from '../types/index.ts';
import { toBoolean, parseTags, formatTags } from './helpers.ts';

export interface DbInitiativePhotoRow {
  id?: number | string;
  initiative_id?: string;
  image_url: string;
  caption_mr?: string | null;
  caption_en?: string | null;
  display_order?: number;
}

export interface DbInitiativeRow {
  id: string;
  title_mr: string;
  title_en: string;
  category?: string;
  activity_date?: string;
  location_mr?: string | null;
  location_en?: string | null;
  summary_mr?: string;
  summary_en?: string;
  description_mr?: string;
  description_en?: string;
  image_url?: string;
  is_govt_scheme?: number | boolean;
  published?: number | boolean;
  featured?: number | boolean;
  related_report_id?: string | null;
  tags?: string;
  display_order?: number;
  photos?: DbInitiativePhotoRow[] | string[];
  created_at?: string;
  updated_at?: string;
}

export function mapInitiativeFromDb(
  row: DbInitiativeRow,
  additionalPhotos?: DbInitiativePhotoRow[] | string[]
): InitiativeItem {
  let images: string[] = [];
  if (Array.isArray(additionalPhotos)) {
    images = additionalPhotos
      .map((p) => (typeof p === 'string' ? p : p?.image_url || ''))
      .filter(Boolean);
  } else if (Array.isArray(row.photos)) {
    images = row.photos
      .map((p) => (typeof p === 'string' ? p : (p as DbInitiativePhotoRow)?.image_url || ''))
      .filter(Boolean);
  }

  return {
    id: String(row.id || ''),
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    category: (row.category || 'सर्व') as CategoryKey,
    date: row.activity_date || '',
    location: row.location_mr || undefined,
    locationEn: row.location_en || undefined,
    summary: row.summary_mr || '',
    summaryEn: row.summary_en || '',
    description: row.description_mr || '',
    descriptionEn: row.description_en || '',
    imageUrl: row.image_url || '',
    images: images.length > 0 ? images : undefined,
    isGovernmentSchemeAwareness: toBoolean(row.is_govt_scheme, false),
    published: toBoolean(row.published, true),
    featured: toBoolean(row.featured, false),
    relatedReportId: row.related_report_id || undefined,
    tags: parseTags(row.tags),
    displayOrder: row.display_order !== undefined && row.display_order !== null ? Number(row.display_order) : undefined,
  };
}

export function mapInitiativeToDb(
  item: InitiativeItem,
  displayOrder = 0
): { initiative: DbInitiativeRow; photos: string[] } {
  return {
    initiative: {
      id: item.id,
      title_mr: item.title || '',
      title_en: item.titleEn || '',
      category: item.category || 'शिक्षण',
      activity_date: item.date || '',
      location_mr: item.location || null,
      location_en: item.locationEn || null,
      summary_mr: item.summary || '',
      summary_en: item.summaryEn || '',
      description_mr: item.description || '',
      description_en: item.descriptionEn || '',
      image_url: item.imageUrl || '',
      is_govt_scheme: item.isGovernmentSchemeAwareness ? 1 : 0,
      published: item.published ? 1 : 0,
      featured: item.featured ? 1 : 0,
      related_report_id: item.relatedReportId || null,
      tags: formatTags(item.tags),
      display_order: item.displayOrder !== undefined ? item.displayOrder : displayOrder,
    },
    photos: Array.isArray(item.images) ? item.images : [],
  };
}
