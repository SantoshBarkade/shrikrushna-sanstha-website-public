import type { GovernmentSchemeItem } from '../types/index.ts';
import { toBoolean } from './helpers.ts';

export interface DbGovernmentSchemeRow {
  id: string;
  title_mr: string;
  title_en: string;
  department_mr?: string | null;
  department_en?: string | null;
  beneficiary_category_mr?: string | null;
  beneficiary_category_en?: string | null;
  summary_mr?: string;
  summary_en?: string;
  eligibility_mr?: string | null;
  eligibility_en?: string | null;
  documents_required_mr?: string | null;
  documents_required_en?: string | null;
  benefits_mr?: string | null;
  benefits_en?: string | null;
  official_portal_url?: string | null;
  cover_image_url?: string | null;
  display_order?: number;
  published?: number | boolean;
  featured?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export function mapSchemeFromDb(row: DbGovernmentSchemeRow): GovernmentSchemeItem {
  return {
    id: String(row.id || ''),
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    department: row.department_mr || undefined,
    departmentEn: row.department_en || undefined,
    beneficiaryCategory: row.beneficiary_category_mr || undefined,
    beneficiaryCategoryEn: row.beneficiary_category_en || undefined,
    summary: row.summary_mr || '',
    summaryEn: row.summary_en || '',
    eligibility: row.eligibility_mr || undefined,
    eligibilityEn: row.eligibility_en || undefined,
    documentsRequired: row.documents_required_mr || undefined,
    documentsRequiredEn: row.documents_required_en || undefined,
    benefits: row.benefits_mr || undefined,
    benefitsEn: row.benefits_en || undefined,
    officialPortalUrl: row.official_portal_url || undefined,
    coverImageUrl: row.cover_image_url || undefined,
    displayOrder: row.display_order ? Number(row.display_order) : 0,
    published: toBoolean(row.published, true),
    featured: toBoolean(row.featured, false),
  };
}

export function mapSchemeToDb(item: GovernmentSchemeItem): DbGovernmentSchemeRow {
  return {
    id: item.id,
    title_mr: item.title || '',
    title_en: item.titleEn || '',
    department_mr: item.department || null,
    department_en: item.departmentEn || null,
    beneficiary_category_mr: item.beneficiaryCategory || null,
    beneficiary_category_en: item.beneficiaryCategoryEn || null,
    summary_mr: item.summary || '',
    summary_en: item.summaryEn || '',
    eligibility_mr: item.eligibility || null,
    eligibility_en: item.eligibilityEn || null,
    documents_required_mr: item.documentsRequired || null,
    documents_required_en: item.documentsRequiredEn || null,
    benefits_mr: item.benefits || null,
    benefits_en: item.benefitsEn || null,
    official_portal_url: item.officialPortalUrl || null,
    cover_image_url: item.coverImageUrl || null,
    display_order: item.displayOrder || 0,
    published: item.published ? 1 : 0,
    featured: item.featured ? 1 : 0,
  };
}
