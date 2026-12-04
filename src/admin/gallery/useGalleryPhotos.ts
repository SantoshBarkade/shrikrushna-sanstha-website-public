import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { GalleryItem, CategoryKey } from '../../types';
import { ApiClient } from '../../api';
import { executeSavePhoto } from './savePhotoAction';
import { useConfirm } from '../shared/useConfirm';
import { FileQueueItem } from '../shared/MultiFileUploadQueue';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { UploadQueueCoordinator, executeUploadQueue } from '../shared/uploadQueue';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validateRequiredText,
} from '../../utils/adminValidation';

interface UseGalleryPhotosProps {
  lang: 'mr' | 'en';
  showToast: (msg: string, variant?: 'success' | 'error') => void;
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
  const queueCoordinatorRef = useRef(new UploadQueueCoordinator());

  const [isSavingPhoto, setIsSavingPhoto] = useState(false);
  const [isDeletingPhotoId, setIsDeletingPhotoId] = useState<string | null>(null);
  const [isTogglingPublishPhotoId, setIsTogglingPublishPhotoId] = useState<string | null>(null);
  const [photoErrors, setPhotoErrors] = useState<
    FieldErrorMap<'title' | 'photoUrl' | 'displayOrder'>
  >({});

  const cancelGalleryUpload = () => {
    queueCoordinatorRef.current.cancelRun();
    setIsUploadingGallery(false);
    setUploadStatusText('');
    setGalleryQueueItems((prev) =>
      prev.map((it) =>
        it.status === 'uploading' || it.status === 'waiting'
          ? { ...it, status: 'failed', error: lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.' }
          : it
      )
    );
    showToast(lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.', 'error');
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
    setGalleryQueueItems([]);
    queueCoordinatorRef.current.cancelRun();
    queueCoordinatorRef.current.clearCompleted();
    setIsUploadingGallery(false);
    setGalleryUploadProgress(0);
    setGalleryUploadError(null);
    setUploadStatusText('');
    setPhotoErrors({});
  };

  const startEditPhoto = (g: GalleryItem) => {
    setEditingPhotoId(g.id);
    setPhotoTitle(g.title);
    setPhotoTitleEn(g.titleEn || '');
    setPhotoCaption(g.caption || g.title);
    setPhotoCaptionEn(g.captionEn || '');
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
    await executeUploadQueue({
      coordinator: queueCoordinatorRef.current,
      items,
      uploadFile: (file, onProgress, signal) =>
        ApiClient.uploadImage(file, onProgress, 'gallery', signal),
      formatError: (err) => formatUploadErrorMessage(err, lang),
      onRunningChange: setIsUploadingGallery,
      onQueueUpdate: setGalleryQueueItems,
      onItemSuccess: (item, res) => {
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
      },
    });
  };

  const handleRetryGalleryQueueItem = (id: string) => {
    if (queueCoordinatorRef.current.isRunning()) return;
    const updated = galleryQueueItems.map((it) =>
      it.id === id ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setGalleryQueueItems(updated);
    void processGalleryQueue(updated);
  };

  const handleRetryAllFailedGalleryQueue = () => {
    if (queueCoordinatorRef.current.isRunning()) return;
    const updated = galleryQueueItems.map((it) =>
      it.status === 'failed' ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setGalleryQueueItems(updated);
    void processGalleryQueue(updated);
  };

  const handleMultiPhotoFileSelect = async (files: FileList | null) => {
    if (queueCoordinatorRef.current.isRunning() || !files || files.length === 0) return;
    const fileArray = Array.from(files);

    if (fileArray.length > 20) {
      const msg =
        lang === 'mr'
          ? 'एका वेळी कमाल २० फोटो निवडता येतील.'
          : 'Maximum 20 photos can be selected at a time.';
      setGalleryUploadError(msg);
      showToast(msg, 'error');
      return;
    }

    setGalleryUploadError(null);
    queueCoordinatorRef.current.clearCompleted();
    const newItems: FileQueueItem[] = fileArray.map((f, i) => ({
      id: `${Date.now()}-${i}-${f.name}`,
      file: f,
      name: f.name,
      size: f.size,
      status: 'waiting',
      progress: 0,
    }));
    setGalleryQueueItems(newItems);
    void processGalleryQueue(newItems);
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const orderErr = validateNonNegativeInt(
      photoDisplayOrder,
      lang,
      'प्रदर्शन क्रम',
      'Display Order'
    );
    const titleErr = editingPhotoId || (stagedUploads.length === 0 && Boolean(photoUrl.trim()))
      ? validateRequiredText(photoTitle, lang, 'छायाचित्र नाव (मराठी)', 'Photo Title (Marathi)', 255)
      : null;
    const urlErr =
      stagedUploads.length === 0
        ? validateImageSourceUrl(photoUrl, lang, {
            required: Boolean(editingPhotoId) || !photoUrl.trim(),
            maxLength: 500,
            labelMr: 'छायाचित्र लिंक',
            labelEn: 'Photo URL',
          })
        : null;

    const nextErrors: FieldErrorMap<'title' | 'photoUrl' | 'displayOrder'> = {
      title: titleErr || undefined,
      photoUrl: urlErr || undefined,
      displayOrder: orderErr || undefined,
    };
    setPhotoErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr, 'error');
      return;
    }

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
            (lang === 'mr' ? 'छायाचित्र हटवता आले नाही.' : 'Failed to delete photo.'),
          'error'
        );
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'), 'error');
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
    setPhotoTitle: (v: string) => {
      setPhotoTitle(v);
      if (photoErrors.title) setPhotoErrors((p) => ({ ...p, title: undefined }));
    },
    photoErrors,
    setPhotoErrors,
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
    setPhotoUrl: (v: string) => {
      setPhotoUrl(v);
      if (photoErrors.photoUrl) setPhotoErrors((p) => ({ ...p, photoUrl: undefined }));
    },
    photoDisplayOrder,
    setPhotoDisplayOrder: (v: number) => {
      setPhotoDisplayOrder(v);
      if (photoErrors.displayOrder) setPhotoErrors((p) => ({ ...p, displayOrder: undefined }));
    },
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
