import { useState, useEffect } from 'react';
import { MediaFileItem } from '../../types';
import { ApiClient } from '../../api';

interface UseMediaLibraryProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export function useMediaLibrary({ lang, showToast }: UseMediaLibraryProps) {
  const [mediaFiles, setMediaFiles] = useState<MediaFileItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'pdf'>('all');
  const [usageFilter, setUsageFilter] = useState<'all' | 'in_use' | 'unreferenced'>('all');

  // Copy state
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Upload state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const uploadCategory = 'general';

  // Alt text edit modal
  const [editingMedia, setEditingMedia] = useState<MediaFileItem | null>(null);
  const [altTextMr, setAltTextMr] = useState<string>('');
  const [altTextEn, setAltTextEn] = useState<string>('');
  const [isSavingAlt, setIsSavingAlt] = useState<boolean>(false);

  // Deletion modal
  const [mediaToDelete, setMediaToDelete] = useState<MediaFileItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [inUseBlockedMedia, setInUseBlockedMedia] = useState<MediaFileItem | null>(null);

  // Load media files from backend
  const loadMedia = async () => {
    setIsLoading(true);
    try {
      const files = await ApiClient.getMediaFiles();
      setMediaFiles(files);
    } catch (err: any) {
      console.error('Failed to load media files:', err);
      showToast(lang === 'mr' ? 'मीडिया फाइल्स लोड करता आल्या नाहीत.' : 'Failed to load media library.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
  }, []);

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

    if (file.size > 15 * 1024 * 1024) {
      showToast(lang === 'mr' ? 'फाइल १५ MB पेक्षा लहान असावी.' : 'File size must be under 15MB.');
      return;
    }

    setIsUploading(true);
    try {
      await ApiClient.uploadImage(file, undefined, uploadCategory);
      showToast(lang === 'mr' ? 'फाइल यशस्वीरित्या अपलोड झाली!' : 'File uploaded successfully!');
      await loadMedia();
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'फाइल अपलोड अयशस्वी.' : 'Upload failed.'));
    } finally {
      setIsUploading(false);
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
        setMediaFiles((prev) => prev.filter((m) => m.id !== mediaToDelete.id));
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
      const matchUrl = (file.filePath || '').toLowerCase().includes(q);
      const matchAltMr = (file.altTextMr || '').toLowerCase().includes(q);
      const matchAltEn = (file.altTextEn || '').toLowerCase().includes(q);
      if (!matchName && !matchUrl && !matchAltMr && !matchAltEn) return false;
    }

    if (typeFilter === 'image') {
      if (!file.mimeType?.startsWith('image/')) return false;
    } else if (typeFilter === 'pdf') {
      if (file.mimeType !== 'application/pdf') return false;
    }

    const refCount = file.referenceCount ?? 0;
    if (usageFilter === 'in_use' && refCount === 0) return false;
    if (usageFilter === 'unreferenced' && refCount > 0) return false;

    return true;
  });

  const inUseCount = mediaFiles.filter((m) => (m.referenceCount ?? 0) > 0).length;
  const unreferencedCount = mediaFiles.filter((m) => (m.referenceCount ?? 0) === 0).length;

  return {
    mediaFiles,
    isLoading,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    usageFilter,
    setUsageFilter,
    copiedId,
    isUploading,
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
    loadMedia,
    handleCopyUrl,
    handleFileUpload,
    openAltEditModal,
    handleSaveAltText,
    handleDeleteClick,
    handleConfirmDelete,
    filteredFiles,
    inUseCount,
    unreferencedCount,
  };
}
