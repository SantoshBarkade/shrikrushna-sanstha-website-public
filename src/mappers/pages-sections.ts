import type { PageSectionItem, SitePageItem } from '../types/index.ts';

export function mapPageSectionFromDb(row: any): PageSectionItem {
  return {
    id: Number(row.id || 0),
    pageSlug: String(row.page_slug || row.pageSlug || ''),
    sectionKey: String(row.section_key || row.sectionKey || ''),
    titleMr: String(row.title_mr || row.titleMr || row.title || ''),
    titleEn: String(row.title_en || row.titleEn || ''),
    subtitleMr: row.subtitle_mr || row.subtitleMr || undefined,
    subtitleEn: row.subtitle_en || row.subtitleEn || undefined,
    contentMr: String(row.content_mr || row.contentMr || row.content || ''),
    contentEn: String(row.content_en || row.contentEn || ''),
    imageUrl: row.image_url || row.imageUrl || undefined,
    imageAltMr: row.image_alt_mr || row.imageAltMr || undefined,
    imageAltEn: row.image_alt_en || row.imageAltEn || undefined,
    displayOrder: Number(row.display_order ?? row.displayOrder ?? 0),
    isPublished: Boolean(row.is_published ?? row.isPublished ?? true),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapPageSectionToDb(item: Partial<PageSectionItem>): Record<string, any> {
  const payload: Record<string, any> = {};

  if (item.id !== undefined) payload.id = item.id;
  if (item.pageSlug !== undefined) payload.page_slug = item.pageSlug;
  if (item.sectionKey !== undefined) payload.section_key = item.sectionKey;
  if (item.titleMr !== undefined) payload.title_mr = item.titleMr;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if ('subtitleMr' in item && item.subtitleMr !== undefined) payload.subtitle_mr = item.subtitleMr;
  if ('subtitleEn' in item && item.subtitleEn !== undefined) payload.subtitle_en = item.subtitleEn;
  if (item.contentMr !== undefined) payload.content_mr = item.contentMr;
  if (item.contentEn !== undefined) payload.content_en = item.contentEn;
  if ('imageUrl' in item && item.imageUrl !== undefined) payload.image_url = item.imageUrl;
  if ('imageAltMr' in item && item.imageAltMr !== undefined) payload.image_alt_mr = item.imageAltMr;
  if ('imageAltEn' in item && item.imageAltEn !== undefined) payload.image_alt_en = item.imageAltEn;
  if (item.displayOrder !== undefined) payload.display_order = item.displayOrder;
  if (item.isPublished !== undefined) payload.is_published = item.isPublished ? 1 : 0;

  return payload;
}

export function mapSitePageFromDb(row: any): SitePageItem {
  return {
    slug: String(row.slug || ''),
    titleMr: String(row.title_mr || row.titleMr || row.title || ''),
    titleEn: String(row.title_en || row.titleEn || ''),
    metaDescriptionMr: row.meta_description_mr || row.metaDescriptionMr || undefined,
    metaDescriptionEn: row.meta_description_en || row.metaDescriptionEn || undefined,
    isPublished: Boolean(row.is_published ?? row.isPublished ?? true),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    sections: Array.isArray(row.sections) ? row.sections.map(mapPageSectionFromDb) : undefined,
  };
}
