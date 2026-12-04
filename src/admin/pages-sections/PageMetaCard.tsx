import React from 'react';
import { ChevronDown, ChevronUp, Globe, Loader2, CheckCircle2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { InlineFieldError } from '../shared/InlineFieldError';

export interface PageMetaCardProps {
  lang: 'mr' | 'en';
  isPageMetaOpen: boolean;
  setIsPageMetaOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  pageTitleMr: string;
  setPageTitleMr: (v: string) => void;
  pageTitleError?: string | null;
  pageTitleEn: string;
  setPageTitleEn: (v: string) => void;
  pageMetaDescMr: string;
  setPageMetaDescMr: (v: string) => void;
  pageMetaDescEn: string;
  setPageMetaDescEn: (v: string) => void;
  isSavingPageMeta: boolean;
  handleSavePageMeta: (e: React.FormEvent) => void;
}

export const PageMetaCard: React.FC<PageMetaCardProps> = ({
  lang,
  isPageMetaOpen,
  setIsPageMetaOpen,
  pageTitleMr,
  setPageTitleMr,
  pageTitleError,
  pageTitleEn,
  setPageTitleEn,
  pageMetaDescMr,
  setPageMetaDescMr,
  pageMetaDescEn,
  setPageMetaDescEn,
  isSavingPageMeta,
  handleSavePageMeta,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-[#E2DACB] overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setIsPageMetaOpen((prev) => !prev)}
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#FAF8F3] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#FAF8F3] border border-[#E2DACB] flex items-center justify-center text-[#244A3A]">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-[#244A3A]">
              {lang === 'mr'
                ? 'पृष्ठ शीर्षक आणि एसईओ मेटा माहिती (Page Title & SEO)'
                : 'Page Title & SEO Meta Information'}
            </h3>
            <p className="text-[11px] text-[#55635B]">
              {lang === 'mr'
                ? 'या पृष्ठाचे ब्राउझर टॅब शीर्षक व शोध इंजिन वर्णन (Google SEO) अद्ययावत करा.'
                : 'Configure HTML browser title and search engine description for this page.'}
            </p>
          </div>
        </div>
        <div className="text-[#55635B]">
          {isPageMetaOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isPageMetaOpen && (
        <form noValidate onSubmit={handleSavePageMeta} className="px-6 pb-6 pt-2 border-t border-[#F2ECE1] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'पृष्ठ शीर्षक (मराठी) *' : 'Page Title (Marathi) *'}
              </label>
              <input
                type="text"
                value={pageTitleMr}
                aria-invalid={Boolean(pageTitleError)}
                onChange={(e) => setPageTitleMr(e.target.value)}
                placeholder="उदा. संस्थेविषयी | श्रीकृष्ण संस्था"
                className={`w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
                  pageTitleError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
                }`}
              />
              <InlineFieldError message={pageTitleError} />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'पृष्ठ शीर्षक (English)' : 'Page Title (English)'}
              </label>
              <input
                type="text"
                value={pageTitleEn}
                onChange={(e) => setPageTitleEn(e.target.value)}
                placeholder="e.g. About Us | Shrikrushna Sanstha"
                className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'मेटा वर्णन (मराठी SEO)' : 'Meta Description (Marathi SEO)'}
              </label>
              <textarea
                rows={2}
                value={pageMetaDescMr}
                onChange={(e) => setPageMetaDescMr(e.target.value)}
                placeholder="Google सर्च परिणामांमध्ये दिसणारा संक्षिप्त सारांश..."
                className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'मेटा वर्णन (English SEO)' : 'Meta Description (English SEO)'}
              </label>
              <textarea
                rows={2}
                value={pageMetaDescEn}
                onChange={(e) => setPageMetaDescEn(e.target.value)}
                placeholder="Brief summary appearing in search engine results..."
                className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isSavingPageMeta}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSavingPageMeta ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" />
                  <span>{lang === 'mr' ? 'जतन होत आहे…' : 'Saving…'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#B58A4A]" />
                  <span>{lang === 'mr' ? 'जतन करा' : 'Save'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
