 import React from 'react';
import { Landmark, Loader2, Upload } from 'lucide-react';
import { SchemesBilingualContent } from './SchemesBilingualContent';
import { AdminFormActions } from '../shared/AdminFormActions';
import { BilingualTextField } from '../shared/BilingualTextField';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap } from '../../utils/adminValidation';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface SchemesFormProps {
  lang: 'mr' | 'en';
  editingSchemeId: string | null;
  onCancelEdit: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSavingScheme: boolean;
  fieldErrors?: FieldErrorMap<'title' | 'summary' | 'portalUrl' | 'coverUrl' | 'displayOrder'>;
  schemeTitle: string;
  setSchemeTitle: (val: string) => void;
  schemeTitleEn: string;
  setSchemeTitleEn: (val: string) => void;
  schemeDept: string;
  setSchemeDept: (val: string) => void;
  schemeDeptEn: string;
  setSchemeDeptEn: (val: string) => void;
  schemeBenCat: string;
  setSchemeBenCat: (val: string) => void;
  schemeBenCatEn: string;
  setSchemeBenCatEn: (val: string) => void;
  schemePortalUrl: string;
  setSchemePortalUrl: (val: string) => void;
  schemeDisplayOrder: number;
  setSchemeDisplayOrder: (val: number) => void;
  schemeCoverUrl: string;
  setSchemeCoverUrl: (val: string) => void;
  onClearCover?: () => void;
  isUploadingSchemeCover: boolean;
  onSchemeCoverUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  schemeSummary: string;
  setSchemeSummary: (val: string) => void;
  schemeSummaryEn: string;
  setSchemeSummaryEn: (val: string) => void;
  schemeEligibility: string;
  setSchemeEligibility: (val: string) => void;
  schemeEligibilityEn: string;
  setSchemeEligibilityEn: (val: string) => void;
  schemeBenefits: string;
  setSchemeBenefits: (val: string) => void;
  schemeBenefitsEn: string;
  setSchemeBenefitsEn: (val: string) => void;
  schemeDocs: string;
  setSchemeDocs: (val: string) => void;
  schemeDocsEn: string;
  setSchemeDocsEn: (val: string) => void;
  schemePublished: boolean;
  setSchemePublished: (val: boolean) => void;
  schemeFeatured: boolean;
  setSchemeFeatured: (val: boolean) => void;
}

export const SchemesForm: React.FC<SchemesFormProps> = ({
  lang,
  editingSchemeId,
  onCancelEdit,
  onSubmit,
  isSavingScheme,
  fieldErrors,
  schemeTitle,
  setSchemeTitle,
  schemeTitleEn,
  setSchemeTitleEn,
  schemeDept,
  setSchemeDept,
  schemeDeptEn,
  setSchemeDeptEn,
  schemeBenCat,
  setSchemeBenCat,
  schemeBenCatEn,
  setSchemeBenCatEn,
  schemePortalUrl,
  setSchemePortalUrl,
  schemeDisplayOrder,
  setSchemeDisplayOrder,
  schemeCoverUrl,
  setSchemeCoverUrl,
  onClearCover,
  isUploadingSchemeCover,
  onSchemeCoverUpload,
  schemeSummary,
  setSchemeSummary,
  schemeSummaryEn,
  setSchemeSummaryEn,
  schemeEligibility,
  setSchemeEligibility,
  schemeEligibilityEn,
  setSchemeEligibilityEn,
  schemeBenefits,
  setSchemeBenefits,
  schemeBenefitsEn,
  setSchemeBenefitsEn,
  schemeDocs,
  setSchemeDocs,
  schemeDocsEn,
  setSchemeDocsEn,
  schemePublished,
  setSchemePublished,
  schemeFeatured,
  setSchemeFeatured,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A] flex items-center gap-2">
          <Landmark className="w-5 h-5 text-[#B58A4A]" />
          <span>
            {editingSchemeId
              ? lang === 'mr'
                ? 'शासकीय योजना संपादित करा (Edit Government Scheme)'
                : 'Edit Government Welfare Scheme'
              : lang === 'mr'
              ? 'नवीन शासकीय कल्याणकारी योजना जोडा'
              : 'Add New Government Welfare Scheme'}
          </span>
        </h2>
        {editingSchemeId && (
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
        {/* Bilingual Scheme Title */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'योजनेचे नाव (मराठी) *' : 'Scheme Name (Marathi) *'}
          labelEn={lang === 'mr' ? 'योजनेचे नाव (इंग्रजी / English)' : 'Scheme Name (English)'}
          valueMr={schemeTitle}
          onChangeMr={setSchemeTitle}
          valueEn={schemeTitleEn}
          onChangeEn={setSchemeTitleEn}
          placeholderMr="उदा. संजय गांधी निराधार अनुदान योजना"
          placeholderEn="e.g. Sanjay Gandhi Niradhar Yojana"
          errorMr={fieldErrors?.title}
          requiredMr
        />

        {/* Bilingual Department */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'संबंधित विभाग (मराठी)' : 'Department (Marathi)'}
          labelEn={lang === 'mr' ? 'संबंधित विभाग (इंग्रजी)' : 'Department (English)'}
          valueMr={schemeDept}
          onChangeMr={setSchemeDept}
          valueEn={schemeDeptEn}
          onChangeEn={setSchemeDeptEn}
          placeholderMr="उदा. सामाजिक न्याय व विशेष सहाय्य विभाग"
          placeholderEn="e.g. Social Justice & Special Assistance Dept"
        />

        {/* Bilingual Beneficiary Category */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'लाभार्थी प्रवर्ग (मराठी)' : 'Beneficiary Category (Marathi)'}
          labelEn={lang === 'mr' ? 'लाभार्थी प्रवर्ग (इंग्रजी)' : 'Beneficiary Category (English)'}
          valueMr={schemeBenCat}
          onChangeMr={setSchemeBenCat}
          valueEn={schemeBenCatEn}
          onChangeEn={setSchemeBenCatEn}
          placeholderMr="उदा. निराधार, वृद्ध, दिव्यांग व्यक्ती"
          placeholderEn="e.g. Destitute, Elderly, Differently-abled"
        />

        {/* Official Portal URL, Display Order & Cover Image */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'अधिकृत पोर्टल लिंक (HTTPS URL)' : 'Official Portal URL (HTTPS)'}
            </label>
            <input
              type="url"
              value={schemePortalUrl}
              aria-invalid={Boolean(fieldErrors?.portalUrl)}
              onChange={(e) => setSchemePortalUrl(e.target.value)}
              placeholder="https://sjsa.maharashtra.gov.in"
              className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:outline-none ${
                fieldErrors?.portalUrl ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={fieldErrors?.portalUrl} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'क्रम (Display Order)' : 'Display Order'}
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={schemeDisplayOrder}
              aria-invalid={Boolean(fieldErrors?.displayOrder)}
              onChange={(e) => setSchemeDisplayOrder(parseInt(e.target.value, 10) || 0)}
              placeholder="0"
              className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:outline-none ${
                fieldErrors?.displayOrder ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={fieldErrors?.displayOrder} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'कव्हर फोटो (Upload or URL)' : 'Cover Image (Upload or URL)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={schemeCoverUrl}
                aria-invalid={Boolean(fieldErrors?.coverUrl)}
                onChange={(e) => setSchemeCoverUrl(e.target.value)}
                placeholder={lang === 'mr' ? 'https://... किंवा अपलोड केलेली लिंक' : 'https://... or uploaded image path'}
                className={`flex-1 min-w-0 px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:outline-none ${
                  fieldErrors?.coverUrl ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
                }`}
              />
              <label
                className={`px-3 py-2.5 rounded-xl border border-[#D8CEBE] bg-[#FAF8F3] hover:bg-[#EAE4D9] text-[#244A3A] cursor-pointer flex items-center gap-1 shrink-0 ${
                  isUploadingSchemeCover ? 'opacity-50 pointer-events-none' : ''
                }`}
                title={lang === 'mr' ? 'फोटो अपलोड करा' : 'Upload photo'}
              >
                {isUploadingSchemeCover ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#244A3A]" />
                ) : (
                  <Upload className="w-4 h-4 text-[#244A3A]" />
                )}
                <span className="text-xs font-semibold hidden md:inline">
                  {lang === 'mr' ? 'अपलोड' : 'Upload'}
                </span>
                <input
                  type="file"
                  accept={IMAGE_INPUT_ACCEPT}
                  onChange={onSchemeCoverUpload}
                  className="hidden"
                />
              </label>
            </div>
            <InlineFieldError message={fieldErrors?.coverUrl} />
            {schemeCoverUrl && (
              <div className="mt-2 flex items-center gap-2">
                <img
                  src={resolveMediaUrl(schemeCoverUrl)}
                  alt="Cover Preview"
                  className="w-12 h-10 object-cover rounded border border-[#D8CEBE]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (onClearCover) {
                      onClearCover();
                    } else {
                      setSchemeCoverUrl('');
                    }
                  }}
                  className="text-[11px] text-[#8F3426] underline hover:no-underline cursor-pointer"
                >
                  {lang === 'mr' ? 'हटवा' : 'Clear'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bilingual Content (Summary, Eligibility, Benefits, Docs) */}
        <SchemesBilingualContent
          lang={lang}
          summaryError={fieldErrors?.summary}
          schemeSummary={schemeSummary}
          setSchemeSummary={setSchemeSummary}
          schemeSummaryEn={schemeSummaryEn}
          setSchemeSummaryEn={setSchemeSummaryEn}
          schemeEligibility={schemeEligibility}
          setSchemeEligibility={setSchemeEligibility}
          schemeEligibilityEn={schemeEligibilityEn}
          setSchemeEligibilityEn={setSchemeEligibilityEn}
          schemeBenefits={schemeBenefits}
          setSchemeBenefits={setSchemeBenefits}
          schemeBenefitsEn={schemeBenefitsEn}
          setSchemeBenefitsEn={setSchemeBenefitsEn}
          schemeDocs={schemeDocs}
          setSchemeDocs={setSchemeDocs}
          schemeDocsEn={schemeDocsEn}
          setSchemeDocsEn={setSchemeDocsEn}
        />

        {/* Checkboxes: Published & Featured */}
        <div className="flex flex-wrap items-center gap-6 pt-1">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="schemePublishedCheck"
              checked={schemePublished}
              onChange={(e) => setSchemePublished(e.target.checked)}
              className="rounded border-[#D8CEBE] text-[#244A3A] focus:ring-[#244A3A] w-4 h-4"
            />
            <label htmlFor="schemePublishedCheck" className="text-xs font-bold text-[#244A3A] cursor-pointer">
              {lang === 'mr' ? 'वेबसाइटवर प्रकाशित करा (Publish immediately)' : 'Publish immediately on website'}
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="schemeFeaturedCheck"
              checked={schemeFeatured}
              onChange={(e) => setSchemeFeatured(e.target.checked)}
              className="rounded border-[#D8CEBE] text-[#244A3A] focus:ring-[#244A3A] w-4 h-4"
            />
            <label htmlFor="schemeFeaturedCheck" className="text-xs font-bold text-[#244A3A] cursor-pointer">
              {lang === 'mr'
                ? "योजना पृष्ठावर प्रथम व विशेष बिल्ल्यासह दाखवा (Priority & 'Special' badge on Schemes page)"
                : "Priority & 'Special' badge on Schemes page"}
            </label>
          </div>
        </div>

        <AdminFormActions
          isSaving={isSavingScheme}
          isEditing={Boolean(editingSchemeId)}
          lang={lang}
        />
      </form>
    </div>
  );
};
