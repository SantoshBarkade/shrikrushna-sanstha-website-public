import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { InitiativeItem, CategoryKey } from '../../types';
import { InitiativesForm } from './InitiativesForm';
import { InitiativesList } from './InitiativesList';
import { useConfirm } from '../shared/useConfirm';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { applyCoverUrlInput, resolveCoverImageForSave } from '../shared/coverImageState';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validateRequiredText,
} from '../../utils/adminValidation';

interface InitiativesTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export const InitiativesTab: React.FC<InitiativesTabProps> = ({ lang, showToast }) => {
  const { confirmDelete, confirmDiscard } = useConfirm();
  const { state, addInitiative, updateInitiative, deleteInitiative } = useSanstha();

  // --- INITIATIVES FORM STATE ---
  const [editingInitId, setEditingInitId] = useState<string | null>(null);
  const [initTitle, setInitTitle] = useState('');
  const [initTitleEn, setInitTitleEn] = useState('');
  const [initCategory, setInitCategory] = useState<CategoryKey>('शिक्षण');
  const [initDate, setInitDate] = useState('2025-03-01');
  const [initLocation, setInitLocation] = useState('नादरपूर, ता. कन्नड');
  const [initLocationEn, setInitLocationEn] = useState('Nadarpur, Tal. Kannad');
  const [initSummary, setInitSummary] = useState('');
  const [initSummaryEn, setInitSummaryEn] = useState('');
  const [initDesc, setInitDesc] = useState('');
  const [initDescEn, setInitDescEn] = useState('');
  const [initImageUrl, setInitImageUrl] = useState('');
  const [isInitCoverCleared, setIsInitCoverCleared] = useState(false);
  const [initExtraImages, setInitExtraImages] = useState<string[]>([]);
  const [initExtraUrlInput, setInitExtraUrlInput] = useState('');
  const [initTags, setInitTags] = useState('');
  const [initDisplayOrder, setInitDisplayOrder] = useState<number>(0);
  const [initPublished, setInitPublished] = useState(true);
  const [initFeatured, setInitFeatured] = useState(false);
  const [initRelatedReportId, setInitRelatedReportId] = useState('');
  const initialInitRef = useRef<{
    initTitle: string;
    initTitleEn: string;
    initCategory: CategoryKey;
    initDate: string;
    initLocation: string;
    initLocationEn: string;
    initSummary: string;
    initSummaryEn: string;
    initDesc: string;
    initDescEn: string;
    initImageUrl: string;
    initTags: string;
    initDisplayOrder: number;
    initPublished: boolean;
    initFeatured: boolean;
    initRelatedReportId: string;
  } | null>(null);
  const [isSavingInit, setIsSavingInit] = useState(false);
  const [isDeletingInitId, setIsDeletingInitId] = useState<string | null>(null);
  const [isTogglingPublishInitId, setIsTogglingPublishInitId] = useState<string | null>(null);
  const [initErrors, setInitErrors] = useState<
    FieldErrorMap<'title' | 'summary' | 'coverUrl' | 'extraUrls' | 'displayOrder'>
  >({});

  const resetInitForm = () => {
    setEditingInitId(null);
    initialInitRef.current = null;
    setInitTitle('');
    setInitTitleEn('');
    setInitCategory('शिक्षण');
    setInitDate('2025-03-01');
    setInitLocation('नादरपूर, ता. कन्नड');
    setInitLocationEn('Nadarpur, Tal. Kannad');
    setInitSummary('');
    setInitSummaryEn('');
    setInitDesc('');
    setInitDescEn('');
    setInitImageUrl('');
    setIsInitCoverCleared(false);
    setInitExtraImages([]);
    setInitExtraUrlInput('');
    setInitTags('');
    setInitDisplayOrder(0);
    setInitPublished(true);
    setInitFeatured(false);
    setInitRelatedReportId('');
    setInitErrors({});
  };

  const isInitDirty = (): boolean => {
    if (!editingInitId || !initialInitRef.current) return false;
    const b = initialInitRef.current;
    return (
      initTitle !== b.initTitle ||
      initTitleEn !== b.initTitleEn ||
      initCategory !== b.initCategory ||
      initDate !== b.initDate ||
      initLocation !== b.initLocation ||
      initLocationEn !== b.initLocationEn ||
      initSummary !== b.initSummary ||
      initSummaryEn !== b.initSummaryEn ||
      initDesc !== b.initDesc ||
      initDescEn !== b.initDescEn ||
      initImageUrl !== b.initImageUrl ||
      initTags !== b.initTags ||
      initDisplayOrder !== b.initDisplayOrder ||
      initPublished !== b.initPublished ||
      initFeatured !== b.initFeatured ||
      initRelatedReportId !== b.initRelatedReportId
    );
  };

  const startEditInit = async (item: InitiativeItem) => {
    if (editingInitId && editingInitId !== item.id && isInitDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    initialInitRef.current = {
      initTitle: item.title || '',
      initTitleEn: item.titleEn || '',
      initCategory: item.category || 'शिक्षण',
      initDate: item.date || '',
      initLocation: item.location || '',
      initLocationEn: item.locationEn || '',
      initSummary: item.summary || '',
      initSummaryEn: item.summaryEn || '',
      initDesc: item.description || '',
      initDescEn: item.descriptionEn || '',
      initImageUrl: item.imageUrl || '',
      initTags: Array.isArray(item.tags) ? item.tags.join(', ') : '',
      initDisplayOrder: item.displayOrder || 0,
      initPublished: item.published !== false,
      initFeatured: Boolean(item.featured),
      initRelatedReportId: item.relatedReportId || '',
    };
    setEditingInitId(item.id);
    setInitTitle(item.title || '');
    setInitTitleEn(item.titleEn || '');
    setInitCategory(item.category || 'शिक्षण');
    setInitDate(item.date || '');
    setInitLocation(item.location || '');
    setInitLocationEn(item.locationEn || '');
    setInitSummary(item.summary || '');
    setInitSummaryEn(item.summaryEn || '');
    setInitDesc(item.description || '');
    setInitDescEn(item.descriptionEn || '');
    setInitImageUrl(item.imageUrl || '');
    setIsInitCoverCleared(false);
    setInitExtraImages(item.images || []);
    setInitExtraUrlInput('');
    setInitTags(Array.isArray(item.tags) ? item.tags.join(', ') : '');
    setInitDisplayOrder(item.displayOrder ?? 0);
    setInitPublished(item.published !== false);
    setInitFeatured(Boolean(item.featured));
    setInitRelatedReportId(item.relatedReportId || '');
    setInitErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditInit = async () => {
    if (isInitDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    resetInitForm();
  };

  const handleInitImageUrlChange = (nextUrl: string) => {
    const next = applyCoverUrlInput(nextUrl, isInitCoverCleared);
    setInitImageUrl(next.url);
    setIsInitCoverCleared(next.cleared);
  };

  const handleClearInitCover = () => {
    setInitImageUrl('');
    setIsInitCoverCleared(true);
  };

  const handleSaveInitiative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingInit) return;

    const coverTrimmed = initImageUrl.trim();
    const invalidExtra = initExtraImages.find((u) =>
      Boolean(validateImageSourceUrl(u, lang, { maxLength: 500, labelMr: 'अतिरिक्त फोटो लिंक', labelEn: 'Additional photo URL' }))
    );

    const nextErrors: FieldErrorMap<'title' | 'summary' | 'coverUrl' | 'extraUrls' | 'displayOrder'> = {
      title: validateRequiredText(initTitle, lang, 'उपक्रमाचे नाव (मराठी)', 'Initiative Title (Marathi)', 255) || undefined,
      summary: validateRequiredText(initSummary, lang, 'संक्षिप्त माहिती (मराठी)', 'Short Summary (Marathi)') || undefined,
      coverUrl:
        validateImageSourceUrl(coverTrimmed, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'कव्हर फोटो लिंक',
          labelEn: 'Cover Photo URL',
        }) || undefined,
      extraUrls: invalidExtra
        ? validateImageSourceUrl(invalidExtra, lang, {
            maxLength: 500,
            labelMr: 'अतिरिक्त फोटो लिंक',
            labelEn: 'Additional photo URL',
          }) || undefined
        : undefined,
      displayOrder:
        validateNonNegativeInt(initDisplayOrder, lang, 'प्रदर्शन क्रम', 'Display Order') || undefined,
    };

    setInitErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr, 'error');
      return;
    }

    const existing = editingInitId ? state.initiatives.find((i) => i.id === editingInitId) : null;

    const cover =
      resolveCoverImageForSave({
        coverUrl: coverTrimmed,
        isCleared: isInitCoverCleared,
        isEditing: Boolean(editingInitId),
        existingCoverUrl: existing?.imageUrl,
        emptyClearedValue: '',
        emptyUntouchedValue: '',
        createClearedValue: '',
      }) ?? '';

    const parsedTags = initTags.trim()
      ? initTags.split(',').map((s) => s.trim()).filter(Boolean)
      : [initCategory];

    const payload = {
      title: initTitle.trim(),
      titleEn: initTitleEn.trim(),
      category: initCategory,
      date: initDate.trim() || (existing?.date ?? new Date().toISOString().split('T')[0]),
      location: initLocation.trim(),
      locationEn: initLocationEn.trim(),
      summary: initSummary.trim(),
      summaryEn: initSummaryEn.trim(),
      description: initDesc.trim() || (existing?.description ?? initSummary.trim()),
      descriptionEn: initDescEn.trim(),
      imageUrl: cover,
      images: initExtraImages,
      isGovernmentSchemeAwareness: initCategory === 'शासकीय योजना जनजागृती',
      published: initPublished,
      featured: initFeatured,
      relatedReportId: initRelatedReportId || undefined,
      tags: parsedTags,
      displayOrder: Number(initDisplayOrder) || 0,
    };

    setIsSavingInit(true);
    try {
      if (editingInitId) {
        const res = await updateInitiative(editingInitId, payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'उपक्रम माहिती अद्ययावत केली!' : 'Initiative updated successfully!');
          resetInitForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'उपक्रम अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update initiative.'), 'error');
        }
      } else {
        const res = await addInitiative(payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'नवीन उपक्रम यशस्वीरित्या जतन केला!' : 'Initiative created successfully!');
          resetInitForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'उपक्रम जतन करण्यात त्रुटी आली.' : 'Failed to save initiative.'), 'error');
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'), 'error');
    } finally {
      setIsSavingInit(false);
    }
  };

  const handleTogglePublish = async (item: InitiativeItem) => {
    const isPublished = item.published !== false;
    setIsTogglingPublishInitId(item.id);
    try {
      const res = await updateInitiative(item.id, { published: !isPublished });
      if (res.success) {
        showToast(
          isPublished
            ? lang === 'mr' ? 'उपक्रम लपवला.' : 'Initiative hidden.'
            : lang === 'mr' ? 'उपक्रम प्रकाशित केला!' : 'Initiative published!'
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'स्थिती बदलण्यात त्रुटी आली.' : 'Failed to update status.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
    } finally {
      setIsTogglingPublishInitId(null);
    }
  };

  const handleDelete = async (item: InitiativeItem) => {
    const ok = await confirmDelete(item.title, lang);
    if (!ok) return;

    setIsDeletingInitId(item.id);
    try {
      const res = await deleteInitiative(item.id);
      if (res.success) {
        showToast(lang === 'mr' ? 'उपक्रम यशस्वीरित्या हटवला.' : 'Initiative deleted successfully.');
        if (editingInitId === item.id) resetInitForm();
      } else {
        showToast(res.error || (lang === 'mr' ? 'उपक्रम हटवण्यात त्रुटी आली.' : 'Failed to delete initiative.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
    } finally {
      setIsDeletingInitId(null);
    }
  };

  useRegisterWorkspaceDirty('initiatives', 'form', () =>
    isInitDirty() ||
    (!editingInitId &&
      Boolean(initTitle.trim() || initSummary.trim() || initDesc.trim() || initImageUrl.trim()))
  );

  return (
    <div className="space-y-6">
      <InitiativesForm
        lang={lang}
        reports={state.reports}
        editingInitId={editingInitId}
        onCancelEdit={handleCancelEditInit}
        onSubmit={handleSaveInitiative}
        isSaving={isSavingInit}
        fieldErrors={initErrors}
        initTitle={initTitle}
        setInitTitle={(v) => {
          setInitTitle(v);
          if (initErrors.title) setInitErrors((prev) => ({ ...prev, title: undefined }));
        }}
        initTitleEn={initTitleEn}
        setInitTitleEn={setInitTitleEn}
        initCategory={initCategory}
        setInitCategory={setInitCategory}
        initDate={initDate}
        setInitDate={setInitDate}
        initLocation={initLocation}
        setInitLocation={setInitLocation}
        initLocationEn={initLocationEn}
        setInitLocationEn={setInitLocationEn}
        initSummary={initSummary}
        setInitSummary={(v) => {
          setInitSummary(v);
          if (initErrors.summary) setInitErrors((prev) => ({ ...prev, summary: undefined }));
        }}
        initSummaryEn={initSummaryEn}
        setInitSummaryEn={setInitSummaryEn}
        initDesc={initDesc}
        setInitDesc={setInitDesc}
        initDescEn={initDescEn}
        setInitDescEn={setInitDescEn}
        initImageUrl={initImageUrl}
        setInitImageUrl={(v) => {
          handleInitImageUrlChange(v);
          if (initErrors.coverUrl) setInitErrors((prev) => ({ ...prev, coverUrl: undefined }));
        }}
        onClearCover={handleClearInitCover}
        initExtraImages={initExtraImages}
        setInitExtraImages={setInitExtraImages}
        initExtraUrlInput={initExtraUrlInput}
        setInitExtraUrlInput={setInitExtraUrlInput}
        initTags={initTags}
        setInitTags={setInitTags}
        initDisplayOrder={initDisplayOrder}
        setInitDisplayOrder={(v) => {
          setInitDisplayOrder(v);
          if (initErrors.displayOrder) setInitErrors((prev) => ({ ...prev, displayOrder: undefined }));
        }}
        initPublished={initPublished}
        setInitPublished={setInitPublished}
        initFeatured={initFeatured}
        setInitFeatured={setInitFeatured}
        initRelatedReportId={initRelatedReportId}
        setInitRelatedReportId={setInitRelatedReportId}
        showToast={showToast}
      />

      <InitiativesList
        lang={lang}
        initiatives={state.initiatives}
        reports={state.reports}
        onEdit={startEditInit}
        onDelete={handleDelete}
        onTogglePublish={handleTogglePublish}
        isDeletingId={isDeletingInitId}
        isTogglingPublishId={isTogglingPublishInitId}
      />
    </div>
  );
};
