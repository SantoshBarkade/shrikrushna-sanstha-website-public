import React from 'react';
import { PageSectionItem } from '../../types';
import { SectionPresetPicker } from './SectionPresetPicker';
import { SectionBilingualInputs } from './SectionBilingualInputs';
import { FileText, X, Loader2, CheckCircle2, Upload } from 'lucide-react';
import { AdminFormActions } from '../shared/AdminFormActions';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap } from '../../utils/adminValidation';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface SectionFormModalProps {
  lang: 'mr' | 'en';
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  editingSection: PageSectionItem | null;
  isSaving: boolean;
  handleSaveSection: (e: React.FormEvent) => void;
  fieldErrors?: FieldErrorMap<'sectionKey' | 'titleMr' | 'contentMr' | 'imageUrl' | 'displayOrder'>;
  formPageSlug: string;
  setFormPageSlug: (v: string) => void;
  formSectionKey: string;
  setFormSectionKey: (v: string) => void;
  formTitleMr: string;
  setFormTitleMr: (v: string) => void;
  formTitleEn: string;
  setFormTitleEn: (v: string) => void;
  formSubtitleMr: string;
  setFormSubtitleMr: (v: string) => void;
  formSubtitleEn: string;
  setFormSubtitleEn: (v: string) => void;
  formContentMr: string;
  setFormContentMr: (v: string) => void;
  formContentEn: string;
  setFormContentEn: (v: string) => void;
  formImageUrl: string;
  setFormImageUrl: (v: string) => void;
  formImageAltMr: string;
  setFormImageAltMr: (v: string) => void;
  formImageAltEn: string;
  setFormImageAltEn: (v: string) => void;
  formDisplayOrder: number;
  setFormDisplayOrder: (v: number) => void;
  formIsPublished: boolean;
  setFormIsPublished: (v: boolean) => void;
  isUploadingImage: boolean;
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  currentSectionsLength: number;
}

export const SectionFormModal: React.FC<SectionFormModalProps> = ({
  lang,
  isModalOpen,
  setIsModalOpen,
  editingSection,
  isSaving,
  handleSaveSection,
  fieldErrors,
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
  isUploadingImage,
  handleImageUpload,
  currentSectionsLength,
}) => {
  if (!isModalOpen) return null;

  const handleSelectPreset = (p: {
    key: string;
    titleMr: string;
    titleEn: string;
    subtitleMr: string;
    subtitleEn: string;
    contentMr: string;
    contentEn: string;
    order: number;
  }) => {
    setFormSectionKey(p.key);
    setFormTitleMr(p.titleMr);
    setFormTitleEn(p.titleEn);
    setFormSubtitleMr(p.subtitleMr);
    setFormSubtitleEn(p.subtitleEn);
    setFormContentMr(p.contentMr);
    setFormContentEn(p.contentEn);
    setFormDisplayOrder(p.order);
  };

  const handleCustomSection = () => {
    setFormSectionKey(`${formPageSlug}_sec_${Date.now().toString(36)}`);
    setFormTitleMr('');
    setFormTitleEn('');
    setFormSubtitleMr('');
    setFormSubtitleEn('');
    setFormContentMr('');
    setFormContentEn('');
    setFormDisplayOrder(currentSectionsLength * 10 || 40);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={() => {
        if (!isSaving) setIsModalOpen(false);
      }}
    >
      <div
        className="bg-white border border-[#D8CEBE] rounded-2xl overflow-hidden max-w-4xl w-full shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#244A3A] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#B58A4A]" />
            <h3 className="font-serif font-bold text-base sm:text-lg">
              {editingSection
                ? lang === 'mr' ? 'विभाग माहिती संपादित करा' : 'Edit Page Section'
                : lang === 'mr' ? 'नवीन विभाग जोडा' : 'Add New Page Section'}
            </h3>
          </div>
          <button
            onClick={() => setIsModalOpen(false)}
            disabled={isSaving}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSaveSection} className="p-6 space-y-6 overflow-y-auto">
          <SectionPresetPicker
            lang={lang}
            formPageSlug={formPageSlug}
            editingSection={editingSection}
            formSectionKey={formSectionKey}
            onSelectPreset={handleSelectPreset}
            onCustomSection={handleCustomSection}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'पृष्ठ निवडा' : 'Page'} *
              </label>
              <select
                value={formPageSlug}
                onChange={(e) => setFormPageSlug(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#D8CEBE] rounded-xl focus:outline-hidden focus:border-[#244A3A]"
              >
                <option value="about">About (संस्थेविषयी)</option>
                <option value="privacy">Privacy (गोपनीयता धोरण)</option>
                <option value="work">Work (कार्यस्तंभ)</option>
                <option value="home">Home (मुख्यपृष्ठ)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'क्रम (Order)' : 'Display Order'}
              </label>
              <input
                type="number"
                value={formDisplayOrder}
                aria-invalid={Boolean(fieldErrors?.displayOrder)}
                onChange={(e) => setFormDisplayOrder(Number(e.target.value))}
                min={0}
                className={`w-full px-3 py-2 text-xs bg-white border rounded-xl focus:outline-hidden ${
                  fieldErrors?.displayOrder ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
                }`}
              />
              <InlineFieldError message={fieldErrors?.displayOrder} />
            </div>

            <div className="flex flex-col justify-end">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#244A3A] cursor-pointer py-2">
                <input
                  type="checkbox"
                  checked={formIsPublished}
                  onChange={(e) => setFormIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded-sm text-[#244A3A] accent-[#244A3A]"
                />
                <span>{lang === 'mr' ? 'प्रकाशित करा' : 'Published'}</span>
              </label>
            </div>

            <details className="sm:col-span-3 text-xs text-[#55635B] pt-1">
              <summary className="cursor-pointer font-medium text-[#244A3A] hover:underline">
                प्रगत (फक्त तंत्रज्ञांसाठी) / Advanced (for technicians)
              </summary>
              <div className="mt-2 max-w-sm">
                <label className="block text-xs font-bold text-[#244A3A] mb-1">
                  {lang === 'mr' ? 'विभाग ओळख (Section Key)' : 'Section Key'}
                </label>
                <input
                  type="text"
                  value={formSectionKey}
                  aria-invalid={Boolean(fieldErrors?.sectionKey)}
                  onChange={(e) => setFormSectionKey(e.target.value)}
                  placeholder="उदा. about_intro"
                  className={`w-full px-3 py-2 text-xs bg-white border rounded-xl font-mono focus:outline-hidden ${
                    fieldErrors?.sectionKey ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
                  }`}
                />
                <InlineFieldError message={fieldErrors?.sectionKey} />
              </div>
            </details>
          </div>

          <SectionBilingualInputs
            formTitleMr={formTitleMr}
            setFormTitleMr={setFormTitleMr}
            formTitleEn={formTitleEn}
            setFormTitleEn={setFormTitleEn}
            formSubtitleMr={formSubtitleMr}
            setFormSubtitleMr={setFormSubtitleMr}
            formSubtitleEn={formSubtitleEn}
            setFormSubtitleEn={setFormSubtitleEn}
            formContentMr={formContentMr}
            setFormContentMr={setFormContentMr}
            formContentEn={formContentEn}
            setFormContentEn={setFormContentEn}
            formImageAltMr={formImageAltMr}
            setFormImageAltMr={setFormImageAltMr}
            formImageAltEn={formImageAltEn}
            setFormImageAltEn={setFormImageAltEn}
            titleMrError={fieldErrors?.titleMr}
            contentMrError={fieldErrors?.contentMr}
          />

          {formPageSlug === 'about' && (formSectionKey === 'intro_genesis' || formSectionKey === 'about_intro') ? (
            <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] text-xs text-[#55635B] italic">
              {lang === 'mr'
                ? "या विभागाचा फोटो वरील 'फोटो' कार्डमधून बदला."
                : "Change this section's photo from the photo cards above."}
            </div>
          ) : (
            <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] space-y-3">
              <span className="text-xs font-bold text-[#244A3A] block">
                {lang === 'mr' ? 'प्रतिमा जोडणी (Image Attachment - पर्यायी)' : 'Image Attachment (Optional)'}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-8">
                  <input
                    type="text"
                    value={formImageUrl}
                    aria-invalid={Boolean(fieldErrors?.imageUrl)}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder={lang === 'mr' ? '/uploads/pages/... किंवा https://...' : '/uploads/pages/... or https://...'}
                    className={`w-full px-3.5 py-2 text-xs bg-white border rounded-xl focus:outline-hidden ${
                      fieldErrors?.imageUrl ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
                    }`}
                  />
                  <InlineFieldError message={fieldErrors?.imageUrl} />
                </div>
                <div className="sm:col-span-4 flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#F2ECE1] border border-[#D8CEBE] text-xs font-semibold text-[#244A3A] rounded-xl cursor-pointer transition-colors">
                    {isUploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{isUploadingImage ? 'अपलोड होत आहे...' : 'फाइल निवडा'}</span>
                    <input
                      type="file"
                      accept={IMAGE_INPUT_ACCEPT}
                      disabled={isUploadingImage}
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {formImageUrl && (
                    <button
                      type="button"
                      onClick={() => setFormImageUrl('')}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg text-xs"
                      title="प्रतिमा काढा"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              {formImageUrl && (
                <div className="pt-2 flex items-center gap-3">
                  <img
                    src={resolveMediaUrl(formImageUrl)}
                    alt="Preview"
                    className="w-16 h-16 object-cover rounded-xl border border-[#D8CEBE]"
                  />
                  <span className="text-[11px] text-[#55635B] truncate">{formImageUrl}</span>
                </div>
              )}
            </div>
          )}

          <AdminFormActions
            isSaving={isSaving}
            isEditing={Boolean(editingSection)}
            lang={lang}
            onCancel={() => setIsModalOpen(false)}
            savingTextMr="जतन करत आहे..."
            updateTextMr="विभाग जतन करा"
            updateTextEn="Save Section"
            saveTextMr="विभाग जतन करा"
            saveTextEn="Save Section"
            icon={<CheckCircle2 className="w-4 h-4 text-[#B58A4A]" />}
            className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2DACB]"
            cancelButtonClassName="px-5 py-2.5 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#55635B] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            submitButtonClassName="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          />
        </form>
      </div>
    </div>
  );
};
