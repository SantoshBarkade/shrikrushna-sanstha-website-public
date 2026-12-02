import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { GalleryItem, CategoryKey } from '../../types';
import { ApiClient } from '../../api';
import { executeSavePhoto } from './savePhotoAction';
import { useConfirm } from '../shared/useConfirm';
import { FileQueueItem } from '../shared/MultiFileUploadQueue';
import { formatUploadErrorMessage } from '../shared/uploadErrors';

interface UseGalleryPhotosProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export function useGalleryPhotos({ lang, showToast }: UseGalleryPhotosProps) {
  const { confirmDelete } = useConfirm();
  const {
    state,
    addGalleryItem,
    addGalleryPhotosBatch,
    updateGalleryItem,
    deleteGalleryItem,
  } = useSanstha();

  const isSavingPhotoRef = useRef(false);

  // --- GALLERY PHOTOS FORM STATE ---
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoTitleEn, setPhotoTitleEn] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoCaptionEn, setPhotoCaptionEn] = useState('');
  const [photoCategory, setPhotoCategory] = useState<CategoryKey>('शिक्षण');
  const [photoAlbumId, setPhotoAlbumId] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoDisplayOrder, setPhotoDisplayOrder] = useState<number>(0);
  const [photoFeaturedHome, setPhotoFeaturedHome] = useState(true);
  const [photoPublished, setPhotoPublished] = useState(true);
  const [selectedAlbumFilter, setSelectedAlbumFilter] = useState<string>('all');

  const [stagedUploads, setStagedUploads] = useState<
    Array<{
      url: string;
      filename: string;
      title: string;
      titleEn: string;
      caption: string;
      captionEn: string;
    }>
  >([]);

  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [galleryUploadProgress, setGalleryUploadProgress] = useState(0);
  const [galleryUploadError, setGalleryUploadError] = useState<string | null>(null);
  const [uploadStatusText, setUploadStatusText] = useState<string>('');
  const [galleryQueueItems, setGalleryQueueItems] = useState<FileQueueItem[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [isSavingPhoto, setIsSavingPhoto] = useState(false);
  const [isDeletingPhotoId, setIsDeletingPhotoId] = useState<string | null>(null);
  const [isTogglingPublishPhotoId, setIsTogglingPublishPhotoId] = useState<string | null>(null);

  const cancelGalleryUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsUploadingGallery(false);
    setUploadStatusText('');
    setGalleryQueueItems((prev) =>
      prev.map((it) =>
        it.status === 'uploading' || it.status === 'waiting'
          ? { ...it, status: 'failed', error: lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.' }
          : it
      )
    );
    showToast(lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.');
  };

  const resetPhotoForm = () => {
    setEditingPhotoId(null);
    setPhotoTitle('');
    setPhotoTitleEn('');
    setPhotoCaption('');
    setPhotoCaptionEn('');
    setPhotoCategory('शिक्षण');
    setPhotoAlbumId(state.albums?.[0]?.id || '');
    setPhotoUrl('');
    setPhotoDisplayOrder(0);
    setPhotoFeaturedHome(true);
    setPhotoPublished(true);
    setStagedUploads([]);
    setIsUploadingGallery(false);
    setGalleryUploadProgress(0);
    setGalleryUploadError(null);
    setUploadStatusText('');
  };

  const startEditPhoto = (g: GalleryItem) => {
    setEditingPhotoId(g.id);
    setPhotoTitle(g.title);
    setPhotoTitleEn(g.titleEn || g.title);
    setPhotoCaption(g.caption || g.title);
    setPhotoCaptionEn(g.captionEn || g.caption || g.title);
    setPhotoCategory(g.category);
    setPhotoAlbumId(g.albumId || state.albums?.[0]?.id || '');
    setPhotoUrl(g.imageUrl);
    setPhotoDisplayOrder(g.displayOrder || 0);
    setPhotoFeaturedHome(g.featuredOnHome !== false);
    setPhotoPublished(g.published !== false);
    setStagedUploads([]);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const processGalleryQueue = async (items: FileQueueItem[]) => {
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    setIsUploadingGallery(true);

    for (const item of items) {
      if (item.status !== 'waiting') continue;
      if (signal.aborted) break;

      setGalleryQueueItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'uploading', progress: 5 } : it))
      );

      try {
        const res = await ApiClient.uploadImage(
          item.file,
          (pct) => {
            setGalleryQueueItems((prev) =>
              prev.map((it) => (it.id === item.id ? { ...it, progress: pct } : it))
            );
          },
          'gallery',
          signal
        );

        if (res.url) {
          if (!editingPhotoId) {
            setStagedUploads((prev) => [
              ...prev,
              {
                url: res.url,
                filename: res.filename,
                title: photoTitle.trim() || item.name.replace(/\.[^/.]+$/, '') || 'Photo',
                titleEn: photoTitleEn.trim() || item.name.replace(/\.[^/.]+$/, '') || 'Photo',
                caption: photoCaption.trim() || item.name || 'Photo',
                captionEn: photoCaptionEn.trim() || item.name || 'Photo',
              },
            ]);
          } else {
            setPhotoUrl(res.url);
          }

          setGalleryQueueItems((prev) =>
            prev.map((it) =>
              it.id === item.id ? { ...it, status: 'done', progress: 100, url: res.url } : it
            )
          );
        }
      } catch (err: unknown) {
        if (signal.aborted) break;
        const errMsg = formatUploadErrorMessage(err, lang);
        setGalleryQueueItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, status: 'failed', error: errMsg } : it))
        );
      }
    }

    setIsUploadingGallery(false);
    abortControllerRef.current = null;
  };

  const handleRetryGalleryQueueItem = (id: string) => {
    const updated = galleryQueueItems.map((it) =>
      it.id === id ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setGalleryQueueItems(updated);
    processGalleryQueue(updated);
  };

  const handleRetryAllFailedGalleryQueue = () => {
    const updated = galleryQueueItems.map((it) =>
      it.status === 'failed' ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setGalleryQueueItems(updated);
    processGalleryQueue(updated);
  };

  const handleMultiPhotoFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);

    if (fileArray.length > 20) {
      setGalleryUploadError(
        lang === 'mr'
          ? 'एका वेळी कमाल २० फोटो निवडता येतील.'
          : 'Maximum 20 photos can be selected at a time.'
      );
      return;
    }

    setGalleryUploadError(null);
    const newItems: FileQueueItem[] = fileArray.map((f, i) => ({
      id: `${Date.now()}-${i}-${f.name}`,
      file: f,
      name: f.name,
      size: f.size,
      status: 'waiting',
      progress: 0,
    }));
    setGalleryQueueItems(newItems);
    processGalleryQueue(newItems);
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeSavePhoto({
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
    });
  };

  const handleDeletePhoto = async (id: string) => {
    const item = (state.gallery || []).find((g) => g.id === id);
    const ok = await confirmDelete(item?.title, lang);
    if (!ok) return;
    setIsDeletingPhotoId(id);
    try {
      const res = await deleteGalleryItem(id);
      if (res.success) {
        showToast(lang === 'mr' ? 'छायाचित्र हटवले.' : 'Photo deleted successfully.');
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'छायाचित्र हटवता आले नाही.' : 'Failed to delete photo.')
        );
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsDeletingPhotoId(null);
    }
  };

  const handleTogglePublishPhoto = async (g: GalleryItem) => {
    setIsTogglingPublishPhotoId(g.id);
    try {
      const res = await updateGalleryItem(g.id, { published: !g.published });
      if (res.success) {
        showToast(
          !g.published
            ? lang === 'mr'
              ? 'छायाचित्र प्रकाशित केले.'
              : 'Photo published.'
            : lang === 'mr'
            ? 'छायाचित्र ड्राफ्ट केले.'
            : 'Photo set to draft.'
        );
      }
    } finally {
      setIsTogglingPublishPhotoId(null);
    }
  };

  return {
    isSavingPhotoRef,
    editingPhotoId,
    photoTitle,
    setPhotoTitle,
    photoTitleEn,
    setPhotoTitleEn,
    photoCaption,
    setPhotoCaption,
    photoCaptionEn,
    setPhotoCaptionEn,
    photoCategory,
    setPhotoCategory,
    photoAlbumId,
    setPhotoAlbumId,
    photoUrl,
    setPhotoUrl,
    photoDisplayOrder,
    setPhotoDisplayOrder,
    photoFeaturedHome,
    setPhotoFeaturedHome,
    photoPublished,
    setPhotoPublished,
    selectedAlbumFilter,
    setSelectedAlbumFilter,
    stagedUploads,
    setStagedUploads,
    galleryQueueItems,
    setGalleryQueueItems,
    handleRetryGalleryQueueItem,
    handleRetryAllFailedGalleryQueue,
    isUploadingGallery,
    galleryUploadProgress,
    galleryUploadError,
    uploadStatusText,
    cancelGalleryUpload,
    isSavingPhoto,
    isDeletingPhotoId,
    isTogglingPublishPhotoId,
    resetPhotoForm,
    startEditPhoto,
    handleMultiPhotoFileSelect,
    handleSavePhoto,
    handleDeletePhoto,
    handleTogglePublishPhoto,
  };
}

export type GalleryPhotosHandle = ReturnType<typeof useGalleryPhotos>;
