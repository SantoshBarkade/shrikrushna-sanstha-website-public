import type { ReportItem } from '../types/index.ts';
import { toBoolean } from './helpers.ts';

export interface DbReportRow {
  id: string;
  title_mr: string;
  title_en: string;
  period_mr?: string;
  period_en?: string;
  report_date: string;
  file_size?: string;
  category_mr?: string;
  category_en?: string;
  summary_mr?: string;
  summary_en?: string;
  pdf_url?: string;
  cover_image_url?: string | null;
  display_order?: number;
  published?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export function mapReportFromDb(row: DbReportRow): ReportItem {
  return {
    id: String(row.id || ''),
    title: row.title_mr || '',
    titleEn: row.title_en || '',
    period: row.period_mr || '',
    periodEn: row.period_en || '',
    date: row.report_date || '',
    fileSize: row.file_size || '1.8 MB PDF',
    category: row.category_mr || 'अहवाल',
    categoryEn: row.category_en || 'Report',
    summary: row.summary_mr || '',
    summaryEn: row.summary_en || '',
    pdfPlaceholderUrl: row.pdf_url || '#',
    coverImageUrl: row.cover_image_url || undefined,
    published: toBoolean(row.published, true),
  };
}

export function mapReportToDb(item: ReportItem, displayOrder = 0): DbReportRow {
  return {
    id: item.id,
    title_mr: item.title || '',
    title_en: item.titleEn || '',
    period_mr: item.period || '',
    period_en: item.periodEn || '',
    report_date: item.date || '',
    file_size: item.fileSize || '1.8 MB PDF',
    category_mr: item.category || 'वार्षिक अहवाल',
    category_en: item.categoryEn || 'Annual Report',
    summary_mr: item.summary || '',
    summary_en: item.summaryEn || '',
    pdf_url: item.pdfPlaceholderUrl || '#',
    cover_image_url: item.coverImageUrl || null,
    display_order: displayOrder,
    published: item.published ? 1 : 0,
  };
}
