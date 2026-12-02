import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { ChevronUp, ChevronDown, Loader2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

export interface HomeSeoSectionProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const HomeSeoSection: React.FC<HomeSeoSectionProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
}) => {
  const { state, updateSitePage } = useSanstha();

  const homePageMeta = useMemo(
    () => (state.sitePages || []).find((p) => p.slug === 'home'),
    [state.sitePages]
  );

  const [seoTitleMr, setSeoTitleMr] = useState('');
  const [seoTitleEn, setSeoTitleEn] = useState('');
  const [seoDescMr, setSeoDescMr] = useState('');
  const [seoDescEn, setSeoDescEn] = useState('');
  const [isSavingSeo, setIsSavingSeo] = useState(false);
  const baselineRef = useRef<{ titleMr: string; titleEn: string; descMr: string; descEn: string } | null>(null);

  useEffect(() => {
    const next = homePageMeta
      ? {
          titleMr: homePageMeta.titleMr || '',
          titleEn: homePageMeta.titleEn || '',
          descMr: homePageMeta.metaDescriptionMr || '',
          descEn: homePageMeta.metaDescriptionEn || '',
        }
      : {
          titleMr: 'श्रीकृष्ण संस्था',
          titleEn: 'Shrikrushna Sanstha',
          descMr: 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था नादरपूर अधिकृत मुख्यपृष्ठ.',
          descEn: 'Official homepage of Shrikrushna Sanskrutik va Gramin Vikas Sanstha Nadarpur.',
        };
    setSeoTitleMr(next.titleMr);
    setSeoTitleEn(next.titleEn);
    setSeoDescMr(next.descMr);
    setSeoDescEn(next.descEn);
    baselineRef.current = next;
  }, [homePageMeta]);

  useRegisterWorkspaceDirty('homepage', 'seo', () => {
    const b = baselineRef.current;
    if (!b) return false;
    return (
      seoTitleMr !== b.titleMr ||
      seoTitleEn !== b.titleEn ||
      seoDescMr !== b.descMr ||
      seoDescEn !== b.descEn
    );
  });

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSeo(true);
    try {
      const res = await updateSitePage('home', {
        titleMr: seoTitleMr.trim(),
        titleEn: seoTitleEn.trim(),
        metaDescriptionMr: seoDescMr.trim(),
        metaDescriptionEn: seoDescEn.trim(),
      });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'मुख्यपृष्ठ एसईओ माहिती यशस्वीरित्या जतन केली!'
            : 'Homepage SEO metadata updated successfully!'
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save SEO metadata.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsSavingSeo(false);
    }
  };

  return (
    <div
      id="home-section-seo"
      className="bg-white rounded-2xl border border-[#E2DACB] shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full text-left p-5 sm:p-6 bg-[#FAF8F3] border-b border-[#E2DACB] flex items-center justify-between cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#244A3A]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#244A3A] text-white flex items-center justify-center font-bold">
            ९
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'मुख्यपृष्ठ एसईओ व मेटा माहिती (Homepage SEO)' : 'Homepage SEO & Metadata'}
            </h2>
            <p className="text-xs text-[#55635B] mt-0.5">
              {lang === 'mr'
                ? 'गुगल शोध इंजिन आणि सोशल मीडिया शेअरिंगसाठी मुख्यपृष्ठाचे शीर्षक व मेटा वर्णन.'
                : 'Manage browser tab title, search engine preview, and social sharing description.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <form onSubmit={handleSaveSeo} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'एसईओ पृष्ठ शीर्षक (मराठी)' : 'SEO Title (Marathi)'}
              </label>
              <input
                type="text"
                value={seoTitleMr}
                onChange={(e) => setSeoTitleMr(e.target.value)}
                placeholder="उदा. श्रीकृष्ण संस्था"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'एसईओ पृष्ठ शीर्षक (English)' : 'SEO Title (English)'}
              </label>
              <input
                type="text"
                value={seoTitleEn}
                onChange={(e) => setSeoTitleEn(e.target.value)}
                placeholder="e.g. Shrikrushna Sanstha - Rural Development"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'मेटा वर्णन (मराठी)' : 'Meta Description (Marathi)'}
              </label>
              <textarea
                rows={3}
                value={seoDescMr}
                onChange={(e) => setSeoDescMr(e.target.value)}
                placeholder="श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था नादरपूर अधिकृत मुख्यपृष्ठ."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'मेटा वर्णन (English)' : 'Meta Description (English)'}
              </label>
              <textarea
                rows={3}
                value={seoDescEn}
                onChange={(e) => setSeoDescEn(e.target.value)}
                placeholder="Official homepage of Shrikrushna Sanskrutik va Gramin Vikas Sanstha Nadarpur."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={isSavingSeo}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingSeo ? <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" /> : null}
              <span>{lang === 'mr' ? 'जतन करा' : 'Save'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
