import { authFetch } from './client.ts';
import type { InitiativeItem } from '../types/index.ts';
import { mapInitiativeFromDb, mapInitiativeToDb } from '../mappers/initiatives.ts';

/**
 * Protected administrative initiative mutation: Create new initiative in MySQL.
 * POST /api/content.php?resource=initiatives
 */
export async function createInitiative(
  item: Omit<InitiativeItem, 'id'> & { id?: string }
): Promise<InitiativeItem> {
  const tempId = item.id || `init-${Date.now()}`;
  const fullItem: InitiativeItem = {
    ...item,
    id: tempId,
  };
  const { initiative, photos } = mapInitiativeToDb(fullItem);
  const dbPayload = {
    ...initiative,
    photos,
  };

  const response = await authFetch(`/content.php?resource=initiatives`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create initiative (HTTP ${response.status})`);
  }

  return mapInitiativeFromDb(data.data, data.data.photos);
}

/**
 * Protected administrative initiative mutation: Update existing initiative in MySQL.
 * PUT /api/content.php?resource=initiatives&id=:id
 */
export async function updateInitiative(
  id: string,
  item: Partial<InitiativeItem>
): Promise<InitiativeItem> {
  const payload: Record<string, any> = { id };
  if (item.title !== undefined) payload.title_mr = item.title;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if (item.category !== undefined) payload.category = item.category;
  if (item.date !== undefined) payload.activity_date = item.date;
  if (item.location !== undefined) payload.location_mr = item.location;
  if (item.locationEn !== undefined) payload.location_en = item.locationEn;
  if (item.summary !== undefined) payload.summary_mr = item.summary;
  if (item.summaryEn !== undefined) payload.summary_en = item.summaryEn;
  if (item.description !== undefined) payload.description_mr = item.description;
  if (item.descriptionEn !== undefined) payload.description_en = item.descriptionEn;
  if (item.imageUrl !== undefined) payload.image_url = item.imageUrl;
  if (item.images !== undefined) payload.photos = item.images;
  if (item.isGovernmentSchemeAwareness !== undefined)
    payload.is_govt_scheme = item.isGovernmentSchemeAwareness ? 1 : 0;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;
  if (item.featured !== undefined) payload.featured = item.featured ? 1 : 0;
  if (item.relatedReportId !== undefined) payload.related_report_id = item.relatedReportId;
  if (item.tags !== undefined) payload.tags = item.tags;
  if (item.displayOrder !== undefined) payload.display_order = item.displayOrder;

  const response = await authFetch(
    `/content.php?resource=initiatives&id=${encodeURIComponent(id)}`,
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
    throw new Error(data?.message || `Failed to update initiative (HTTP ${response.status})`);
  }

  return mapInitiativeFromDb(data.data, data.data.photos);
}

/**
 * Protected administrative initiative mutation: Delete initiative from MySQL.
 * DELETE /api/content.php?resource=initiatives&id=:id
 */
export async function deleteInitiative(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=initiatives&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete initiative (HTTP ${response.status})`);
  }

  return true;
}
