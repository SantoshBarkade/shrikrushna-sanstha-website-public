import React from 'react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { InlineFieldError } from '../shared/InlineFieldError';

export interface SectionBilingualInputsProps {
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
  formImageAltMr: string;
  setFormImageAltMr: (v: string) => void;
  formImageAltEn: string;
  setFormImageAltEn: (v: string) => void;
  titleMrError?: string | null;
  contentMrError?: string | null;
}

export const SectionBilingualInputs: React.FC<SectionBilingualInputsProps> = ({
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
  formImageAltMr,
  setFormImageAltMr,
  formImageAltEn,
  setFormImageAltEn,
  titleMrError,
  contentMrError,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-4 p-4 rounded-xl border border-[#E2DACB] bg-[#FFFDF9]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#B58A4A] block border-b border-[#F2ECE1] pb-2">
          मराठी सामग्री (Marathi Content)
        </span>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">शीर्षक (Title MR) *</label>
          <input
            type="text"
            value={formTitleMr}
            aria-invalid={Boolean(titleMrError)}
            onChange={(e) => setFormTitleMr(e.target.value)}
            placeholder="मराठीत शीर्षक प्रविष्ट करा"
            className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-white border rounded-xl focus:outline-hidden ${
              titleMrError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
            }`}
          />
          <InlineFieldError message={titleMrError} />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">उपशीर्षक (Subtitle MR)</label>
          <input
            type="text"
            value={formSubtitleMr}
            onChange={(e) => setFormSubtitleMr(e.target.value)}
            placeholder="उदा. प्रस्तावना व पार्श्वभूमी"
            className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#D8CEBE] rounded-xl focus:outline-hidden focus:border-[#244A3A]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">मजकूर (Content MR) *</label>
          <textarea
            rows={6}
            value={formContentMr}
            aria-invalid={Boolean(contentMrError)}
            onChange={(e) => setFormContentMr(e.target.value)}
            placeholder="मराठीतील सविस्तर मजकूर..."
            className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-white border rounded-xl focus:outline-hidden leading-relaxed ${
              contentMrError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
            }`}
          />
          <InlineFieldError message={contentMrError} />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">प्रतिमा Alt मजकूर (Image Alt MR)</label>
          <input
            type="text"
            value={formImageAltMr}
            onChange={(e) => setFormImageAltMr(e.target.value)}
            placeholder="प्रतिमेचे वर्णन मराठीत"
            className="w-full px-3.5 py-2 text-xs bg-white border border-[#D8CEBE] rounded-xl focus:outline-hidden focus:border-[#244A3A]"
          />
        </div>
      </div>

      <div className="space-y-4 p-4 rounded-xl border border-[#E2DACB] bg-[#FFFDF9]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#244A3A] block border-b border-[#F2ECE1] pb-2">
          English Content (इंग्रजी सामग्री)
        </span>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">Title (EN) (ऐच्छिक / Optional)</label>
          <input
            type="text"
            value={formTitleEn}
            onChange={(e) => setFormTitleEn(e.target.value)}
            placeholder="Enter title in English"
            className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#D8CEBE] rounded-xl focus:outline-hidden focus:border-[#244A3A]"
          />
          <EnglishOptionalHelp />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">Subtitle (EN) (ऐच्छिक / Optional)</label>
          <input
            type="text"
            value={formSubtitleEn}
            onChange={(e) => setFormSubtitleEn(e.target.value)}
            placeholder="e.g. Introduction & Genesis"
            className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#D8CEBE] rounded-xl focus:outline-hidden focus:border-[#244A3A]"
          />
          <EnglishOptionalHelp />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">Content (EN) (ऐच्छिक / Optional)</label>
          <textarea
            rows={6}
            value={formContentEn}
            onChange={(e) => setFormContentEn(e.target.value)}
            placeholder="Enter detailed content in English..."
            className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#D8CEBE] rounded-xl focus:outline-hidden focus:border-[#244A3A] leading-relaxed"
          />
          <EnglishOptionalHelp />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">Image Alt Text (EN) (ऐच्छिक / Optional)</label>
          <input
            type="text"
            value={formImageAltEn}
            onChange={(e) => setFormImageAltEn(e.target.value)}
            placeholder="Image description in English"
            className="w-full px-3.5 py-2 text-xs bg-white border border-[#D8CEBE] rounded-xl focus:outline-hidden focus:border-[#244A3A]"
          />
          <EnglishOptionalHelp />
        </div>
      </div>
    </div>
  );
};
