import React, { useState, useRef } from 'react';
import { GovernmentSchemeItem } from '../../types';
import { useSanstha } from '../../context/SansthaContext';
import { ApiClient } from '../../api';
import { MAX_IMAGE_SIZE_BYTES, getImageSizeErrorMessage } from '../shared/constants';
import { SchemesForm } from './SchemesForm';
import { SchemesList } from './SchemesList';
import { useConfirm } from '../shared/useConfirm';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { applyCoverUrlInput, resolveCoverImageForSave } from '../shared/coverImageState';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateExternalHttpsUrl,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validateRequiredText,
} from '../../utils/adminValidation';

interface SchemesTabProps {
  lang: 'mr' | 'en';
  showToast: (message: string, variant?: 'success' | 'error') => void;
}

interface SchemeSnapshot {
  schemeTitle: string; schemeTitleEn: string; schemeDept: string; schemeDeptEn: string;
  schemeBenCat: string; schemeBenCatEn: string; schemeSummary: string; schemeSummaryEn: string;
  schemeEligibility: string; schemeEligibilityEn: string; schemeDocs: string; schemeDocsEn: string;
  schemeBenefits: string; schemeBenefitsEn: string; schemePortalUrl: string; schemeCoverUrl: string;
  schemeDisplayOrder: number; schemePublished: boolean; schemeFeatured: boolean;
}

export const SchemesTab: React.FC<SchemesTabProps> = ({ lang, showToast }) => {
  const { confirmDelete, confirmDiscard } = useConfirm();
  const { state, addGovernmentScheme, updateGovernmentScheme, deleteGovernmentScheme } = useSanstha();

  // --- GOVERNMENT WELFARE SCHEMES FORM STATE ---
  const [editingSchemeId, setEditingSchemeId] = useState<string | null>(null);
  const initialSchemeRef = useRef<SchemeSnapshot | null>(null);
  const [schemeTitle, setSchemeTitle] = useState('');
  const [schemeTitleEn, setSchemeTitleEn] = useState('');
  const [schemeDept, setSchemeDept] = useState('');
  const [schemeDeptEn, setSchemeDeptEn] = useState('');
  const [schemeBenCat, setSchemeBenCat] = useState('');
  const [schemeBenCatEn, setSchemeBenCatEn] = useState('');
  const [schemeSummary, setSchemeSummary] = useState('');
  const [schemeSummaryEn, setSchemeSummaryEn] = useState('');
  const [schemeEligibility, setSchemeEligibility] = useState('');
  const [schemeEligibilityEn, setSchemeEligibilityEn] = useState('');
  const [schemeDocs, setSchemeDocs] = useState('');
  const [schemeDocsEn, setSchemeDocsEn] = useState('');
  const [schemeBenefits, setSchemeBenefits] = useState('');
  const [schemeBenefitsEn, setSchemeBenefitsEn] = useState('');
  const [schemePortalUrl, setSchemePortalUrl] = useState('');
  const [schemeCoverUrl, setSchemeCoverUrl] = useState('');
  const [isSchemeCoverCleared, setIsSchemeCoverCleared] = useState(false);
  const [schemeDisplayOrder, setSchemeDisplayOrder] = useState<number>(0);
  const [isUploadingSchemeCover, setIsUploadingSchemeCover] = useState<boolean>(false);
  const [schemePublished, setSchemePublished] = useState(true);
  const [schemeFeatured, setSchemeFeatured] = useState(false);
  const [isSavingScheme, setIsSavingScheme] = useState(false);
  const [isDeletingSchemeId, setIsDeletingSchemeId] = useState<string | null>(null);
  const [isTogglingPublishSchemeId, setIsTogglingPublishSchemeId] = useState<string | null>(null);
  const [schemeErrors, setSchemeErrors] = useState<
    FieldErrorMap<'title' | 'summary' | 'portalUrl' | 'coverUrl' | 'displayOrder'>
  >({});

  const resetSchemeForm = () => {
    setEditingSchemeId(null);
    initialSchemeRef.current = null;
    setSchemeTitle(''); setSchemeTitleEn('');
    setSchemeDept(''); setSchemeDeptEn('');
    setSchemeBenCat(''); setSchemeBenCatEn('');
    setSchemeSummary(''); setSchemeSummaryEn('');
    setSchemeEligibility(''); setSchemeEligibilityEn('');
    setSchemeDocs(''); setSchemeDocsEn('');
    setSchemeBenefits(''); setSchemeBenefitsEn('');
    setSchemePortalUrl(''); setSchemeCoverUrl('');
    setIsSchemeCoverCleared(false);
    setSchemeDisplayOrder(0);
    setSchemePublished(true);
    setSchemeFeatured(false);
    setSchemeErrors({});
  };

  const startEditScheme = async (item: GovernmentSchemeItem) => {
    if (editingSchemeId && editingSchemeId !== item.id && isSchemeDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    initialSchemeRef.current = {
      schemeTitle: item.title,
      schemeTitleEn: item.titleEn || '',
      schemeDept: item.department || '',
      schemeDeptEn: item.departmentEn || '',
      schemeBenCat: item.beneficiaryCategory || '',
      schemeBenCatEn: item.beneficiaryCategoryEn || '',
      schemeSummary: item.summary,
      schemeSummaryEn: item.summaryEn || '',
      schemeEligibility: item.eligibility || '',
      schemeEligibilityEn: item.eligibilityEn || '',
      schemeDocs: item.documentsRequired || '',
      schemeDocsEn: item.documentsRequiredEn || '',
      schemeBenefits: item.benefits || '',
      schemeBenefitsEn: item.benefitsEn || '',
      schemePortalUrl: item.officialPortalUrl || '',
      schemeCoverUrl: item.coverImageUrl || '',
      schemeDisplayOrder: item.displayOrder || 0,
      schemePublished: item.published !== false,
      schemeFeatured: Boolean(item.featured),
    };
    setEditingSchemeId(item.id);
    setSchemeTitle(item.title);
    setSchemeTitleEn(item.titleEn || '');
    setSchemeDept(item.department || '');
    setSchemeDeptEn(item.departmentEn || '');
    setSchemeBenCat(item.beneficiaryCategory || '');
    setSchemeBenCatEn(item.beneficiaryCategoryEn || '');
    setSchemeSummary(item.summary);
    setSchemeSummaryEn(item.summaryEn || '');
    setSchemeEligibility(item.eligibility || '');
    setSchemeEligibilityEn(item.eligibilityEn || '');
    setSchemeDocs(item.documentsRequired || '');
    setSchemeDocsEn(item.documentsRequiredEn || '');
    setSchemeBenefits(item.benefits || '');
    setSchemeBenefitsEn(item.benefitsEn || '');
    setSchemePortalUrl(item.officialPortalUrl || '');
    setSchemeCoverUrl(item.coverImageUrl || '');
    setIsSchemeCoverCleared(false);
    setSchemeDisplayOrder(item.displayOrder || 0);
    setSchemePublished(item.published !== false);
    setSchemeFeatured(Boolean(item.featured));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isSchemeDirty = (): boolean => {
    if (!editingSchemeId || !initialSchemeRef.current) return false;
    const b = initialSchemeRef.current;
    return (
      schemeTitle !== b.schemeTitle ||
      schemeTitleEn !== b.schemeTitleEn ||
      schemeDept !== b.schemeDept ||
      schemeDeptEn !== b.schemeDeptEn ||
      schemeBenCat !== b.schemeBenCat ||
      schemeBenCatEn !== b.schemeBenCatEn ||
      schemeSummary !== b.schemeSummary ||
      schemeSummaryEn !== b.schemeSummaryEn ||
      schemeEligibility !== b.schemeEligibility ||
      schemeEligibilityEn !== b.schemeEligibilityEn ||
      schemeDocs !== b.schemeDocs ||
      schemeDocsEn !== b.schemeDocsEn ||
      schemeBenefits !== b.schemeBenefits ||
      schemeBenefitsEn !== b.schemeBenefitsEn ||
      schemePortalUrl !== b.schemePortalUrl ||
      schemeCoverUrl !== b.schemeCoverUrl ||
      schemeDisplayOrder !== b.schemeDisplayOrder ||
      schemePublished !== b.schemePublished ||
      schemeFeatured !== b.schemeFeatured
    );
  };

  const handleCancelEditScheme = async () => {
    if (isSchemeDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    resetSchemeForm();
  };

  const handleSchemeCoverUrlChange = (nextUrl: string) => {
    const next = applyCoverUrlInput(nextUrl, isSchemeCoverCleared);
    setSchemeCoverUrl(next.url);
    setIsSchemeCoverCleared(next.cleared);
  };

  const handleClearSchemeCover = () => {
    setSchemeCoverUrl('');
    setIsSchemeCoverCleared(true);
  };

  const handleSaveScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingScheme || isUploadingSchemeCover) return;

    const coverTrimmed = schemeCoverUrl.trim();
    const portalTrimmed = schemePortalUrl.trim();
    const nextErrors: FieldErrorMap<'title' | 'summary' | 'portalUrl' | 'coverUrl' | 'displayOrder'> = {
      title: validateRequiredText(schemeTitle, lang, 'योजनेचे नाव (मराठी)', 'Scheme Title (Marathi)', 255) || undefined,
      summary: validateRequiredText(schemeSummary, lang, 'संक्षिप्त माहिती (मराठी)', 'Scheme Summary (Marathi)') || undefined,
      portalUrl:
        validateExternalHttpsUrl(portalTrimmed, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'अधिकृत पोर्टल लिंक',
          labelEn: 'Official Portal URL',
        }) || undefined,
      coverUrl:
        validateImageSourceUrl(coverTrimmed, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'कव्हर फोटो लिंक',
          labelEn: 'Cover Photo URL',
        }) || undefined,
      displayOrder:
        validateNonNegativeInt(schemeDisplayOrder, lang, 'प्रदर्शन क्रम', 'Display Order') || undefined,
    };

    setSchemeErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr, 'error');
      return;
    }

    const existing = editingSchemeId ? state.governmentSchemes.find((s) => s.id === editingSchemeId) : null;
    const resolvedCoverUrl = resolveCoverImageForSave({
      coverUrl: coverTrimmed,
      isCleared: isSchemeCoverCleared,
      isEditing: Boolean(editingSchemeId),
      existingCoverUrl: existing?.coverImageUrl,
      emptyClearedValue: '',
      emptyUntouchedValue: undefined,
      createClearedValue: undefined,
    });

    const payload = {
      title: schemeTitle.trim(),
      titleEn: schemeTitleEn.trim(),
      department: schemeDept.trim() || undefined,
      departmentEn: schemeDeptEn.trim() || undefined,
      beneficiaryCategory: schemeBenCat.trim() || undefined,
      beneficiaryCategoryEn: schemeBenCatEn.trim() || undefined,
      summary: schemeSummary.trim(),
      summaryEn: schemeSummaryEn.trim(),
      eligibility: schemeEligibility.trim() || undefined,
      eligibilityEn: schemeEligibilityEn.trim() || undefined,
      documentsRequired: schemeDocs.trim() || undefined,
      documentsRequiredEn: schemeDocsEn.trim() || undefined,
      benefits: schemeBenefits.trim() || undefined,
      benefitsEn: schemeBenefitsEn.trim() || undefined,
      officialPortalUrl: portalTrimmed || (editingSchemeId ? '' : undefined),
      coverImageUrl: resolvedCoverUrl,
      displayOrder: Number(schemeDisplayOrder) || 0,
      published: schemePublished,
      featured: schemeFeatured,
    };

    setIsSavingScheme(true);
    try {
      if (editingSchemeId) {
        const res = await updateGovernmentScheme(editingSchemeId, payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'शासकीय योजना यशस्वीरित्या अद्ययावत केली!' : 'Government scheme updated successfully!');
          resetSchemeForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update government scheme.'), 'error');
        }
      } else {
        const res = await addGovernmentScheme(payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'नवीन शासकीय योजना यशस्वीरित्या जोडली!' : 'Government scheme added successfully!');
          resetSchemeForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'जतन करण्यात त्रुटी आली.' : 'Failed to save government scheme.'), 'error');
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'), 'error');
    } finally {
      setIsSavingScheme(false);
    }
  };

  const handleSchemeCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingSchemeCover(true);
    try {
      const res = await ApiClient.uploadImage(file, () => {}, 'schemes');
      setSchemeCoverUrl(res.url);
      showToast(lang === 'mr' ? 'कव्हर फोटो यशस्वीरित्या अपलोड झाला!' : 'Cover photo uploaded successfully!');
    } catch (err: unknown) {
      showToast(formatUploadErrorMessage(err, lang), 'error');
    } finally {
      setIsUploadingSchemeCover(false);
      e.target.value = '';
    }
  };

  const handleTogglePublish = async (s: GovernmentSchemeItem) => {
    const isPublished = s.published !== false;
    setIsTogglingPublishSchemeId(s.id);
    try {
      const res = await updateGovernmentScheme(s.id, { published: !isPublished });
      if (res.success) {
        showToast(
          isPublished
            ? lang === 'mr' ? 'योजना लपवली.' : 'Scheme hidden.'
            : lang === 'mr' ? 'योजना प्रकाशित केली!' : 'Scheme published!'
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'स्थिती बदलण्यात त्रुटी आली.' : 'Failed to update status.'));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      showToast(msg || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
    } finally {
      setIsTogglingPublishSchemeId(null);
    }
  };

  const handleDeleteScheme = async (s: GovernmentSchemeItem) => {
    const ok = await confirmDelete(s.title, lang);
    if (!ok) return;

    setIsDeletingSchemeId(s.id);
    try {
      const res = await deleteGovernmentScheme(s.id);
      if (res.success) {
        showToast(lang === 'mr' ? 'शासकीय योजना यशस्वीरित्या हटवली.' : 'Government scheme deleted successfully.');
      } else {
        showToast(res.error || (lang === 'mr' ? 'योजना हटवण्यात त्रुटी आली.' : 'Failed to delete scheme.'));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      showToast(msg || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
    } finally {
      setIsDeletingSchemeId(null);
    }
  };

  useRegisterWorkspaceDirty('schemes', 'form', () =>
    isSchemeDirty() ||
    (!editingSchemeId &&
      Boolean(
        schemeTitle.trim() ||
          schemeSummary.trim() ||
          schemeDept.trim() ||
          schemePortalUrl.trim() ||
          schemeCoverUrl.trim()
      ))
  );

  return (
    <div className="space-y-6">
      <SchemesForm
        lang={lang}
        editingSchemeId={editingSchemeId}
        onCancelEdit={handleCancelEditScheme}
        onSubmit={handleSaveScheme}
        isSavingScheme={isSavingScheme}
        fieldErrors={schemeErrors}
        schemeTitle={schemeTitle}
        setSchemeTitle={(v) => {
          setSchemeTitle(v);
          if (schemeErrors.title) setSchemeErrors((p) => ({ ...p, title: undefined }));
        }}
        schemeTitleEn={schemeTitleEn} setSchemeTitleEn={setSchemeTitleEn}
        schemeDept={schemeDept} setSchemeDept={setSchemeDept}
        schemeDeptEn={schemeDeptEn} setSchemeDeptEn={setSchemeDeptEn}
        schemeBenCat={schemeBenCat} setSchemeBenCat={setSchemeBenCat}
        schemeBenCatEn={schemeBenCatEn} setSchemeBenCatEn={setSchemeBenCatEn}
        schemePortalUrl={schemePortalUrl}
        setSchemePortalUrl={(v) => {
          setSchemePortalUrl(v);
          if (schemeErrors.portalUrl) setSchemeErrors((p) => ({ ...p, portalUrl: undefined }));
        }}
        schemeDisplayOrder={schemeDisplayOrder}
        setSchemeDisplayOrder={(v) => {
          setSchemeDisplayOrder(v);
          if (schemeErrors.displayOrder) setSchemeErrors((p) => ({ ...p, displayOrder: undefined }));
        }}
        schemeCoverUrl={schemeCoverUrl}
        setSchemeCoverUrl={(v) => {
          handleSchemeCoverUrlChange(v);
          if (schemeErrors.coverUrl) setSchemeErrors((p) => ({ ...p, coverUrl: undefined }));
        }}
        onClearCover={handleClearSchemeCover}
        isUploadingSchemeCover={isUploadingSchemeCover} onSchemeCoverUpload={handleSchemeCoverUpload}
        schemeSummary={schemeSummary}
        setSchemeSummary={(v) => {
          setSchemeSummary(v);
          if (schemeErrors.summary) setSchemeErrors((p) => ({ ...p, summary: undefined }));
        }}
        schemeSummaryEn={schemeSummaryEn} setSchemeSummaryEn={setSchemeSummaryEn}
        schemeEligibility={schemeEligibility} setSchemeEligibility={setSchemeEligibility}
        schemeEligibilityEn={schemeEligibilityEn} setSchemeEligibilityEn={setSchemeEligibilityEn}
        schemeBenefits={schemeBenefits} setSchemeBenefits={setSchemeBenefits}
        schemeBenefitsEn={schemeBenefitsEn} setSchemeBenefitsEn={setSchemeBenefitsEn}
        schemeDocs={schemeDocs} setSchemeDocs={setSchemeDocs}
        schemeDocsEn={schemeDocsEn} setSchemeDocsEn={setSchemeDocsEn}
        schemePublished={schemePublished} setSchemePublished={setSchemePublished}
        schemeFeatured={schemeFeatured} setSchemeFeatured={setSchemeFeatured}
      />

      <SchemesList
        lang={lang}
        schemes={state.governmentSchemes}
        isTogglingPublishSchemeId={isTogglingPublishSchemeId}
        isDeletingSchemeId={isDeletingSchemeId}
        onTogglePublish={handleTogglePublish}
        onEdit={startEditScheme}
        onDelete={handleDeleteScheme}
      />
    </div>
  );
};
