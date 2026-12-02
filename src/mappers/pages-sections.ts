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

export function mapPageSectionToDb(item: Partial<PageSectionItem>): any {
  return {
    id: item.id,
    page_slug: item.pageSlug,
    section_key: item.sectionKey,
    title_mr: item.titleMr,
    title_en: item.titleEn,
    subtitle_mr: item.subtitleMr ?? null,
    subtitle_en: item.subtitleEn ?? null,
    content_mr: item.contentMr,
    content_en: item.contentEn,
    image_url: item.imageUrl ?? null,
    image_alt_mr: item.imageAltMr ?? null,
    image_alt_en: item.imageAltEn ?? null,
    display_order: item.displayOrder ?? 0,
    is_published: item.isPublished ? 1 : 0,
  };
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
