import React, { useState, useRef, useEffect } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { GalleryAlbumItem, CategoryKey } from '../../types';
import { ApiClient } from '../../api';
import { useConfirm } from '../shared/useConfirm';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateDateYmd,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validateRequiredText,
} from '../../utils/adminValidation';

interface InitialAlbumState {
  albumTitle: string;
  albumTitleEn: string;
  albumDesc: string;
  albumDescEn: string;
  albumCategory: CategoryKey;
  albumCoverUrl: string;
  albumEventDate: string;
  albumDisplayMode: 'grid' | 'carousel';
  albumDisplayOrder: number;
  albumPublished: boolean;
}

interface UseGalleryAlbumsProps {
  lang: 'mr' | 'en';
  showToast: (msg: string, variant?: 'success' | 'error') => void;
  onAlbumDeleted?: (id: string) => void;
}

export function useGalleryAlbums({ lang, showToast, onAlbumDeleted }: UseGalleryAlbumsProps) {
  const { confirmDelete, confirmDiscard } = useConfirm();
  const { state, addAlbum, updateAlbum, deleteAlbum, reorderAlbums } = useSanstha();

  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const initialAlbumRef = useRef<InitialAlbumState | null>(null);

  const [albumTitle, setAlbumTitle] = useState('');
  const [albumTitleEn, setAlbumTitleEn] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumDescEn, setAlbumDescEn] = useState('');
  const [albumCategory, setAlbumCategory] = useState<CategoryKey>('शिक्षण');
  const [albumCoverUrl, setAlbumCoverUrl] = useState('');
  const [albumEventDate, setAlbumEventDate] = useState('2025-01-15');
  const [albumDisplayMode, setAlbumDisplayMode] = useState<'grid' | 'carousel'>('grid');
  const [albumDisplayOrder, setAlbumDisplayOrder] = useState<number>(0);
  const [albumPublished, setAlbumPublished] = useState<boolean>(true);
  const [isSavingAlbum, setIsSavingAlbum] = useState(false);
  const [isDeletingAlbumId, setIsDeletingAlbumId] = useState<string | null>(null);
  const [isUploadingAlbumCover, setIsUploadingAlbumCover] = useState(false);
  const [albumCoverUploadProgress, setAlbumCoverUploadProgress] = useState(0);
  const [isReorderingAlbumId, setIsReorderingAlbumId] = useState<string | null>(null);
  const [albumErrors, setAlbumErrors] = useState<
    FieldErrorMap<'title' | 'eventDate' | 'coverUrl' | 'displayOrder'>
  >({});

  const resetAlbumForm = () => {
    setEditingAlbumId(null);
    initialAlbumRef.current = null;
    setAlbumTitle('');
    setAlbumTitleEn('');
    setAlbumDesc('');
    setAlbumDescEn('');
    setAlbumCategory('शिक्षण');
    setAlbumCoverUrl('');
    setAlbumEventDate(new Date().toISOString().split('T')[0]);
    setAlbumDisplayMode('grid');
    setAlbumDisplayOrder((state.albums?.length || 0) + 1);
    setAlbumPublished(true);
    setAlbumErrors({});
    setIsSavingAlbum(false);
    setIsUploadingAlbumCover(false);
    setAlbumCoverUploadProgress(0);
  };

  const startEditAlbum = (alb: GalleryAlbumItem) => {
    initialAlbumRef.current = {
      albumTitle: alb.title,
      albumTitleEn: alb.titleEn || '',
      albumDesc: alb.description || '',
      albumDescEn: alb.descriptionEn || '',
      albumCategory: (alb.category as CategoryKey) || 'शिक्षण',
      albumCoverUrl: alb.coverImageUrl || '',
      albumEventDate: alb.eventDate || new Date().toISOString().split('T')[0],
      albumDisplayMode: alb.displayMode || 'grid',
      albumDisplayOrder: alb.displayOrder || 0,
      albumPublished: alb.published !== false,
    };
    setEditingAlbumId(alb.id);
    setAlbumTitle(alb.title);
    setAlbumTitleEn(alb.titleEn || '');
    setAlbumDesc(alb.description || '');
    setAlbumDescEn(alb.descriptionEn || '');
    setAlbumCategory((alb.category as CategoryKey) || 'शिक्षण');
    setAlbumCoverUrl(alb.coverImageUrl || '');
    setAlbumEventDate(alb.eventDate || new Date().toISOString().split('T')[0]);
    setAlbumDisplayMode(alb.displayMode || 'grid');
    setAlbumDisplayOrder(alb.displayOrder || 0);
    setAlbumPublished(alb.published !== false);
    setShowAlbumModal(true);
  };

  const isAlbumDirty = (): boolean => {
    if (!showAlbumModal) return false;
    if (editingAlbumId && initialAlbumRef.current) {
      const b = initialAlbumRef.current;
      return (
        albumTitle !== b.albumTitle ||
        albumTitleEn !== b.albumTitleEn ||
        albumDesc !== b.albumDesc ||
        albumDescEn !== b.albumDescEn ||
        albumCategory !== b.albumCategory ||
        albumCoverUrl !== b.albumCoverUrl ||
        albumEventDate !== b.albumEventDate ||
        albumDisplayMode !== b.albumDisplayMode ||
        albumDisplayOrder !== b.albumDisplayOrder ||
        albumPublished !== b.albumPublished
      );
    }
    return (
      albumTitle.trim() !== '' ||
      albumTitleEn.trim() !== '' ||
      albumDesc.trim() !== '' ||
      albumCoverUrl.trim() !== ''
    );
  };

  const handleCloseAlbumModal = async () => {
    if (isAlbumDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    setShowAlbumModal(false);
    resetAlbumForm();
  };

  useEffect(() => {
    if (!showAlbumModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseAlbumModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    showAlbumModal,
    albumTitle,
    albumTitleEn,
    albumDesc,
    albumDescEn,
    albumCategory,
    albumCoverUrl,
    albumEventDate,
    albumDisplayMode,
    albumDisplayOrder,
    albumPublished,
    editingAlbumId,
  ]);

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrorMap<'title' | 'eventDate' | 'coverUrl' | 'displayOrder'> = {
      title: validateRequiredText(albumTitle, lang, 'अल्बम नाव (मराठी)', 'Album Title (Marathi)', 255) || undefined,
      eventDate: validateDateYmd(albumEventDate, lang, { required: false, labelMr: 'कार्यक्रम तारीख', labelEn: 'Event Date' }) || undefined,
      coverUrl:
        validateImageSourceUrl(albumCoverUrl, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'कव्हर फोटो लिंक',
          labelEn: 'Cover Photo URL',
        }) || undefined,
      displayOrder:
        validateNonNegativeInt(albumDisplayOrder, lang, 'प्रदर्शन क्रम', 'Display Order') || undefined,
    };

    setAlbumErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr, 'error');
      return;
    }

    setIsSavingAlbum(true);
    try {
      const payload: Partial<GalleryAlbumItem> = {
        title: albumTitle.trim(),
        titleEn: albumTitleEn.trim(),
        description: albumDesc.trim(),
        descriptionEn: albumDescEn.trim(),
        category: albumCategory,
        coverImageUrl: albumCoverUrl.trim(),
        eventDate: albumEventDate || new Date().toISOString().split('T')[0],
        displayMode: albumDisplayMode,
        displayOrder: Number(albumDisplayOrder) || 0,
        published: albumPublished,
      };

      if (editingAlbumId) {
        const res = await updateAlbum(editingAlbumId, payload);
        if (res.success) {
          showToast(
            lang === 'mr'
              ? 'अल्बम यशस्वीरित्या अद्ययावत केला!'
              : 'Album updated successfully!'
          );
          resetAlbumForm();
          setShowAlbumModal(false);
        } else {
          showToast(
            res.error ||
              (lang === 'mr' ? 'अल्बम अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update album.')
          );
        }
      } else {
        const res = await addAlbum(payload as Omit<GalleryAlbumItem, 'id'>);
        if (res.success) {
          showToast(
            lang === 'mr' ? 'नवीन अल्बम तयार केला!' : 'New album created successfully!'
          );
          resetAlbumForm();
          setShowAlbumModal(false);
        } else {
          showToast(
            res.error ||
              (lang === 'mr' ? 'अल्बम तयार करण्यात त्रुटी आली.' : 'Failed to create album.')
          );
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsSavingAlbum(false);
    }
  };

  const handleDeleteAlbum = async (id: string) => {
    const albumToDelete = (state.albums || []).find((a) => a.id === id);
    const ok = await confirmDelete(albumToDelete?.title, lang);
    if (!ok) return;
    setIsDeletingAlbumId(id);
    try {
      const res = await deleteAlbum(id);
      if (res.success) {
        showToast(lang === 'mr' ? 'अल्बम हटवला.' : 'Album deleted successfully.');
        if (onAlbumDeleted) onAlbumDeleted(id);
      } else {
        showToast(
          res.error || (lang === 'mr' ? 'अल्बम हटवता आला नाही.' : 'Failed to delete album.')
        );
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsDeletingAlbumId(null);
    }
  };

  const handleMoveAlbum = async (albumId: string, direction: 'earlier' | 'later') => {
    if (isReorderingAlbumId || !state.albums || state.albums.length <= 1) return;

    const sorted = [...state.albums].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
    );
    const currentIndex = sorted.findIndex((a) => a.id === albumId);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'earlier' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const currentAlbum = sorted[currentIndex];
    const targetAlbum = sorted[targetIndex];

    setIsReorderingAlbumId(albumId);
    try {
      const res = await reorderAlbums(currentAlbum.id, targetAlbum.id);
      if (!res.success) {
        throw new Error(res.error || 'Failed to update album order');
      }

      showToast(
        lang === 'mr'
          ? 'अल्बमचा क्रम यशस्वीरित्या बदलला.'
          : 'Album order updated successfully.'
      );
    } catch (err: any) {
      console.error('Album reordering error:', err);
      showToast(
        err?.message ||
          (lang === 'mr' ? 'अल्बमचा क्रम बदलण्यात त्रुटी आली.' : 'Failed to reorder album.')
      );
    } finally {
      setIsReorderingAlbumId(null);
    }
  };

  const handleAlbumCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAlbumCover(true);
    setAlbumCoverUploadProgress(20);
    try {
      const res = await ApiClient.uploadImage(
        file,
        (pct) => setAlbumCoverUploadProgress(pct),
        'gallery'
      );
      setAlbumCoverUrl(res.url);
      showToast(
        lang === 'mr' ? 'अल्बम कव्हर फोटो अपलोड झाला!' : 'Album cover uploaded successfully!'
      );
    } catch (err: unknown) {
      showToast(formatUploadErrorMessage(err, lang), 'error');
    } finally {
      setIsUploadingAlbumCover(false);
      setAlbumCoverUploadProgress(0);
      e.target.value = '';
    }
  };

  return {
    showAlbumModal, setShowAlbumModal, editingAlbumId,
    albumTitle,
    setAlbumTitle: (v: string) => {
      setAlbumTitle(v);
      if (albumErrors.title) setAlbumErrors((p) => ({ ...p, title: undefined }));
    },
    albumErrors,
    setAlbumErrors,
    albumTitleEn, setAlbumTitleEn,
    albumDesc, setAlbumDesc, albumDescEn, setAlbumDescEn,
    albumCategory, setAlbumCategory, albumCoverUrl, setAlbumCoverUrl,
    albumEventDate,
    setAlbumEventDate: (v: string) => {
      setAlbumEventDate(v);
      if (albumErrors.eventDate) setAlbumErrors((p) => ({ ...p, eventDate: undefined }));
    },
    albumDisplayMode, setAlbumDisplayMode,
    albumDisplayOrder,
    setAlbumDisplayOrder: (v: number) => {
      setAlbumDisplayOrder(v);
      if (albumErrors.displayOrder) setAlbumErrors((p) => ({ ...p, displayOrder: undefined }));
    },
    albumPublished, setAlbumPublished,
    isSavingAlbum, isDeletingAlbumId, isUploadingAlbumCover,
    albumCoverUploadProgress, isReorderingAlbumId, resetAlbumForm,
    startEditAlbum, isAlbumDirty, handleCloseAlbumModal,
    handleSaveAlbum, handleDeleteAlbum, handleMoveAlbum, handleAlbumCoverSelect,
  };
}

export type GalleryAlbumsHandle = ReturnType<typeof useGalleryAlbums>;
