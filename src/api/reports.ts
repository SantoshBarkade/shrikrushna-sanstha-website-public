import { authFetch } from './client.ts';
import type { ReportItem } from '../types/index.ts';
import { mapReportFromDb, mapReportToDb } from '../mappers/reports.ts';

/**
 * Protected administrative report mutation: Create new report in MySQL.
 * POST /api/content.php?resource=reports
 */
export async function createReport(
  item: Omit<ReportItem, 'id'> & { id?: string }
): Promise<ReportItem> {
  const tempId = item.id || `rep-${Date.now()}`;
  const fullItem: ReportItem = {
    ...item,
    id: tempId,
  };
  const dbPayload = mapReportToDb(fullItem);

  const response = await authFetch(`/content.php?resource=reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create report (HTTP ${response.status})`);
  }

  if (data.data) {
    return mapReportFromDb(data.data);
  }
  return fullItem;
}

/**
 * Protected administrative report mutation: Update existing report in MySQL.
 * PUT /api/content.php?resource=reports&id=:id
 */
export async function updateReport(
  id: string,
  item: Partial<ReportItem>
): Promise<ReportItem | null> {
  const payload: Record<string, any> = { id };
  if (item.title !== undefined) payload.title_mr = item.title;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if (item.period !== undefined) payload.period_mr = item.period;
  if (item.periodEn !== undefined) payload.period_en = item.periodEn;
  if (item.date !== undefined) payload.report_date = item.date;
  if (item.fileSize !== undefined) payload.file_size = item.fileSize;
  if (item.category !== undefined) payload.category_mr = item.category;
  if (item.categoryEn !== undefined) payload.category_en = item.categoryEn;
  if (item.summary !== undefined) payload.summary_mr = item.summary;
  if (item.summaryEn !== undefined) payload.summary_en = item.summaryEn;
  if (item.pdfPlaceholderUrl !== undefined) payload.pdf_url = item.pdfPlaceholderUrl;
  if (item.coverImageUrl !== undefined) payload.cover_image_url = item.coverImageUrl;
  if ((item as any).displayOrder !== undefined) payload.display_order = (item as any).displayOrder;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;

  const response = await authFetch(
    `/content.php?resource=reports&id=${encodeURIComponent(id)}`,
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
    throw new Error(data?.message || `Failed to update report (HTTP ${response.status})`);
  }

  return data.data ? mapReportFromDb(data.data) : null;
}

/**
 * Protected administrative report mutation: Delete report from MySQL.
 * DELETE /api/content.php?resource=reports&id=:id
 */
export async function deleteReport(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=reports&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete report (HTTP ${response.status})`);
  }

  return true;
}
