import { authFetch } from './client.ts';
import type { GovernmentSchemeItem } from '../types/index.ts';
import { mapSchemeFromDb, mapSchemeToDb } from '../mappers/schemes.ts';

/**
 * Protected administrative government scheme mutation: Create new scheme in MySQL.
 * POST /api/content.php?resource=schemes
 */
export async function createScheme(
  item: Omit<GovernmentSchemeItem, 'id'> & { id?: string }
): Promise<GovernmentSchemeItem> {
  const tempId = item.id || `scheme-${Date.now()}`;
  const fullItem: GovernmentSchemeItem = {
    ...item,
    id: tempId,
  };
  const dbPayload = mapSchemeToDb(fullItem);

  const response = await authFetch(`/content.php?resource=schemes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create scheme (HTTP ${response.status})`);
  }

  return mapSchemeFromDb(data.data);
}

/**
 * Protected administrative government scheme mutation: Update existing scheme in MySQL.
 * PUT /api/content.php?resource=schemes&id=:id
 */
export async function updateScheme(
  id: string,
  item: Partial<GovernmentSchemeItem>
): Promise<GovernmentSchemeItem> {
  const payload: Record<string, any> = { id };
  if (item.title !== undefined) payload.title_mr = item.title;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if (item.department !== undefined) payload.department_mr = item.department;
  if (item.departmentEn !== undefined) payload.department_en = item.departmentEn;
  if (item.beneficiaryCategory !== undefined) payload.beneficiary_category_mr = item.beneficiaryCategory;
  if (item.beneficiaryCategoryEn !== undefined) payload.beneficiary_category_en = item.beneficiaryCategoryEn;
  if (item.summary !== undefined) payload.summary_mr = item.summary;
  if (item.summaryEn !== undefined) payload.summary_en = item.summaryEn;
  if (item.eligibility !== undefined) payload.eligibility_mr = item.eligibility;
  if (item.eligibilityEn !== undefined) payload.eligibility_en = item.eligibilityEn;
  if (item.documentsRequired !== undefined) payload.documents_required_mr = item.documentsRequired;
  if (item.documentsRequiredEn !== undefined) payload.documents_required_en = item.documentsRequiredEn;
  if (item.benefits !== undefined) payload.benefits_mr = item.benefits;
  if (item.benefitsEn !== undefined) payload.benefits_en = item.benefitsEn;
  if (item.officialPortalUrl !== undefined) payload.official_portal_url = item.officialPortalUrl;
  if (item.coverImageUrl !== undefined) payload.cover_image_url = item.coverImageUrl;
  if (item.displayOrder !== undefined) payload.display_order = item.displayOrder;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;
  if (item.featured !== undefined) payload.featured = item.featured ? 1 : 0;

  const response = await authFetch(
    `/content.php?resource=schemes&id=${encodeURIComponent(id)}`,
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
    throw new Error(data?.message || `Failed to update scheme (HTTP ${response.status})`);
  }

  return mapSchemeFromDb(data.data);
}

/**
 * Protected administrative government scheme mutation: Delete scheme from MySQL.
 * DELETE /api/content.php?resource=schemes&id=:id
 */
export async function deleteScheme(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=schemes&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete scheme (HTTP ${response.status})`);
  }

  return true;
}
