import type { OfficialItem } from '../types/index.ts';
import { toBoolean } from './helpers.ts';

export interface DbOfficialRow {
  id: string;
  name_mr: string;
  name_en: string;
  role_mr: string;
  role_en: string;
  bio_mr?: string | null;
  bio_en?: string | null;
  phone?: string | null;
  image_url?: string | null;
  display_order?: number;
  published?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export function mapOfficialFromDb(row: DbOfficialRow): OfficialItem {
  return {
    id: String(row.id || ''),
    name: row.name_mr || '',
    nameEn: row.name_en || '',
    role: row.role_mr || '',
    roleEn: row.role_en || '',
    imageUrl: row.image_url || '',
    bio: row.bio_mr || undefined,
    bioEn: row.bio_en || undefined,
    phone: row.phone || undefined,
    displayOrder: row.display_order !== undefined && row.display_order !== null ? Number(row.display_order) : undefined,
    published: toBoolean(row.published, true),
  };
}

export function mapOfficialToDb(item: OfficialItem, displayOrder = 0): DbOfficialRow {
  return {
    id: item.id,
    name_mr: item.name || '',
    name_en: item.nameEn || '',
    role_mr: item.role || '',
    role_en: item.roleEn || '',
    bio_mr: item.bio || null,
    bio_en: item.bioEn || null,
    phone: item.phone || null,
    image_url: item.imageUrl || '',
    display_order: item.displayOrder !== undefined ? item.displayOrder : displayOrder,
    published: item.published ? 1 : 0,
  };
}
