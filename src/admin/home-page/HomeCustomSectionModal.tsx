import React from 'react';
import { PageSectionItem } from '../../types';
import { X, Loader2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap } from '../../utils/adminValidation';

export interface HomeCustomSectionModalProps {
  lang: 'mr' | 'en';
  isCustomModalOpen: boolean;
  setIsCustomModalOpen: (open: boolean) => void;
  editingCustomSection: PageSectionItem | null;
  customTitleMr: string;
  setCustomTitleMr: (v: string) => void;
  customTitleEn: string;
  setCustomTitleEn: (v: string) => void;
  customSubtitleMr: string;
  setCustomSubtitleMr: (v: string) => void;
  customSubtitleEn: string;
  setCustomSubtitleEn: (v: string) => void;
  customContentMr: string;
  setCustomContentMr: (v: string) => void;
  customContentEn: string;
  setCustomContentEn: (v: string) => void;
  customOrder: number;
  setCustomOrder: (v: number) => void;
  customPublished: boolean;
  setCustomPublished: (v: boolean) => void;
  isSavingCustom: boolean;
  handleSaveCustomSection: (e: React.FormEvent) => void;
  fieldErrors?: FieldErrorMap<'titleMr' | 'contentMr' | 'imageUrl' | 'order'>;
}

export const HomeCustomSectionModal: React.FC<HomeCustomSectionModalProps> = ({
  lang,
  isCustomModalOpen,
  setIsCustomModalOpen,
  editingCustomSection,
  customTitleMr,
  setCustomTitleMr,
  customTitleEn,
  setCustomTitleEn,
  customSubtitleMr,
  setCustomSubtitleMr,
  customSubtitleEn,
  setCustomSubtitleEn,
  customContentMr,
  setCustomContentMr,
  customContentEn,
  setCustomContentEn,
  customOrder,
  setCustomOrder,
  customPublished,
  setCustomPublished,
  isSavingCustom,
  handleSaveCustomSection,
  fieldErrors,
}) => {
  if (!isCustomModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={() => setIsCustomModalOpen(false)}
    >
      <div
        className="bg-white border border-[#D8CEBE] rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#244A3A] text-white flex items-center justify-between shrink-0">
          <h3 className="text-sm font-bold font-serif">
            {editingCustomSection
              ? lang === 'mr'
                ? 'विभाग संपादित करा'
                : 'Edit Custom Section'
              : lang === 'mr'
                ? 'नवीन मुख्यपृष्ठ विभाग जोडा'
                : 'Add New Homepage Section'}
          </h3>
          <button
            type="button"
            onClick={() => setIsCustomModalOpen(false)}
            className="text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSaveCustomSection} className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'शीर्षक (मराठी) *' : 'Title (Marathi) *'}
              </label>
              <input
                type="text"
                value={customTitleMr}
                aria-invalid={Boolean(fieldErrors?.titleMr)}
                onChange={(e) => setCustomTitleMr(e.target.value)}
                className={`w-full px-3 py-2 text-xs bg-[#FAF8F3] border rounded-xl focus:bg-white ${
                  fieldErrors?.titleMr ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
                }`}
                required
              />
              <InlineFieldError message={fieldErrors?.titleMr} />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'शीर्षक (English)' : 'Title (English)'}
              </label>
              <input
                type="text"
                value={customTitleEn}
                onChange={(e) => setCustomTitleEn(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'उपशीर्षक (मराठी)' : 'Subtitle (Marathi)'}
              </label>
              <input
                type="text"
                value={customSubtitleMr}
                onChange={(e) => setCustomSubtitleMr(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'उपशीर्षक (English)' : 'Subtitle (English)'}
              </label>
              <input
                type="text"
                value={customSubtitleEn}
                onChange={(e) => setCustomSubtitleEn(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'मजकूर (मराठी) *' : 'Content (Marathi) *'}
            </label>
            <textarea
              rows={3}
              value={customContentMr}
              aria-invalid={Boolean(fieldErrors?.contentMr)}
              onChange={(e) => setCustomContentMr(e.target.value)}
              className={`w-full px-3 py-2 text-xs bg-[#FAF8F3] border rounded-xl focus:bg-white ${
                fieldErrors?.contentMr ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
              }`}
              required
            />
            <InlineFieldError message={fieldErrors?.contentMr} />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'मजकूर (English)' : 'Content (English)'}
            </label>
            <textarea
              rows={3}
              value={customContentEn}
              onChange={(e) => setCustomContentEn(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white"
            />
            <EnglishOptionalHelp />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'क्रमवारी क्रमांक (Display Order)' : 'Display Order'}
              </label>
              <input
                type="number"
                min="0"
                value={customOrder}
                aria-invalid={Boolean(fieldErrors?.order)}
                onChange={(e) => setCustomOrder(parseInt(e.target.value, 10) || 0)}
                className={`w-full px-3 py-2 text-xs bg-[#FAF8F3] border rounded-xl focus:bg-white ${
                  fieldErrors?.order ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
                }`}
              />
              <InlineFieldError message={fieldErrors?.order} />
            </div>
            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#244A3A]">
                <input
                  type="checkbox"
                  checked={customPublished}
                  onChange={(e) => setCustomPublished(e.target.checked)}
                  className="rounded text-[#244A3A]"
                />
                <span>{lang === 'mr' ? 'प्रकाशित' : 'Published'}</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCustomModalOpen(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
            >
              {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSavingCustom}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingCustom ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" /> : null}
              <span>{lang === 'mr' ? 'जतन करा' : 'Save'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
