import { authFetch } from './client.ts';
import type { ContactInfo } from '../types/index.ts';
import { mapContactInfoFromDb } from '../mappers/settings-contact.ts';

/**
 * Protected administrative contact info mutation: Update institutional contact details in MySQL.
 * PUT /api/content.php?resource=contact
 */
export async function updateContactInfo(
  info: Partial<ContactInfo>
): Promise<ContactInfo> {
  const payload: Record<string, any> = {};
  if (info.phone !== undefined) payload.phone = info.phone;
  if (info.email !== undefined) payload.email = info.email;
  if (info.address !== undefined) payload.address_mr = info.address;
  if (info.addressEn !== undefined) payload.address_en = info.addressEn;
  if (info.taluka !== undefined) payload.taluka_mr = info.taluka;
  if (info.talukaEn !== undefined) payload.taluka_en = info.talukaEn;
  if (info.district !== undefined) payload.district_mr = info.district;
  if (info.districtEn !== undefined) payload.district_en = info.districtEn;
  if (info.visitingHours !== undefined) payload.visiting_hours_mr = info.visitingHours;
  if (info.visitingHoursEn !== undefined) payload.visiting_hours_en = info.visitingHoursEn;
  if (info.regNoMr !== undefined) payload.reg_no_mr = info.regNoMr;
  if (info.regNoEn !== undefined) payload.reg_no_en = info.regNoEn;
  if (info.secretaryNameMr !== undefined) payload.secretary_name_mr = info.secretaryNameMr;
  if (info.secretaryNameEn !== undefined) payload.secretary_name_en = info.secretaryNameEn;
  if (info.mapEmbedUrl !== undefined) payload.map_embed_url = info.mapEmbedUrl;
  if (info.legal80gNo !== undefined) payload.legal_80g_no = info.legal80gNo;
  if (info.legal12aNo !== undefined) payload.legal_12a_no = info.legal12aNo;
  if (info.darpanId !== undefined) payload.darpan_id = info.darpanId;

  const response = await authFetch(`/content.php?resource=contact`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to update contact info (HTTP ${response.status})`);
  }

  return mapContactInfoFromDb(data.data);
}

/**
 * Protected administrative setting mutation: Update website setting in MySQL.
 * PUT /api/content.php?resource=settings&key=:key
 */
export async function updateSiteSetting(
  key: string,
  data: { valueMr?: string; valueEn?: string; description?: string }
): Promise<any> {
  const payload: Record<string, any> = { key_name: key };
  if (data.valueMr !== undefined) payload.value_mr = data.valueMr;
  if (data.valueEn !== undefined) payload.value_en = data.valueEn;
  if (data.description !== undefined) payload.description = data.description;

  const response = await authFetch(
    `/content.php?resource=settings&key=${encodeURIComponent(key)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to update setting (HTTP ${response.status})`);
  }

  return resData.data;
}

/**
 * Protected administrative page mutation: Update site page metadata in MySQL.
 * PUT /api/content.php?resource=pages&slug=:slug
 */
export async function updateSitePage(
  slug: string,
  data: {
    titleMr?: string;
    titleEn?: string;
    metaDescriptionMr?: string;
    metaDescriptionEn?: string;
    isPublished?: boolean;
  }
): Promise<any> {
  const payload: Record<string, any> = { slug };
  if (data.titleMr !== undefined) payload.title_mr = data.titleMr;
  if (data.titleEn !== undefined) payload.title_en = data.titleEn;
  if (data.metaDescriptionMr !== undefined) payload.meta_description_mr = data.metaDescriptionMr;
  if (data.metaDescriptionEn !== undefined) payload.meta_description_en = data.metaDescriptionEn;
  if (data.isPublished !== undefined) payload.is_published = data.isPublished ? 1 : 0;

  const response = await authFetch(
    `/content.php?resource=pages&slug=${encodeURIComponent(slug)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  const resData = await response.json().catch(() => null);
  if (!response.ok || !resData?.success) {
    throw new Error(resData?.message || `Failed to update page (HTTP ${response.status})`);
  }

  return resData.data;
}
