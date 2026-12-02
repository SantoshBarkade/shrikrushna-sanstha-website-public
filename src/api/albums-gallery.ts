import { authFetch } from './client.ts';
import type { GalleryAlbumItem, GalleryItem } from '../types/index.ts';
import {
  mapGalleryAlbumFromDb,
  mapGalleryAlbumToDb,
  mapGalleryPhotoFromDb,
  mapGalleryPhotoToDb,
} from '../mappers/albums-gallery.ts';

/**
 * Protected administrative album mutation: Create new album in MySQL.
 * POST /api/content.php?resource=albums
 */
export async function createAlbum(
  item: Omit<GalleryAlbumItem, 'id'> & { id?: string }
): Promise<GalleryAlbumItem> {
  const tempId = item.id || `alb-${Date.now()}`;
  const fullItem: GalleryAlbumItem = {
    ...item,
    id: tempId,
  };
  const dbPayload = mapGalleryAlbumToDb(fullItem);

  const response = await authFetch(`/content.php?resource=albums`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create album (HTTP ${response.status})`);
  }

  return mapGalleryAlbumFromDb(data.data);
}

/**
 * Protected administrative album mutation: Update existing album in MySQL.
 * PUT /api/content.php?resource=albums&id=:id
 */
export async function updateAlbum(
  id: string,
  item: Partial<GalleryAlbumItem> & Record<string, any>
): Promise<GalleryAlbumItem> {
  const payload: Record<string, any> = { id };
  if (item.title !== undefined) payload.title_mr = item.title;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if (item.description !== undefined) payload.description_mr = item.description;
  if (item.descriptionEn !== undefined) payload.description_en = item.descriptionEn;
  if (item.category !== undefined) payload.category = item.category;
  if (item.coverImageUrl !== undefined) payload.cover_image_url = item.coverImageUrl;
  if (item.eventDate !== undefined) payload.event_date = item.eventDate;
  if (item.displayMode !== undefined) payload.display_mode = item.displayMode;
  if (item.displayOrder !== undefined) payload.display_order = item.displayOrder;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;

  const response = await authFetch(
    `/content.php?resource=albums&id=${encodeURIComponent(id)}`,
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
    throw new Error(data?.message || `Failed to update album (HTTP ${response.status})`);
  }

  return mapGalleryAlbumFromDb(data.data);
}

/**
 * Protected administrative album atomic reorder: Swaps displayOrder between two albums in a single transaction.
 * PUT /api/content.php?resource=albums_reorder
 */
export async function reorderAlbums(
  albumId: string,
  targetAlbumId: string
): Promise<{ success: boolean; message?: string }> {
  const response = await authFetch(`/content.php?resource=albums_reorder`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ albumId, targetAlbumId }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to reorder albums (HTTP ${response.status})`);
  }

  return { success: true, message: data?.message };
}

/**
 * Protected administrative album mutation: Delete album from MySQL.
 * DELETE /api/content.php?resource=albums&id=:id
 */
export async function deleteAlbum(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=albums&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete album (HTTP ${response.status})`);
  }

  return true;
}

/**
 * Protected administrative gallery photo mutation: Create new photo in MySQL.
 * POST /api/content.php?resource=gallery
 */
export async function createGalleryPhoto(
  item: Omit<GalleryItem, 'id'> & { id?: string }
): Promise<GalleryItem> {
  const tempId = item.id || `gal-${Date.now()}`;
  const fullItem: GalleryItem = {
    ...item,
    id: tempId,
  };
  const dbPayload = mapGalleryPhotoToDb(fullItem);

  const response = await authFetch(`/content.php?resource=gallery`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dbPayload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to create gallery photo (HTTP ${response.status})`);
  }

  return mapGalleryPhotoFromDb(data.data);
}

/**
 * Protected administrative gallery photos mutation: Batch create photos in MySQL.
 * POST /api/content.php?resource=gallery with { photos: [...] }
 */
export async function createGalleryPhotosBatch(
  photos: Array<Omit<GalleryItem, 'id'> & { id?: string }>
): Promise<GalleryItem[]> {
  const dbPhotos = photos.map((p, idx) => {
    const fullItem: GalleryItem = {
      ...p,
      id: p.id || `gal-${Date.now()}-${idx}`,
    };
    return mapGalleryPhotoToDb(fullItem);
  });

  const response = await authFetch(`/content.php?resource=gallery`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ photos: dbPhotos }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to batch create gallery photos (HTTP ${response.status})`);
  }

  const createdList = Array.isArray(data.data) ? data.data : [data.data];
  return createdList.map(mapGalleryPhotoFromDb);
}

/**
 * Protected administrative gallery photo mutation: Update existing photo in MySQL.
 * PUT /api/content.php?resource=gallery&id=:id
 */
export async function updateGalleryPhoto(
  id: string,
  item: Partial<GalleryItem> & Record<string, any>
): Promise<GalleryItem> {
  const payload: Record<string, any> = { id };
  if (item.title !== undefined) payload.title_mr = item.title;
  if (item.titleEn !== undefined) payload.title_en = item.titleEn;
  if (item.description !== undefined) {
    payload.description_mr = item.description;
    payload.caption_mr = item.description;
  }
  if (item.descriptionEn !== undefined) {
    payload.description_en = item.descriptionEn;
    payload.caption_en = item.descriptionEn;
  }
  if (item.category !== undefined) payload.category = item.category;
  if (item.albumId !== undefined) payload.album_id = item.albumId;
  if (item.imageUrl !== undefined) payload.image_url = item.imageUrl;
  if (item.caption !== undefined) payload.caption_mr = item.caption;
  if (item.captionEn !== undefined) payload.caption_en = item.captionEn;
  if (item.altText !== undefined) payload.alt_text_mr = item.altText;
  if (item.altTextEn !== undefined) payload.alt_text_en = item.altTextEn;
  if (item.year !== undefined) payload.year = item.year;
  if (item.featuredOnHome !== undefined) payload.featured_on_home = item.featuredOnHome ? 1 : 0;
  if (item.date !== undefined) payload.event_date = item.date;
  if (item.displayOrder !== undefined) payload.display_order = item.displayOrder;
  if (item.published !== undefined) payload.published = item.published ? 1 : 0;

  const response = await authFetch(
    `/content.php?resource=gallery&id=${encodeURIComponent(id)}`,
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
    throw new Error(data?.message || `Failed to update gallery photo (HTTP ${response.status})`);
  }

  return mapGalleryPhotoFromDb(data.data);
}

/**
 * Protected administrative gallery photo mutation: Delete photo from MySQL.
 * DELETE /api/content.php?resource=gallery&id=:id
 */
export async function deleteGalleryPhoto(id: string): Promise<boolean> {
  const response = await authFetch(
    `/content.php?resource=gallery&id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete gallery photo (HTTP ${response.status})`);
  }

  return true;
}
