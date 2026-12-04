import { useState, useEffect } from 'react';
import { MediaFileItem } from '../../types';
import { ApiClient, BulkDeleteUnusedResult } from '../../api';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { uploadMediaAsset, validateMediaSelectionSize } from './mediaUtils';

export const MEDIA_PAGE_SIZE = 24;

interface UseMediaLibraryProps {
  lang: 'mr' | 'en';
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export function useMediaLibrary({ lang, showToast }: UseMediaLibraryProps) {
  const [mediaFiles, setMediaFiles] = useState<MediaFileItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video' | 'pdf'>('all');
  const [usageFilter, setUsageFilter] = useState<'all' | 'in_use' | 'unreferenced'>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Copy state
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Upload state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const uploadCategory = 'general';

  // Alt text edit modal
  const [editingMedia, setEditingMedia] = useState<MediaFileItem | null>(null);
  const [altTextMr, setAltTextMr] = useState<string>('');
  const [altTextEn, setAltTextEn] = useState<string>('');
  const [isSavingAlt, setIsSavingAlt] = useState<boolean>(false);

  // Deletion modal & safe bulk cleanup state
  const [mediaToDelete, setMediaToDelete] = useState<MediaFileItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [inUseBlockedMedia, setInUseBlockedMedia] = useState<MediaFileItem | null>(null);
  const [selectedUnusedIds, setSelectedUnusedIds] = useState<number[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState<{
    mode: 'selected' | 'all_unused';
    files: MediaFileItem[];
  } | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState<boolean>(false);
  const [bulkDeleteSummary, setBulkDeleteSummary] = useState<BulkDeleteUnusedResult | null>(null);

  // Load media files from backend
  const loadMedia = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const files = await ApiClient.getMediaFiles();
      setMediaFiles(files);
      const validUnusedSet = new Set(
        files.filter((m) => (m.referenceCount ?? 0) === 0).map((m) => m.id)
      );
      setSelectedUnusedIds((prev) => prev.filter((id) => validUnusedSet.has(id)));
    } catch (err: any) {
      console.error('Failed to load media files:', err);
      const errDetail = err instanceof Error && err.message ? err.message : '';
      const displayErr =
        lang === 'mr'
          ? `मीडिया फाइल्स लोड करता आल्या नाहीत.${errDetail ? ` (${errDetail})` : ''}`
          : `Failed to load media library.${errDetail ? ` (${errDetail})` : ''}`;
      setLoadError(displayErr);
      setMediaFiles([]);
      setSelectedUnusedIds([]);
      showToast(
        lang === 'mr' ? 'मीडिया फाइल्स लोड करता आल्या नाहीत.' : 'Failed to load media library.',
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, typeFilter, usageFilter]);

  // Copy URL to clipboard
  const handleCopyUrl = async (file: MediaFileItem) => {
    try {
      await navigator.clipboard.writeText(file.filePath);
      setCopiedId(file.id);
      showToast(lang === 'mr' ? 'लिंक क्लिपबोर्डवर कॉपी केली!' : 'URL copied to clipboard!');
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      showToast(lang === 'mr' ? 'लिंक कॉपी करता आली नाही.' : 'Failed to copy URL.');
    }
  };

  // Direct file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const rawSizeErr = validateMediaSelectionSize(file, lang);
    if (rawSizeErr) {
      showToast(rawSizeErr, 'error');
      e.target.value = '';
      return;
    }

    setIsUploading(true);
    setUploadProgress(15);
    try {
      await uploadMediaAsset(file, lang, (pct) => setUploadProgress(pct), uploadCategory);
      setUploadProgress(100);
      showToast(lang === 'mr' ? 'फाइल यशस्वीरित्या अपलोड झाली!' : 'File uploaded successfully!');
      await loadMedia();
    } catch (err: unknown) {
      showToast(formatUploadErrorMessage(err, lang), 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  // Edit Alt text
  const openAltEditModal = (file: MediaFileItem) => {
    setEditingMedia(file);
    setAltTextMr(file.altTextMr || '');
    setAltTextEn(file.altTextEn || '');
  };

  const handleSaveAltText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMedia) return;

    setIsSavingAlt(true);
    try {
      const updated = await ApiClient.updateMediaFile(editingMedia.id, {
        altTextMr: altTextMr.trim(),
        altTextEn: altTextEn.trim(),
      });

      setMediaFiles((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      showToast(lang === 'mr' ? 'Alt मजकूर अद्ययावत केला!' : 'Alt text updated successfully!');
      setEditingMedia(null);
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsSavingAlt(false);
    }
  };

  // Delete handling
  const handleDeleteClick = (file: MediaFileItem) => {
    const refCount = file.referenceCount ?? 0;
    if (refCount > 0) {
      setInUseBlockedMedia(file);
    } else {
      setMediaToDelete(file);
    }
  };

  const handleConfirmDelete = async () => {
    if (!mediaToDelete) return;

    setIsDeleting(true);
    try {
      const result = await ApiClient.deleteMediaFile(mediaToDelete.id);
      if (result.success) {
        showToast(lang === 'mr' ? 'फाइल यशस्वीरित्या हटवली.' : 'File deleted successfully.');
        const deletedId = mediaToDelete.id;
        setMediaFiles((prev) => prev.filter((m) => m.id !== deletedId));
        setSelectedUnusedIds((prev) => prev.filter((id) => id !== deletedId));
        setMediaToDelete(null);
      } else if (result.inUse) {
        setMediaToDelete(null);
        setInUseBlockedMedia(mediaToDelete);
      } else {
        showToast(result.message || (lang === 'mr' ? 'फाइल हटवता आली नाही.' : 'Failed to delete file.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredFiles = mediaFiles.filter((file) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (file.fileName || '').toLowerCase().includes(q);
      const matchOriginal = (file.originalName || '').toLowerCase().includes(q);
      const matchUrl = (file.filePath || '').toLowerCase().includes(q);
      const matchAltMr = (file.altTextMr || '').toLowerCase().includes(q);
      const matchAltEn = (file.altTextEn || '').toLowerCase().includes(q);
      if (!matchName && !matchOriginal && !matchUrl && !matchAltMr && !matchAltEn) return false;
    }

    if (typeFilter === 'image') {
      if (!file.mimeType?.startsWith('image/')) return false;
    } else if (typeFilter === 'video') {
      const isVideo =
        file.mimeType?.startsWith('video/') ||
        file.fileName?.toLowerCase().endsWith('.mp4');
      if (!isVideo) return false;
    } else if (typeFilter === 'pdf') {
      if (file.mimeType !== 'application/pdf') return false;
    }

    const refCount = file.referenceCount ?? 0;
    if (usageFilter === 'in_use' && refCount === 0) return false;
    if (usageFilter === 'unreferenced' && refCount > 0) return false;

    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / MEDIA_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedFiles = filteredFiles.slice(
    (safePage - 1) * MEDIA_PAGE_SIZE,
    safePage * MEDIA_PAGE_SIZE
  );

  const clearFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setUsageFilter('all');
    setCurrentPage(1);
  };

  const inUseCount = mediaFiles.filter((m) => (m.referenceCount ?? 0) > 0).length;
  const unreferencedCount = mediaFiles.filter((m) => (m.referenceCount ?? 0) === 0).length;
  const visibleUnusedFiles = filteredFiles.filter((m) => (m.referenceCount ?? 0) === 0);

  const toggleSelectFile = (file: MediaFileItem) => {
    if ((file.referenceCount ?? 0) > 0) return;
    setSelectedUnusedIds((prev) =>
      prev.includes(file.id)
        ? prev.filter((id) => id !== file.id)
        : [...prev, file.id]
    );
  };

  const selectAllVisibleUnused = () => {
    const visibleIds = visibleUnusedFiles.map((m) => m.id);
    if (visibleIds.length === 0) return;
    setSelectedUnusedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const clearSelection = () => {
    setSelectedUnusedIds([]);
  };

  const openBulkDeleteSelected = () => {
    const selectedSet = new Set(selectedUnusedIds);
    const eligible = mediaFiles.filter(
      (m) => selectedSet.has(m.id) && (m.referenceCount ?? 0) === 0
    );
    if (eligible.length === 0) return;
    setBulkDeleteModal({ mode: 'selected', files: eligible });
  };

  const openBulkDeleteAllUnused = () => {
    const eligible = mediaFiles.filter((m) => (m.referenceCount ?? 0) === 0);
    if (eligible.length === 0) return;
    setBulkDeleteModal({ mode: 'all_unused', files: eligible });
  };

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteModal) return;
    setIsBulkDeleting(true);
    try {
      const targetIds =
        bulkDeleteModal.mode === 'selected'
          ? bulkDeleteModal.files.map((f) => f.id)
          : [];
      const result = await ApiClient.bulkDeleteUnusedMedia(
        bulkDeleteModal.mode,
        targetIds
      );
      setBulkDeleteSummary(result);
      setBulkDeleteModal(null);

      const deletedSet = new Set(result.deletedIds || []);
      const skippedSet = new Set((result.skippedInUse || []).map((s) => s.id));
      setMediaFiles((prev) => prev.filter((m) => !deletedSet.has(m.id)));
      setSelectedUnusedIds((prev) =>
        prev.filter((id) => !deletedSet.has(id) && !skippedSet.has(id))
      );

      if (result.deletedCount > 0) {
        const msg =
          lang === 'mr'
            ? `${result.deletedCount} अप्रयुक्त फाइल्स सुरक्षितरीत्या हटवल्या.`
            : `Safely deleted ${result.deletedCount} unused file(s).`;
        showToast(msg);
      } else if (result.skippedInUseCount > 0) {
        const msg =
          lang === 'mr'
            ? `${result.skippedInUseCount} फाइल्स वापरात असल्यामुळे सुरक्षित ठेवल्या.`
            : `${result.skippedInUseCount} file(s) skipped because they are in use.`;
        showToast(msg, 'error');
      } else if (result.failedCount > 0) {
        showToast(
          lang === 'mr'
            ? 'काही फाइल्स हटवताना त्रुटी आली.'
            : 'Some files could not be deleted.',
          'error'
        );
      } else {
        showToast(
          result.message ||
            (lang === 'mr' ? 'हटवण्यासाठी अप्रयुक्त फाइल्स नाहीत.' : 'No unused files found to delete.')
        );
      }

      await loadMedia();
    } catch (err: any) {
      showToast(
        err?.message ||
          (lang === 'mr'
            ? 'एकत्रित डिलीट करताना त्रुटी आली.'
            : 'Failed to run bulk cleanup.'),
        'error'
      );
    } finally {
      setIsBulkDeleting(false);
    }
  };

  return {
    mediaFiles,
    isLoading,
    loadError,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    usageFilter,
    setUsageFilter,
    currentPage: safePage,
    setCurrentPage,
    pageSize: MEDIA_PAGE_SIZE,
    totalPages,
    paginatedFiles,
    clearFilters,
    copiedId,
    isUploading,
    uploadProgress,
    editingMedia,
    setEditingMedia,
    altTextMr,
    setAltTextMr,
    altTextEn,
    setAltTextEn,
    isSavingAlt,
    mediaToDelete,
    setMediaToDelete,
    isDeleting,
    inUseBlockedMedia,
    setInUseBlockedMedia,
    selectedUnusedIds,
    bulkDeleteModal,
    setBulkDeleteModal,
    isBulkDeleting,
    bulkDeleteSummary,
    setBulkDeleteSummary,
    visibleUnusedCount: visibleUnusedFiles.length,
    loadMedia,
    handleCopyUrl,
    handleFileUpload,
    openAltEditModal,
    handleSaveAltText,
    handleDeleteClick,
    handleConfirmDelete,
    toggleSelectFile,
    selectAllVisibleUnused,
    clearSelection,
    openBulkDeleteSelected,
    openBulkDeleteAllUnused,
    handleConfirmBulkDelete,
    filteredFiles,
    inUseCount,
    unreferencedCount,
  };
}
