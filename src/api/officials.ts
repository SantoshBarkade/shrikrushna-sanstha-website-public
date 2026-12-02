import { authFetch } from './client.ts';
import type { OfficialItem } from '../types/index.ts';
import { mapOfficialFromDb, mapOfficialToDb } from '../mappers/officials.ts';

/**
 * Protected administrative official mutation: Create official in MySQL.
 * POST /api/content.php?resource=officials
 */
export async function createOfficial(
  item: Omit<OfficialItem, 'id'> & { id?: string }
): Promise<OfficialItem> {
  const tempId = item.id || `off-${Date.now()}`;
  const fullItem: OfficialItem = {
    ...item,
    id: tempId,
  };
  const dbPayload = mapOfficialToDb(fullItem);

  const response = await authFetch(`/content.php?resource=officials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create official (HTTP ${response.status})`);
  }

  return mapOfficialFromDb(data.data);
}

/**
 * Protected administrative official mutation: Update existing official in MySQL.
 * PUT /api/content.php?resource=officials&id=:id
 */
export async function updateOfficial(
  id: string,
  item: Partial<OfficialItem> & Record<string, any>
): Promise<OfficialItem> {
  const payload: Record<string, any> = { id };
  if (item.name !== undefined) payload.name_mr = item.name;
  if (item.nameEn !== undefined) payload.name_en = item.nameEn;
  if (item.role !== undefined) payload.role_mr = item.role;
  if (item.roleEn !== undefined) payload.role_en = item.roleEn;
  if (item.bio !== undefined) payload.bio_mr = item.bio;
  if (item.bioEn !== undefined) payload.bio_en = item.bioEn;
  if (item.phone !== undefined) payload.phone = item.phone;
  if (item.imageUrl !== undefined) payload.image_url = item.imageUrl;
  if (item.displayOrder !== undefined) payload.display_order = item.displayOrder;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;

  const response = await authFetch(
    `/content.php?resource=officials&id=${encodeURIComponent(id)}`,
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
    throw new Error(data?.message || `Failed to update official (HTTP ${response.status})`);
  }

  return mapOfficialFromDb(data.data);
}

/**
 * Protected administrative official mutation: Delete official from MySQL.
 * DELETE /api/content.php?resource=officials&id=:id
 */
export async function deleteOfficial(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=officials&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete official (HTTP ${response.status})`);
  }

  return true;
}
