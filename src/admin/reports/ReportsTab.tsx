import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { ApiClient } from '../../api';
import { ReportItem } from '../../types';
import { ReportsForm } from './ReportsForm';
import { ReportsList } from './ReportsList';
import { useConfirm } from '../shared/useConfirm';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateDateYmd,
  validateImageSourceUrl,
  validatePdfSourceUrl,
  validateRequiredText,
} from '../../utils/adminValidation';

interface ReportsTabProps {
  lang: 'mr' | 'en';
  showToast: (message: string, variant?: 'success' | 'error') => void;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({ lang, showToast }) => {
  const { confirmDelete, confirmDiscard } = useConfirm();
  const {
    state,
    addReportItem,
    updateReportItem,
    deleteReportItem,
  } = useSanstha();

  // --- REPORTS FORM STATE (Bilingual + PDF Upload + Server Mutations) ---
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const initialReportRef = useRef<{
    repTitle: string;
    repTitleEn: string;
    repPeriod: string;
    repPeriodEn: string;
    repCategory: string;
    repCategoryEn: string;
    repSummary: string;
    repSummaryEn: string;
    repDate: string;
    repFileSize: string;
    repCoverUrl: string;
    repPdfUrl: string;
    repPublished: boolean;
  } | null>(null);
  const [repTitle, setRepTitle] = useState('');
  const [repTitleEn, setRepTitleEn] = useState('');
  const [repPeriod, setRepPeriod] = useState('वर्ष २०२४-२५');
  const [repPeriodEn, setRepPeriodEn] = useState('Year 2024-25');
  const [repCategory, setRepCategory] = useState('वार्षिक अहवाल');
  const [repCategoryEn, setRepCategoryEn] = useState('Annual Report');
  const [repSummary, setRepSummary] = useState('');
  const [repSummaryEn, setRepSummaryEn] = useState('');
  const [repDate, setRepDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [repFileSize, setRepFileSize] = useState('PDF');
  const [repCoverUrl, setRepCoverUrl] = useState('');
  const [repPdfUrl, setRepPdfUrl] = useState('');
  const [repPublished, setRepPublished] = useState<boolean>(true);
  const [isSavingReport, setIsSavingReport] = useState<boolean>(false);
  const [isDeletingReportId, setIsDeletingReportId] = useState<string | null>(null);
  const [isTogglingPublishReportId, setIsTogglingPublishReportId] = useState<string | null>(null);
  const [isUploadingPdf, setIsUploadingPdf] = useState<boolean>(false);
  const [pdfUploadProgress, setPdfUploadProgress] = useState<number>(0);
  // ADM-10: Reports Filter State (Year & Category)
  const [reportYearFilter, setReportYearFilter] = useState<string>('all');
  const [reportCategoryFilter, setReportCategoryFilter] = useState<string>('all');
  const [reportErrors, setReportErrors] = useState<
    FieldErrorMap<'title' | 'period' | 'date' | 'summary' | 'pdfUrl' | 'coverUrl'>
  >({});

  const resetReportForm = () => {
    setEditingReportId(null);
    initialReportRef.current = null;
    setRepTitle('');
    setRepTitleEn('');
    setRepPeriod('वर्ष २०२४-२५');
    setRepPeriodEn('Year 2024-25');
    setRepCategory('वार्षिक अहवाल');
    setRepCategoryEn('Annual Report');
    setRepSummary('');
    setRepSummaryEn('');
    setRepDate(new Date().toISOString().split('T')[0]);
    setRepFileSize('PDF');
    setRepCoverUrl('');
    setRepPdfUrl('');
    setRepPublished(true);
    setReportErrors({});
  };

  const startEditReport = async (r: ReportItem) => {
    if (editingReportId && editingReportId !== r.id && isReportDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    initialReportRef.current = {
      repTitle: r.title || '',
      repTitleEn: r.titleEn || '',
      repPeriod: r.period || 'वर्ष २०२४-२५',
      repPeriodEn: r.periodEn || 'Year 2024-25',
      repCategory: r.category || 'वार्षिक अहवाल',
      repCategoryEn: r.categoryEn || 'Annual Report',
      repSummary: r.summary || '',
      repSummaryEn: r.summaryEn || '',
      repDate: r.date || new Date().toISOString().split('T')[0],
      repFileSize: r.fileSize || 'PDF',
      repCoverUrl: r.coverImageUrl || '',
      repPdfUrl: r.pdfPlaceholderUrl === '#' ? '' : (r.pdfPlaceholderUrl || ''),
      repPublished: r.published !== false,
    };
    setEditingReportId(r.id);
    setRepTitle(r.title || '');
    setRepTitleEn(r.titleEn || '');
    setRepPeriod(r.period || 'वर्ष २०२४-२५');
    setRepPeriodEn(r.periodEn || 'Year 2024-25');
    setRepCategory(r.category || 'वार्षिक अहवाल');
    setRepCategoryEn(r.categoryEn || 'Annual Report');
    setRepSummary(r.summary || '');
    setRepSummaryEn(r.summaryEn || '');
    setRepDate(r.date || new Date().toISOString().split('T')[0]);
    setRepFileSize(r.fileSize || 'PDF');
    setRepCoverUrl(r.coverImageUrl || '');
    setRepPdfUrl(r.pdfPlaceholderUrl === '#' ? '' : r.pdfPlaceholderUrl);
    setRepPublished(r.published !== false);
    setReportErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isReportDirty = (): boolean => {
    if (!editingReportId || !initialReportRef.current) return false;
    const b = initialReportRef.current;
    return (
      repTitle !== b.repTitle ||
      repTitleEn !== b.repTitleEn ||
      repPeriod !== b.repPeriod ||
      repPeriodEn !== b.repPeriodEn ||
      repCategory !== b.repCategory ||
      repCategoryEn !== b.repCategoryEn ||
      repSummary !== b.repSummary ||
      repSummaryEn !== b.repSummaryEn ||
      repDate !== b.repDate ||
      repFileSize !== b.repFileSize ||
      repCoverUrl !== b.repCoverUrl ||
      repPdfUrl !== b.repPdfUrl ||
      repPublished !== b.repPublished
    );
  };

  const handleCancelEditReport = async () => {
    if (isReportDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    resetReportForm();
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      showToast(lang === 'mr' ? 'कृपया केवळ PDF फाइल निवडा.' : 'Please select a valid PDF file.', 'error');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      showToast(lang === 'mr' ? 'PDF फाइल आकार १५MB पेक्षा जास्त असू शकत नाही.' : 'PDF file size must not exceed 15MB.', 'error');
      return;
    }

    setIsUploadingPdf(true);
    setPdfUploadProgress(0);
    try {
      const res = await ApiClient.uploadImage(file, (progress) => {
        setPdfUploadProgress(progress);
      }, 'reports');

      setRepPdfUrl(res.url);
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setRepFileSize(`${sizeMb} MB PDF`);
      showToast(lang === 'mr' ? 'PDF दस्तऐवज यशस्वीरित्या अपलोड झाले!' : 'PDF document uploaded successfully!');
    } catch (err: unknown) {
      console.error('PDF upload error:', err);
      showToast(formatUploadErrorMessage(err, lang), 'error');
    } finally {
      setIsUploadingPdf(false);
      setPdfUploadProgress(0);
      if (e.target) e.target.value = '';
    }
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const pdfTrimmed = repPdfUrl.trim();
    const pdfCheckValue = pdfTrimmed === '#' ? '' : pdfTrimmed;

    const nextErrors: FieldErrorMap<'title' | 'period' | 'date' | 'summary' | 'pdfUrl' | 'coverUrl'> = {
      title: validateRequiredText(repTitle, lang, 'अहवाल शीर्षक (मराठी)', 'Report Title (Marathi)', 255) || undefined,
      period: validateRequiredText(repPeriod, lang, 'आर्थिक वर्ष / कालावधी (मराठी)', 'Period (Marathi)', 120) || undefined,
      date: validateDateYmd(repDate, lang, { required: false, labelMr: 'अहवाल तारीख', labelEn: 'Report Date' }) || undefined,
      summary: validateRequiredText(repSummary, lang, 'अहवाल गोषवारा (मराठी)', 'Report Summary (Marathi)') || undefined,
      pdfUrl:
        validatePdfSourceUrl(pdfCheckValue, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'PDF दस्तऐवज लिंक',
          labelEn: 'PDF Document URL',
        }) || undefined,
      coverUrl:
        validateImageSourceUrl(repCoverUrl, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'कव्हर फोटो लिंक',
          labelEn: 'Cover Photo URL',
        }) || undefined,
    };

    setReportErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr, 'error');
      return;
    }

    setIsSavingReport(true);
    const payload = {
      title: repTitle.trim(),
      titleEn: repTitleEn.trim(),
      period: repPeriod.trim(),
      periodEn: repPeriodEn.trim(),
      date: repDate.trim() || new Date().toISOString().split('T')[0],
      fileSize: repFileSize.trim() || 'PDF',
      category: repCategory.trim() || 'वार्षिक अहवाल',
      categoryEn: repCategoryEn.trim() || 'Annual Report',
      summary: repSummary.trim(),
      summaryEn: repSummaryEn.trim(),
      coverImageUrl: repCoverUrl.trim() || undefined,
      pdfPlaceholderUrl: repPdfUrl.trim() || '#',
      published: repPublished,
    };

    try {
      if (editingReportId) {
        const res = await updateReportItem(editingReportId, payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'अहवाल यशस्वीरित्या अद्ययावत केला!' : 'Report updated successfully!');
          resetReportForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'अहवाल अद्ययावत करणे अयशस्वी.' : 'Failed to update report.'));
        }
      } else {
        const res = await addReportItem(payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'नवीन अहवाल यशस्वीरित्या जोडला!' : 'Report added successfully!');
          resetReportForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'अहवाल जोडणे अयशस्वी.' : 'Failed to add report.'));
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleDeleteReport = async (id: string) => {
    const report = (state.reports || []).find((r) => r.id === id);
    const ok = await confirmDelete(report?.title, lang);
    if (!ok) return;

    setIsDeletingReportId(id);
    try {
      const res = await deleteReportItem(id);
      if (res.success) {
        showToast(lang === 'mr' ? 'अहवाल यशस्वीरित्या हटवला.' : 'Report deleted successfully.');
        if (editingReportId === id) resetReportForm();
      } else {
        showToast(res.error || (lang === 'mr' ? 'अहवाल हटवणे अयशस्वी.' : 'Failed to delete report.'));
      }
    } catch (err: any) {
      showToast(err?.message || 'Error deleting report');
    } finally {
      setIsDeletingReportId(null);
    }
  };

  const handleTogglePublishReport = async (report: ReportItem) => {
    setIsTogglingPublishReportId(report.id);
    try {
      const res = await updateReportItem(report.id, { published: !report.published });
      if (res.success) {
        showToast(
          !report.published
            ? (lang === 'mr' ? 'अहवाल प्रकाशित केला.' : 'Report published.')
            : (lang === 'mr' ? 'अहवाल अप्रकाशित केला.' : 'Report unpublished.')
        );
      } else {
        showToast(res.error || 'Failed to toggle status');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to toggle status');
    } finally {
      setIsTogglingPublishReportId(null);
    }
  };

  useRegisterWorkspaceDirty('reports', 'form', () =>
    isReportDirty() ||
    (!editingReportId &&
      Boolean(repTitle.trim() || repSummary.trim() || repPdfUrl.trim() || repCoverUrl.trim()))
  );

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
        <ReportsForm
          lang={lang}
          editingReportId={editingReportId}
          onCancelEdit={handleCancelEditReport}
          onSubmit={handleSaveReport}
          isSavingReport={isSavingReport}
          fieldErrors={reportErrors}
          repTitle={repTitle}
          setRepTitle={(v) => {
            setRepTitle(v);
            if (reportErrors.title) setReportErrors((p) => ({ ...p, title: undefined }));
          }}
          repTitleEn={repTitleEn}
          setRepTitleEn={setRepTitleEn}
          repPeriod={repPeriod}
          setRepPeriod={(v) => {
            setRepPeriod(v);
            if (reportErrors.period) setReportErrors((p) => ({ ...p, period: undefined }));
          }}
          repPeriodEn={repPeriodEn}
          setRepPeriodEn={setRepPeriodEn}
          repCategory={repCategory}
          setRepCategory={setRepCategory}
          repCategoryEn={repCategoryEn}
          setRepCategoryEn={setRepCategoryEn}
          repDate={repDate}
          setRepDate={(v) => {
            setRepDate(v);
            if (reportErrors.date) setReportErrors((p) => ({ ...p, date: undefined }));
          }}
          repFileSize={repFileSize}
          setRepFileSize={setRepFileSize}
          repSummary={repSummary}
          setRepSummary={(v) => {
            setRepSummary(v);
            if (reportErrors.summary) setReportErrors((p) => ({ ...p, summary: undefined }));
          }}
          repSummaryEn={repSummaryEn}
          setRepSummaryEn={setRepSummaryEn}
          repPdfUrl={repPdfUrl}
          setRepPdfUrl={(v) => {
            setRepPdfUrl(v);
            if (reportErrors.pdfUrl) setReportErrors((p) => ({ ...p, pdfUrl: undefined }));
          }}
          isUploadingPdf={isUploadingPdf}
          pdfUploadProgress={pdfUploadProgress}
          onPdfUpload={handlePdfUpload}
          repPublished={repPublished}
          setRepPublished={setRepPublished}
        />

        <ReportsList
          lang={lang}
          reports={state.reports}
          reportYearFilter={reportYearFilter}
          setReportYearFilter={setReportYearFilter}
          reportCategoryFilter={reportCategoryFilter}
          setReportCategoryFilter={setReportCategoryFilter}
          isTogglingPublishReportId={isTogglingPublishReportId}
          isDeletingReportId={isDeletingReportId}
          onTogglePublish={handleTogglePublishReport}
          onEdit={startEditReport}
          onDelete={handleDeleteReport}
        />
      </div>
    </div>
  );
};
