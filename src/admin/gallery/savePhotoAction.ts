import React from 'react';
import { GalleryItem, CategoryKey } from '../../types';

interface StagedPhoto {
  url: string;
  filename: string;
  title: string;
  titleEn: string;
  caption: string;
  captionEn: string;
}

interface SavePhotoArgs {
  lang: 'mr' | 'en';
  isSavingPhotoRef: React.MutableRefObject<boolean>;
  editingPhotoId: string | null;
  photoTitle: string;
  photoTitleEn: string;
  photoCaption: string;
  photoCaptionEn: string;
  photoCategory: CategoryKey;
  photoAlbumId: string;
  photoUrl: string;
  photoDisplayOrder: number;
  photoFeaturedHome: boolean;
  photoPublished: boolean;
  stagedUploads: StagedPhoto[];
  addGalleryItem: (item: Omit<GalleryItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  addGalleryPhotosBatch: (items: Array<Omit<GalleryItem, 'id'>>) => Promise<{ success: boolean; error?: string }>;
  updateGalleryItem: (id: string, item: Partial<GalleryItem>) => Promise<{ success: boolean; error?: string }>;
  resetPhotoForm: () => void;
  showToast: (msg: string) => void;
  setIsSavingPhoto: (saving: boolean) => void;
}

export async function executeSavePhoto(args: SavePhotoArgs): Promise<void> {
  const {
    lang,
    isSavingPhotoRef,
    editingPhotoId,
    photoTitle,
    photoTitleEn,
    photoCaption,
    photoCaptionEn,
    photoCategory,
    photoAlbumId,
    photoUrl,
    photoDisplayOrder,
    photoFeaturedHome,
    photoPublished,
    stagedUploads,
    addGalleryItem,
    addGalleryPhotosBatch,
    updateGalleryItem,
    resetPhotoForm,
    showToast,
    setIsSavingPhoto,
  } = args;

  if (isSavingPhotoRef.current) return;

  if (editingPhotoId) {
    if (!photoTitle.trim()) {
      showToast(
        lang === 'mr' ? 'कृपया छायाचित्र शीर्षक प्रविष्ट करा.' : 'Please enter photo title.'
      );
      return;
    }
    if (!photoUrl.trim()) {
      showToast(
        lang === 'mr' ? 'कृपया फोटो निवडा किंवा लिंक टाका.' : 'Please select a photo or enter URL.'
      );
      return;
    }

    isSavingPhotoRef.current = true;
    setIsSavingPhoto(true);
    try {
      const res = await updateGalleryItem(editingPhotoId, {
        title: photoTitle.trim(),
        titleEn: photoTitleEn.trim(),
        caption: photoCaption.trim() || photoTitle.trim(),
        captionEn: photoCaptionEn.trim(),
        altText: photoTitle.trim(),
        altTextEn: photoTitleEn.trim() || undefined,
        category: photoCategory,
        albumId: photoAlbumId || undefined,
        imageUrl: photoUrl.trim(),
        displayOrder: Number(photoDisplayOrder) || 0,
        published: photoPublished,
        featuredOnHome: photoFeaturedHome,
      });

      if (res.success) {
        showToast(
          lang === 'mr' ? 'छायाचित्र माहिती अद्ययावत केली!' : 'Photo updated successfully!'
        );
        resetPhotoForm();
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update photo.')
        );
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      isSavingPhotoRef.current = false;
      setIsSavingPhoto(false);
    }
    return;
  }

  const photosToSave: Array<Omit<GalleryItem, 'id'>> = [];

  if (stagedUploads.length > 0) {
    stagedUploads.forEach((item, idx) => {
      photosToSave.push({
        title: item.title.trim() || photoTitle.trim() || `Photo ${idx + 1}`,
        titleEn: item.titleEn.trim() || photoTitleEn.trim(),
        caption:
          item.caption.trim() ||
          photoCaption.trim() ||
          item.title.trim() ||
          photoTitle.trim() ||
          'Photo',
        captionEn: item.captionEn.trim() || photoCaptionEn.trim(),
        altText: item.title.trim() || photoTitle.trim() || 'Photo',
        altTextEn: item.titleEn.trim() || photoTitleEn.trim() || undefined,
        category: photoCategory,
        albumId: photoAlbumId || undefined,
        imageUrl: item.url,
        year: new Date().getFullYear(),
        displayOrder: (Number(photoDisplayOrder) || 0) + idx,
        featuredOnHome: photoFeaturedHome,
        published: photoPublished,
      });
    });
  } else if (photoUrl.trim()) {
    if (!photoTitle.trim()) {
      showToast(
        lang === 'mr' ? 'कृपया छायाचित्र शीर्षक प्रविष्ट करा.' : 'Please enter photo title.'
      );
      return;
    }
    photosToSave.push({
      title: photoTitle.trim(),
      titleEn: photoTitleEn.trim(),
      caption: photoCaption.trim() || photoTitle.trim(),
      captionEn: photoCaptionEn.trim(),
      altText: photoTitle.trim(),
      altTextEn: photoTitleEn.trim() || undefined,
      category: photoCategory,
      albumId: photoAlbumId || undefined,
      imageUrl: photoUrl.trim(),
      year: new Date().getFullYear(),
      displayOrder: Number(photoDisplayOrder) || 0,
      featuredOnHome: photoFeaturedHome,
      published: photoPublished,
    });
  } else {
    showToast(
      lang === 'mr'
        ? 'कृपया किमान एक फोटो निवडा किंवा अपलोड करा.'
        : 'Please select or upload at least one photo.'
    );
    return;
  }

  if (photosToSave.length > 20) {
    showToast(
      lang === 'mr'
        ? 'एका बॅचमध्ये कमाल २० फोटो सेव्ह करता येतील.'
        : 'Maximum 20 photos can be saved in a single batch.'
    );
    return;
  }

  isSavingPhotoRef.current = true;
  setIsSavingPhoto(true);
  try {
    let res;
    if (photosToSave.length === 1) {
      res = await addGalleryItem(photosToSave[0]);
    } else {
      res = await addGalleryPhotosBatch(photosToSave);
    }

    if (res.success) {
      showToast(
        lang === 'mr'
          ? `${photosToSave.length} छायाचित्रे यशस्वीरित्या गॅलरीत जतन केली!`
          : `${photosToSave.length} photo(s) saved to gallery successfully!`
      );
      resetPhotoForm();
    } else {
      showToast(
        res.error ||
          (lang === 'mr' ? 'छायाचित्रे जतन करताना त्रुटी आली.' : 'Failed to save photos.')
      );
    }
  } catch (err: any) {
    showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
  } finally {
    isSavingPhotoRef.current = false;
    setIsSavingPhoto(false);
  }
}
