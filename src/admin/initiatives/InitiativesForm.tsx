import React from 'react';
import { ReportItem, CategoryKey } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { CATEGORIES } from '../shared/categories';
import { InitiativesImageFields } from './InitiativesImageFields';
import { AdminFormActions } from '../shared/AdminFormActions';
import { BilingualTextField } from '../shared/BilingualTextField';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap } from '../../utils/adminValidation';

interface InitiativesFormProps {
  lang: 'mr' | 'en';
  reports: ReportItem[];
  editingInitId: string | null;
  onCancelEdit: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
  fieldErrors?: FieldErrorMap<'title' | 'summary' | 'coverUrl' | 'extraUrls' | 'displayOrder'>;
  initTitle: string;
  setInitTitle: (v: string) => void;
  initTitleEn: string;
  setInitTitleEn: (v: string) => void;
  initCategory: CategoryKey;
  setInitCategory: (v: CategoryKey) => void;
  initDate: string;
  setInitDate: (v: string) => void;
  initLocation: string;
  setInitLocation: (v: string) => void;
  initLocationEn: string;
  setInitLocationEn: (v: string) => void;
  initSummary: string;
  setInitSummary: (v: string) => void;
  initSummaryEn: string;
  setInitSummaryEn: (v: string) => void;
  initDesc: string;
  setInitDesc: (v: string) => void;
  initDescEn: string;
  setInitDescEn: (v: string) => void;
  initImageUrl: string;
  setInitImageUrl: (v: string) => void;
  onClearCover?: () => void;
  initExtraImages: string[];
  setInitExtraImages: React.Dispatch<React.SetStateAction<string[]>>;
  initExtraUrlInput: string;
  setInitExtraUrlInput: (v: string) => void;
  initTags: string;
  setInitTags: (v: string) => void;
  initDisplayOrder: number;
  setInitDisplayOrder: (v: number) => void;
  initPublished: boolean;
  setInitPublished: (v: boolean) => void;
  initFeatured: boolean;
  setInitFeatured: (v: boolean) => void;
  initRelatedReportId: string;
  setInitRelatedReportId: (v: string) => void;
  showToast?: (msg: string, variant?: 'success' | 'error') => void;
}

export const InitiativesForm: React.FC<InitiativesFormProps> = ({
  lang,
  reports,
  editingInitId,
  onCancelEdit,
  onSubmit,
  isSaving,
  fieldErrors,
  initTitle,
  setInitTitle,
  initTitleEn,
  setInitTitleEn,
  initCategory,
  setInitCategory,
  initDate,
  setInitDate,
  initLocation,
  setInitLocation,
  initLocationEn,
  setInitLocationEn,
  initSummary,
  setInitSummary,
  initSummaryEn,
  setInitSummaryEn,
  initDesc,
  setInitDesc,
  initDescEn,
  setInitDescEn,
  initImageUrl,
  setInitImageUrl,
  onClearCover,
  initExtraImages,
  setInitExtraImages,
  initExtraUrlInput,
  setInitExtraUrlInput,
  initTags,
  setInitTags,
  initDisplayOrder,
  setInitDisplayOrder,
  initPublished,
  setInitPublished,
  initFeatured,
  setInitFeatured,
  initRelatedReportId,
  setInitRelatedReportId,
  showToast,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
          {editingInitId
            ? lang === 'mr'
              ? 'उपक्रम संपादित करा (Edit Initiative)'
              : 'Edit Initiative'
            : lang === 'mr'
            ? 'नवीन उपक्रम जोडा'
            : 'Add New Initiative'}
        </h2>
        {editingInitId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-semibold text-[#8F3426] underline cursor-pointer"
          >
            {lang === 'mr' ? 'रद्द करा' : 'Cancel Edit'}
          </button>
        )}
      </div>

      <form noValidate onSubmit={onSubmit} className="space-y-4">
        {/* Bilingual Title Fields */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'उपक्रमाचे नाव (मराठी) *' : 'Initiative Title (Marathi) *'}
          labelEn={lang === 'mr' ? 'उपक्रमाचे नाव (इंग्रजी / English)' : 'Initiative Title (English)'}
          valueMr={initTitle}
          onChangeMr={setInitTitle}
          valueEn={initTitleEn}
          onChangeEn={setInitTitleEn}
          placeholderMr="उदा. मोफत आरोग्य व नेत्रतपासणी शिबीर"
          placeholderEn="e.g. Free Health & Eye Checkup Camp"
          errorMr={fieldErrors?.title}
          requiredMr
        />

        {/* Category & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'विभाग (Category) *' : 'Category *'}
            </label>
            <select
              value={initCategory}
              onChange={(e) => setInitCategory(e.target.value as CategoryKey)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getCategoryLabel(cat, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'दिनांक (Date)' : 'Date'}
            </label>
            <input
              type="text"
              value={initDate}
              onChange={(e) => setInitDate(e.target.value)}
              placeholder="उदा. २०२५-०३-०१ किंवा 2025-03-01"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
            />
          </div>
        </div>

        {/* Bilingual Locations */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'ठिकाण (मराठी)' : 'Location (Marathi)'}
          labelEn={lang === 'mr' ? 'ठिकाण (इंग्रजी)' : 'Location (English)'}
          valueMr={initLocation}
          onChangeMr={setInitLocation}
          valueEn={initLocationEn}
          onChangeEn={setInitLocationEn}
          placeholderMr="नादरपूर, ता. कन्नड"
          placeholderEn="Nadarpur, Tal. Kannad"
          inputClassName="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
        />

        {/* Cover Image + Multiple Images Upload */}
        <InitiativesImageFields
          lang={lang}
          initImageUrl={initImageUrl}
          setInitImageUrl={setInitImageUrl}
          onClearCover={onClearCover}
          coverFieldError={fieldErrors?.coverUrl}
          extraFieldError={fieldErrors?.extraUrls}
          initExtraImages={initExtraImages}
          setInitExtraImages={setInitExtraImages}
          initExtraUrlInput={initExtraUrlInput}
          setInitExtraUrlInput={setInitExtraUrlInput}
          showToast={showToast}
        />

        {/* Bilingual Summary Fields */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'संक्षिप्त माहिती (मराठी) *' : 'Short Summary (Marathi) *'}
          labelEn={lang === 'mr' ? 'संक्षिप्त माहिती (इंग्रजी)' : 'Short Summary (English)'}
          valueMr={initSummary}
          onChangeMr={setInitSummary}
          valueEn={initSummaryEn}
          onChangeEn={setInitSummaryEn}
          placeholderMr="उपक्रमाची मुख्य माहिती..."
          placeholderEn="Brief summary in English..."
          errorMr={fieldErrors?.summary}
          requiredMr
          multiline
          rows={2}
        />

        {/* Bilingual Full Description */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'सविस्तर वर्णन (मराठी)' : 'Full Description (Marathi)'}
          labelEn={lang === 'mr' ? 'सविस्तर वर्णन (इंग्रजी)' : 'Full Description (English)'}
          valueMr={initDesc}
          onChangeMr={setInitDesc}
          valueEn={initDescEn}
          onChangeEn={setInitDescEn}
          placeholderMr="सविस्तर माहिती, लाभार्थी, उद्दिष्टे..."
          placeholderEn="Detailed description, beneficiaries, objectives..."
          multiline
          rows={3}
        />

        {/* Related Report Relationship (FK to reports.id) */}
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">
            {lang === 'mr'
              ? 'संबंधित वार्षिक / आर्थिक अहवाल (Related Report / Audit)'
              : 'Related Report / Audit'}
          </label>
          <select
            value={initRelatedReportId}
            onChange={(e) => setInitRelatedReportId(e.target.value)}
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
          >
            <option value="">
              {lang === 'mr' ? '-- कोणताही अहवाल जोडलेला नाही (None) --' : '-- No Report Linked (None) --'}
            </option>
            {reports.map((r) => (
              <option key={r.id} value={r.id}>
                {lang === 'mr' ? r.title : (r.titleEn || r.title)} ({r.period})
              </option>
            ))}
          </select>
        </div>

        {/* Tags & Display Order Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr'
                ? 'टॅग्ज (स्वल्पविरामाने वेगळे करा / Comma-separated Tags)'
                : 'Tags (Comma-separated)'}
            </label>
            <input
              type="text"
              value={initTags}
              onChange={(e) => setInitTags(e.target.value)}
              placeholder="उदा. बाल विद्यालय, RTE, शिक्षण हक्क"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'प्रदर्शन क्रम (Display Order)' : 'Display Order'}
            </label>
            <input
              type="number"
              min="0"
              value={initDisplayOrder}
              aria-invalid={Boolean(fieldErrors?.displayOrder)}
              onChange={(e) => setInitDisplayOrder(parseInt(e.target.value, 10) || 0)}
              className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:outline-none ${
                fieldErrors?.displayOrder ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={fieldErrors?.displayOrder} />
          </div>
        </div>

        {/* Published & Featured Controls */}
        <div className="flex flex-wrap items-center gap-6 pt-1">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="initPublishedCheck"
              checked={initPublished}
              onChange={(e) => setInitPublished(e.target.checked)}
              className="rounded border-[#D8CEBE] text-[#244A3A] focus:ring-[#244A3A] w-4 h-4"
            />
            <label htmlFor="initPublishedCheck" className="text-xs font-bold text-[#244A3A] cursor-pointer">
              {lang === 'mr' ? 'वेबसाइटवर प्रकाशित करा (Publish immediately)' : 'Publish immediately on website'}
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="initFeaturedCheck"
              checked={initFeatured}
              onChange={(e) => setInitFeatured(e.target.checked)}
              className="rounded border-[#D8CEBE] text-[#244A3A] focus:ring-[#244A3A] w-4 h-4"
            />
            <label htmlFor="initFeaturedCheck" className="text-xs font-bold text-[#244A3A] cursor-pointer">
              {lang === 'mr'
                ? "उपक्रम पृष्ठावर 'प्रमुख उपक्रम' बिल्ला दाखवा (Show 'Featured' badge on Initiatives page)"
                : "Show 'Featured' badge on Initiatives page"}
            </label>
          </div>
        </div>

        <AdminFormActions
          isSaving={isSaving}
          isEditing={Boolean(editingInitId)}
          lang={lang}
        />
      </form>
    </div>
  );
};
