import React from 'react';
import { FileText, X, Upload, ExternalLink, Loader2 } from 'lucide-react';
import { AdminFormActions } from '../shared/AdminFormActions';
import { BilingualTextField, EnglishOptionalHelp } from '../shared/BilingualTextField';
import { PDF_INPUT_ACCEPT } from '../shared/constants';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap } from '../../utils/adminValidation';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface ReportsFormProps {
  lang: 'mr' | 'en';
  editingReportId: string | null;
  onCancelEdit: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSavingReport: boolean;
  fieldErrors?: FieldErrorMap<'title' | 'period' | 'date' | 'summary' | 'pdfUrl' | 'coverUrl'>;
  repTitle: string;
  setRepTitle: (val: string) => void;
  repTitleEn: string;
  setRepTitleEn: (val: string) => void;
  repPeriod: string;
  setRepPeriod: (val: string) => void;
  repPeriodEn: string;
  setRepPeriodEn: (val: string) => void;
  repCategory: string;
  setRepCategory: (val: string) => void;
  repCategoryEn: string;
  setRepCategoryEn: (val: string) => void;
  repDate: string;
  setRepDate: (val: string) => void;
  repFileSize: string;
  setRepFileSize: (val: string) => void;
  repSummary: string;
  setRepSummary: (val: string) => void;
  repSummaryEn: string;
  setRepSummaryEn: (val: string) => void;
  repPdfUrl: string;
  setRepPdfUrl: (val: string) => void;
  isUploadingPdf: boolean;
  pdfUploadProgress: number;
  onPdfUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  repPublished: boolean;
  setRepPublished: (val: boolean) => void;
}

export const ReportsForm: React.FC<ReportsFormProps> = ({
  lang,
  editingReportId,
  onCancelEdit,
  onSubmit,
  isSavingReport,
  fieldErrors,
  repTitle,
  setRepTitle,
  repTitleEn,
  setRepTitleEn,
  repPeriod,
  setRepPeriod,
  repPeriodEn,
  setRepPeriodEn,
  repCategory,
  setRepCategory,
  repCategoryEn,
  setRepCategoryEn,
  repDate,
  setRepDate,
  repFileSize,
  setRepFileSize,
  repSummary,
  setRepSummary,
  repSummaryEn,
  setRepSummaryEn,
  repPdfUrl,
  setRepPdfUrl,
  isUploadingPdf,
  pdfUploadProgress,
  onPdfUpload,
  repPublished,
  setRepPublished,
}) => {
  return (
    <>
      <div className="flex items-center justify-between border-b border-[#E2DACB]/60 pb-3">
        <h2 className="text-lg font-serif font-bold text-[#244A3A] flex items-center gap-2">
          <FileText className="w-5 h-5 text-[#B58A4A]" />
          <span>
            {editingReportId
              ? lang === 'mr'
                ? 'अहवाल संपादित करा (Edit Report)'
                : 'Edit Report'
              : lang === 'mr'
              ? 'नवीन अहवाल जोडा (Add Report)'
              : 'Add Report'}
          </span>
        </h2>
        {editingReportId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-semibold text-[#8F3426] hover:underline cursor-pointer flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'संपादन रद्द करा' : 'Cancel Edit'}</span>
          </button>
        )}
      </div>

      <form noValidate onSubmit={onSubmit} className="space-y-4">
        {/* Titles (MR & EN) */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'अहवाल शीर्षक (मराठी) *' : 'Report Title (Marathi) *'}
          labelEn={lang === 'mr' ? 'अहवाल शीर्षक (English)' : 'Report Title (English)'}
          valueMr={repTitle}
          onChangeMr={setRepTitle}
          valueEn={repTitleEn}
          onChangeEn={setRepTitleEn}
          placeholderMr="उदा. वार्षिक अहवाल २०२४-२५"
          placeholderEn="e.g. Annual Report 2024-25"
          errorMr={fieldErrors?.title}
          requiredMr
          inputClassName="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
        />

        {/* Period & Categories (MR & EN) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'आर्थिक वर्ष / कालावधी (मराठी) *' : 'Period (Marathi) *'}
            </label>
            <input
              type="text"
              required
              value={repPeriod}
              aria-invalid={Boolean(fieldErrors?.period)}
              onChange={(e) => setRepPeriod(e.target.value)}
              placeholder="वर्ष २०२४-२५"
              className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
                fieldErrors?.period ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={fieldErrors?.period} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'आर्थिक वर्ष / कालावधी (English)' : 'Period (English)'}
            </label>
            <input
              type="text"
              value={repPeriodEn}
              onChange={(e) => setRepPeriodEn(e.target.value)}
              placeholder="Year 2024-25"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'अहवाल श्रेणी (मराठी)' : 'Category (Marathi)'}
            </label>
            <input
              type="text"
              value={repCategory}
              onChange={(e) => setRepCategory(e.target.value)}
              placeholder="वार्षिक अहवाल"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'अहवाल श्रेणी (English)' : 'Category (English)'}
            </label>
            <input
              type="text"
              value={repCategoryEn}
              onChange={(e) => setRepCategoryEn(e.target.value)}
              placeholder="Annual Report"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
        </div>

        {/* Date & File Size / Label */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'अहवाल तारीख (Report Date)' : 'Report Date'}
            </label>
            <input
              type="date"
              value={repDate}
              aria-invalid={Boolean(fieldErrors?.date)}
              onChange={(e) => setRepDate(e.target.value)}
              className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
                fieldErrors?.date ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={fieldErrors?.date} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'फाईल साईझ / लेबल (File Size / Label)' : 'File Size / Label'}
            </label>
            <input
              type="text"
              value={repFileSize}
              onChange={(e) => setRepFileSize(e.target.value)}
              placeholder="PDF (2.4 MB)"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
        </div>

        {/* Summaries (MR & EN) */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'अहवाल गोषवारा (मराठी) *' : 'Report Summary (Marathi) *'}
          labelEn={lang === 'mr' ? 'अहवाल गोषवारा (English)' : 'Report Summary (English)'}
          valueMr={repSummary}
          onChangeMr={setRepSummary}
          valueEn={repSummaryEn}
          onChangeEn={setRepSummaryEn}
          placeholderMr="संस्थेच्या वर्षभरातील उपक्रम, शेती, शिक्षण व आरोग्य कामांचा सविस्तर आढावा..."
          placeholderEn="Detailed overview of agriculture, education, healthcare and community initiatives..."
          errorMr={fieldErrors?.summary}
          requiredMr
          multiline
          rows={3}
          inputClassName="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
        />

        {/* Secure PDF Upload & URL */}
        <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#D8CEBE] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-xs font-bold text-[#244A3A] flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-[#B58A4A]" />
              <span>{lang === 'mr' ? 'सुरक्षित पीडीएफ अपलोड (PDF Document - कमाल १५ MB)' : 'Secure PDF Upload (Max 15MB)'}</span>
            </label>
            {repPdfUrl && repPdfUrl !== '#' && (
              <div className="flex items-center gap-2">
                <a
                  href={resolveMediaUrl(repPdfUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#244A3A] font-semibold hover:underline bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200"
                >
                  <ExternalLink className="w-3 h-3 text-[#244A3A]" />
                  <span>{lang === 'mr' ? 'अपलोड केलेली PDF पाहा' : 'View Uploaded PDF'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setRepPdfUrl('')}
                  className="text-xs text-[#8F3426] hover:underline cursor-pointer"
                  title={lang === 'mr' ? 'हटवा' : 'Delete'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <input
              type="file"
              accept={PDF_INPUT_ACCEPT}
              disabled={isUploadingPdf}
              onChange={onPdfUpload}
              className="text-xs text-[#55635B] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#244A3A] file:text-white hover:file:bg-[#183328] file:cursor-pointer cursor-pointer"
            />
            {isUploadingPdf && (
              <div className="flex items-center gap-2 text-xs text-[#244A3A] font-medium">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{lang === 'mr' ? `अपलोड होत आहे... (${pdfUploadProgress}%)` : `Uploading... (${pdfUploadProgress}%)`}</span>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#E2DACB]">
            <label className="block text-[11px] font-semibold text-[#55635B] mb-1">
              {lang === 'mr' ? 'किंवा थेट सर्व्हर PDF लिंक (Manual / Server Link):' : 'Or direct PDF link (Manual / Server Link):'}
            </label>
            <input
              type="text"
              value={repPdfUrl}
              aria-invalid={Boolean(fieldErrors?.pdfUrl)}
              onChange={(e) => setRepPdfUrl(e.target.value)}
              placeholder="https://... किंवा /backend-php-mysql/uploads/reports/..."
              className={`w-full px-3 py-1.5 text-xs bg-white border rounded-lg focus:outline-hidden ${
                fieldErrors?.pdfUrl ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={fieldErrors?.pdfUrl} />
          </div>
        </div>




        {/* Published Checkbox Toggle */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="repPublishedCheckbox"
            checked={repPublished}
            onChange={(e) => setRepPublished(e.target.checked)}
            className="w-4 h-4 rounded text-[#244A3A] border-[#D8CEBE] focus:ring-[#244A3A] cursor-pointer"
          />
          <label htmlFor="repPublishedCheckbox" className="text-xs font-bold text-[#244A3A] cursor-pointer">
            {lang === 'mr' ? 'वेबसाइटवर प्रकाशित करा (Publish on Website)' : 'Publish on Website'}
          </label>
        </div>

        <AdminFormActions
          isSaving={isSavingReport}
          isEditing={Boolean(editingReportId)}
          lang={lang}
          submitButtonClassName="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60"
        />
      </form>
    </>
  );
};
