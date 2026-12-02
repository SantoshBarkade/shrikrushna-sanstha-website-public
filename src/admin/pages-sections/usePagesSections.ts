import React, { useState, useEffect } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { PageSectionItem } from '../../types';
import { ApiClient } from '../../api';
import { formatUploadErrorMessage } from '../shared/uploadErrors';

export interface UsePagesSectionsProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export function usePagesSections({ lang, showToast }: UsePagesSectionsProps) {
  const { state, addPageSection, updatePageSection, deletePageSection, updateSitePage } = useSanstha();

  const [selectedPageSlug, setSelectedPageSlug] = useState<string>('about');
  const [editingSection, setEditingSection] = useState<PageSectionItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isTogglingPublishId, setIsTogglingPublishId] = useState<number | null>(null);
  const [sectionToDelete, setSectionToDelete] = useState<PageSectionItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);

  // Selected Page Metadata & SEO state
  const activePageItem = (state.sitePages || []).find((p) => p.slug === selectedPageSlug);
  const [pageTitleMr, setPageTitleMr] = useState<string>('');
  const [pageTitleEn, setPageTitleEn] = useState<string>('');
  const [pageMetaDescMr, setPageMetaDescMr] = useState<string>('');
  const [pageMetaDescEn, setPageMetaDescEn] = useState<string>('');
  const [isSavingPageMeta, setIsSavingPageMeta] = useState<boolean>(false);
  const [isPageMetaOpen, setIsPageMetaOpen] = useState<boolean>(false);

  useEffect(() => {
    if (activePageItem) {
      setPageTitleMr(activePageItem.titleMr || '');
      setPageTitleEn(activePageItem.titleEn || '');
      setPageMetaDescMr(activePageItem.metaDescriptionMr || '');
      setPageMetaDescEn(activePageItem.metaDescriptionEn || '');
    } else {
      setPageTitleMr('');
      setPageTitleEn('');
      setPageMetaDescMr('');
      setPageMetaDescEn('');
    }
  }, [selectedPageSlug, activePageItem]);

  const handleSavePageMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPageMeta(true);
    try {
      const res = await updateSitePage(selectedPageSlug, {
        titleMr: pageTitleMr.trim(),
        titleEn: pageTitleEn.trim(),
        metaDescriptionMr: pageMetaDescMr.trim(),
        metaDescriptionEn: pageMetaDescEn.trim(),
      });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'पृष्ठ शीर्षक व एसईओ माहिती यशस्वीरित्या अद्ययावत केली!'
            : 'Page title and SEO metadata updated successfully!'
        );
      } else {
        showToast(
          res.error || (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save page metadata.')
        );
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsSavingPageMeta(false);
    }
  };

  // Form state
  const [formPageSlug, setFormPageSlug] = useState<string>('about');
  const [formSectionKey, setFormSectionKey] = useState<string>('');
  const [formTitleMr, setFormTitleMr] = useState<string>('');
  const [formTitleEn, setFormTitleEn] = useState<string>('');
  const [formSubtitleMr, setFormSubtitleMr] = useState<string>('');
  const [formSubtitleEn, setFormSubtitleEn] = useState<string>('');
  const [formContentMr, setFormContentMr] = useState<string>('');
  const [formContentEn, setFormContentEn] = useState<string>('');
  const [formImageUrl, setFormImageUrl] = useState<string>('');
  const [formImageAltMr, setFormImageAltMr] = useState<string>('');
  const [formImageAltEn, setFormImageAltEn] = useState<string>('');
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsPublished, setFormIsPublished] = useState<boolean>(true);

  const currentSections = (state.pageSections || [])
    .filter((s) => s.pageSlug === selectedPageSlug)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const resetForm = () => {
    setEditingSection(null);
    setFormPageSlug(selectedPageSlug);
    setFormSectionKey('');
    setFormTitleMr('');
    setFormTitleEn('');
    setFormSubtitleMr('');
    setFormSubtitleEn('');
    setFormContentMr('');
    setFormContentEn('');
    setFormImageUrl('');
    setFormImageAltMr('');
    setFormImageAltEn('');
    setFormDisplayOrder(currentSections.length * 10);
    setFormIsPublished(true);
  };

  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (sec: PageSectionItem) => {
    setEditingSection(sec);
    setFormPageSlug(sec.pageSlug);
    setFormSectionKey(sec.sectionKey);
    setFormTitleMr(sec.titleMr || '');
    setFormTitleEn(sec.titleEn || '');
    setFormSubtitleMr(sec.subtitleMr || '');
    setFormSubtitleEn(sec.subtitleEn || '');
    setFormContentMr(sec.contentMr || '');
    setFormContentEn(sec.contentEn || '');
    setFormImageUrl(sec.imageUrl || '');
    setFormImageAltMr(sec.imageAltMr || '');
    setFormImageAltEn(sec.imageAltEn || '');
    setFormDisplayOrder(sec.displayOrder || 0);
    setFormIsPublished(sec.isPublished);
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const res = await ApiClient.uploadImage(file, undefined, 'pages');
      setFormImageUrl(res.url);
      showToast(lang === 'mr' ? 'प्रतिमा यशस्वीरित्या अपलोड झाली!' : 'Image uploaded successfully!');
    } catch (err: unknown) {
      showToast(formatUploadErrorMessage(err, lang));
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formTitleMr.trim()) {
      showToast(lang === 'mr' ? 'कृपया मराठी शीर्षक प्रविष्ट करा.' : 'Please enter Marathi title.');
      return;
    }
    if (!formContentMr.trim()) {
      showToast(lang === 'mr' ? 'कृपया मराठी मजकूर प्रविष्ट करा.' : 'Please enter Marathi content.');
      return;
    }

    const sectionKeyFinal =
      formSectionKey.trim() ||
      `${formPageSlug}_sec_${Date.now().toString(36)}`;

    setIsSaving(true);
    try {
      if (editingSection) {
        const res = await updatePageSection(editingSection.id, {
          pageSlug: formPageSlug,
          sectionKey: sectionKeyFinal,
          titleMr: formTitleMr.trim(),
          titleEn: formTitleEn.trim(),
          subtitleMr: formSubtitleMr.trim(),
          subtitleEn: formSubtitleEn.trim(),
          contentMr: formContentMr.trim(),
          contentEn: formContentEn.trim(),
          imageUrl: formImageUrl.trim(),
          imageAltMr: formImageAltMr.trim(),
          imageAltEn: formImageAltEn.trim(),
          displayOrder: Number(formDisplayOrder) || 0,
          isPublished: formIsPublished,
        });

        if (res.success) {
          showToast(lang === 'mr' ? 'विभाग यशस्वीरित्या अद्ययावत केला!' : 'Section updated successfully!');
          setIsModalOpen(false);
        } else {
          showToast(res.error || (lang === 'mr' ? 'विभाग जतन करताना त्रुटी आली.' : 'Failed to save section.'));
        }
      } else {
        const res = await addPageSection({
          pageSlug: formPageSlug,
          sectionKey: sectionKeyFinal,
          titleMr: formTitleMr.trim(),
          titleEn: formTitleEn.trim(),
          subtitleMr: formSubtitleMr.trim(),
          subtitleEn: formSubtitleEn.trim(),
          contentMr: formContentMr.trim(),
          contentEn: formContentEn.trim(),
          imageUrl: formImageUrl.trim(),
          imageAltMr: formImageAltMr.trim(),
          imageAltEn: formImageAltEn.trim(),
          displayOrder: Number(formDisplayOrder) || 0,
          isPublished: formIsPublished,
        });

        if (res.success) {
          showToast(lang === 'mr' ? 'नवीन विभाग यशस्वीरित्या जोडला!' : 'New section added successfully!');
          setIsModalOpen(false);
        } else {
          showToast(res.error || (lang === 'mr' ? 'विभाग जोडताना त्रुटी आली.' : 'Failed to add section.'));
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePublish = async (sec: PageSectionItem) => {
    setIsTogglingPublishId(sec.id);
    try {
      const nextStatus = !sec.isPublished;
      const res = await updatePageSection(sec.id, { isPublished: nextStatus });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? nextStatus
              ? 'विभाग प्रकाशित केला गेला.'
              : 'विभाग अप्रकाशित (ड्राफ्ट) केला गेला.'
            : nextStatus
              ? 'Section published successfully.'
              : 'Section set to draft.'
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'स्थिती बदलता आली नाही.' : 'Failed to update status.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsTogglingPublishId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!sectionToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deletePageSection(sectionToDelete.id);
      if (res.success) {
        showToast(lang === 'mr' ? 'विभाग यशस्वीरित्या हटवला.' : 'Section deleted successfully.');
        setSectionToDelete(null);
      } else {
        showToast(res.error || (lang === 'mr' ? 'विभाग हटवता आला नाही.' : 'Failed to delete section.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'An error occurred.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    state,
    selectedPageSlug,
    setSelectedPageSlug,
    currentSections,
    editingSection,
    isModalOpen,
    setIsModalOpen,
    isSaving,
    isTogglingPublishId,
    sectionToDelete,
    setSectionToDelete,
    isDeleting,
    isUploadingImage,
    pageTitleMr,
    setPageTitleMr,
    pageTitleEn,
    setPageTitleEn,
    pageMetaDescMr,
    setPageMetaDescMr,
    pageMetaDescEn,
    setPageMetaDescEn,
    isSavingPageMeta,
    isPageMetaOpen,
    setIsPageMetaOpen,
    handleSavePageMeta,
    formPageSlug,
    setFormPageSlug,
    formSectionKey,
    setFormSectionKey,
    formTitleMr,
    setFormTitleMr,
    formTitleEn,
    setFormTitleEn,
    formSubtitleMr,
    setFormSubtitleMr,
    formSubtitleEn,
    setFormSubtitleEn,
    formContentMr,
    setFormContentMr,
    formContentEn,
    setFormContentEn,
    formImageUrl,
    setFormImageUrl,
    formImageAltMr,
    setFormImageAltMr,
    formImageAltEn,
    setFormImageAltEn,
    formDisplayOrder,
    setFormDisplayOrder,
    formIsPublished,
    setFormIsPublished,
    resetForm,
    openAddModal,
    openEditModal,
    handleImageUpload,
    handleSaveSection,
    handleTogglePublish,
    handleDeleteConfirm,
  };
}
