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

interface SchemesTabProps {
  lang: 'mr' | 'en';
  showToast: (message: string) => void;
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
  const [schemeDisplayOrder, setSchemeDisplayOrder] = useState<number>(0);
  const [isUploadingSchemeCover, setIsUploadingSchemeCover] = useState<boolean>(false);
  const [schemePublished, setSchemePublished] = useState(true);
  const [schemeFeatured, setSchemeFeatured] = useState(false);
  const [isSavingScheme, setIsSavingScheme] = useState(false);
  const [isDeletingSchemeId, setIsDeletingSchemeId] = useState<string | null>(null);
  const [isTogglingPublishSchemeId, setIsTogglingPublishSchemeId] = useState<string | null>(null);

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
    setSchemeDisplayOrder(0);
    setSchemePublished(true);
    setSchemeFeatured(false);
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

  const handleSaveScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingScheme) return;

    if (!schemeTitle.trim()) {
      showToast(lang === 'mr' ? 'कृपया शासकीय योजनेचे नाव प्रविष्ट करा.' : 'Please enter scheme title.');
      return;
    }
    if (!schemeSummary.trim()) {
      showToast(lang === 'mr' ? 'कृपया योजनेची संक्षिप्त माहिती प्रविष्ट करा.' : 'Please enter scheme summary.');
      return;
    }

    if (schemePortalUrl.trim() && !schemePortalUrl.trim().startsWith('https://')) {
      showToast(lang === 'mr' ? 'अधिकृत पोर्टलसाठी सुरक्षित HTTPS लिंक आवश्यक आहे.' : 'HTTPS URL is required for official portal.');
      return;
    }

    const existing = editingSchemeId ? state.governmentSchemes.find((s) => s.id === editingSchemeId) : null;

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
      officialPortalUrl: schemePortalUrl.trim() || (existing?.officialPortalUrl ?? undefined),
      coverImageUrl: schemeCoverUrl.trim() || existing?.coverImageUrl || undefined,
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
          showToast(res.error || (lang === 'mr' ? 'अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update government scheme.'));
        }
      } else {
        const res = await addGovernmentScheme(payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'नवीन शासकीय योजना यशस्वीरित्या जोडली!' : 'Government scheme added successfully!');
          resetSchemeForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'जतन करण्यात त्रुटी आली.' : 'Failed to save government scheme.'));
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsSavingScheme(false);
    }
  };

  const handleSchemeCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingSchemeCover(true);
    try {
      const res = await ApiClient.uploadImage(file, undefined, 'schemes');
      setSchemeCoverUrl(res.url);
      showToast(lang === 'mr' ? 'कव्हर फोटो यशस्वीरित्या अपलोड झाला!' : 'Cover photo uploaded successfully!');
    } catch (err: unknown) {
      showToast(formatUploadErrorMessage(err, lang));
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
        schemeTitle={schemeTitle} setSchemeTitle={setSchemeTitle}
        schemeTitleEn={schemeTitleEn} setSchemeTitleEn={setSchemeTitleEn}
        schemeDept={schemeDept} setSchemeDept={setSchemeDept}
        schemeDeptEn={schemeDeptEn} setSchemeDeptEn={setSchemeDeptEn}
        schemeBenCat={schemeBenCat} setSchemeBenCat={setSchemeBenCat}
        schemeBenCatEn={schemeBenCatEn} setSchemeBenCatEn={setSchemeBenCatEn}
        schemePortalUrl={schemePortalUrl} setSchemePortalUrl={setSchemePortalUrl}
        schemeDisplayOrder={schemeDisplayOrder} setSchemeDisplayOrder={setSchemeDisplayOrder}
        schemeCoverUrl={schemeCoverUrl} setSchemeCoverUrl={setSchemeCoverUrl}
        isUploadingSchemeCover={isUploadingSchemeCover} onSchemeCoverUpload={handleSchemeCoverUpload}
        schemeSummary={schemeSummary} setSchemeSummary={setSchemeSummary}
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
