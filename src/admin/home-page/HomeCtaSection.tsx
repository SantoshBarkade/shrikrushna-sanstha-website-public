import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { CheckCircle2, Info, ChevronUp, ChevronDown, Loader2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

export interface HomeCtaSectionProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const HomeCtaSection: React.FC<HomeCtaSectionProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
}) => {
  const { state, addPageSection, updatePageSection } = useSanstha();

  const ctaSectionItem = useMemo(
    () =>
      (state.pageSections || []).find(
        (s) =>
          s.pageSlug === 'home' &&
          (s.sectionKey === 'join_cta' || s.sectionKey === 'cta')
      ),
    [state.pageSections]
  );

  const [ctaTitleMr, setCtaTitleMr] = useState('');
  const [ctaTitleEn, setCtaTitleEn] = useState('');
  const [ctaSubtitleMr, setCtaSubtitleMr] = useState('');
  const [ctaSubtitleEn, setCtaSubtitleEn] = useState('');
  const [ctaContentMr, setCtaContentMr] = useState('');
  const [ctaContentEn, setCtaContentEn] = useState('');
  const [isCtaPublished, setIsCtaPublished] = useState(true);
  const [isSavingCta, setIsSavingCta] = useState(false);
  const baselineRef = useRef<{
    titleMr: string; titleEn: string; subtitleMr: string; subtitleEn: string;
    contentMr: string; contentEn: string; isPublished: boolean;
  } | null>(null);

  useEffect(() => {
    const next = ctaSectionItem
      ? {
          titleMr: ctaSectionItem.titleMr || '',
          titleEn: ctaSectionItem.titleEn || '',
          subtitleMr: ctaSectionItem.subtitleMr || '',
          subtitleEn: ctaSectionItem.subtitleEn || '',
          contentMr: ctaSectionItem.contentMr || '',
          contentEn: ctaSectionItem.contentEn || '',
          isPublished: ctaSectionItem.isPublished,
        }
      : {
          subtitleMr: 'सहकार्य आवाहन',
          subtitleEn: 'Call for Cooperation',
          titleMr: 'आपणही या परिवर्तनाच्या प्रवासाचा भाग व्हा',
          titleEn: 'Become Part of this Journey of Transformation',
          contentMr: 'शिक्षण, आरोग्य, संस्कृती आणि ग्रामीण विकासासाठी आमच्यासोबत हातमिळवणी करा.',
          contentEn: 'Join hands with us for education, healthcare, cultural heritage, and rural empowerment.',
          isPublished: true,
        };
    setCtaTitleMr(next.titleMr);
    setCtaTitleEn(next.titleEn);
    setCtaSubtitleMr(next.subtitleMr);
    setCtaSubtitleEn(next.subtitleEn);
    setCtaContentMr(next.contentMr);
    setCtaContentEn(next.contentEn);
    setIsCtaPublished(next.isPublished);
    baselineRef.current = next;
  }, [ctaSectionItem]);

  useRegisterWorkspaceDirty('homepage', 'cta', () => {
    const b = baselineRef.current;
    if (!b) return false;
    return (
      ctaTitleMr !== b.titleMr ||
      ctaTitleEn !== b.titleEn ||
      ctaSubtitleMr !== b.subtitleMr ||
      ctaSubtitleEn !== b.subtitleEn ||
      ctaContentMr !== b.contentMr ||
      ctaContentEn !== b.contentEn ||
      isCtaPublished !== b.isPublished
    );
  });

  const handleSaveCta = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCta(true);
    try {
      const res = ctaSectionItem
        ? await updatePageSection(ctaSectionItem.id, {
            titleMr: ctaTitleMr.trim(),
            titleEn: ctaTitleEn.trim(),
            subtitleMr: ctaSubtitleMr.trim(),
            subtitleEn: ctaSubtitleEn.trim(),
            contentMr: ctaContentMr.trim(),
            contentEn: ctaContentEn.trim(),
            isPublished: isCtaPublished,
          })
        : await addPageSection({
            pageSlug: 'home',
            sectionKey: 'join_cta',
            titleMr: ctaTitleMr.trim(),
            titleEn: ctaTitleEn.trim(),
            subtitleMr: ctaSubtitleMr.trim(),
            subtitleEn: ctaSubtitleEn.trim(),
            contentMr: ctaContentMr.trim(),
            contentEn: ctaContentEn.trim(),
            displayOrder: 30,
            isPublished: isCtaPublished,
          });

      if (!res.success) {
        showToast(
          res.error ||
            (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save CTA.')
        );
        return;
      }

      showToast(
        lang === 'mr'
          ? 'सहभाग आवाहन विभाग यशस्वीरित्या जतन केला!'
          : 'Join CTA updated successfully!'
      );
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save CTA.'));
    } finally {
      setIsSavingCta(false);
    }
  };

  return (
    <div
      id="home-section-cta"
      className="bg-white rounded-2xl border border-[#E2DACB] shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full text-left p-5 sm:p-6 bg-[#FAF8F3] border-b border-[#E2DACB] flex items-center justify-between cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#244A3A]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E52E3D] text-white flex items-center justify-center font-bold">
            ७
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-serif font-bold text-[#244A3A]">
                {lang === 'mr' ? 'सहभाग आवाहन विभाग (Join CTA Section)' : 'Join & Call to Action Section'}
              </h2>
              {ctaSectionItem ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{lang === 'mr' ? 'सानुकूलित' : 'Customized'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                  <Info className="w-3 h-3" />
                  <span>{lang === 'mr' ? 'डीफॉल्ट वापरत आहे' : 'Using Defaults'}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#55635B] mt-0.5">
              {lang === 'mr'
                ? 'मुख्यपृष्ठाच्या तळाशी असणारे स्वयंसेवक व देणगी आवाहन बॅनर.'
                : 'Manage the volunteer engagement and cooperation CTA banner at the bottom of the homepage.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <form onSubmit={handleSaveCta} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'आवाहन शीर्षक (मराठी)' : 'CTA Title (Marathi)'}
              </label>
              <input
                type="text"
                value={ctaTitleMr}
                onChange={(e) => setCtaTitleMr(e.target.value)}
                placeholder="उदा. आपणही या परिवर्तनाच्या प्रवासाचा भाग व्हा"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'आवाहन शीर्षक (English)' : 'CTA Title (English)'}
              </label>
              <input
                type="text"
                value={ctaTitleEn}
                onChange={(e) => setCtaTitleEn(e.target.value)}
                placeholder="e.g. Become Part of this Journey of Transformation"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'आवाहन मजकूर (मराठी)' : 'CTA Content (Marathi)'}
              </label>
              <textarea
                rows={3}
                value={ctaContentMr}
                onChange={(e) => setCtaContentMr(e.target.value)}
                placeholder="उदा. शिक्षण, आरोग्य, संस्कृती आणि ग्रामीण विकासासाठी आमच्यासोबत हातमिळवणी करा."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'आवाहन मजकूर (English)' : 'CTA Content (English)'}
              </label>
              <textarea
                rows={3}
                value={ctaContentEn}
                onChange={(e) => setCtaContentEn(e.target.value)}
                placeholder="e.g. Join hands with us for education, healthcare, cultural heritage, and rural empowerment."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#244A3A]">
              <input
                type="checkbox"
                checked={isCtaPublished}
                onChange={(e) => setIsCtaPublished(e.target.checked)}
                className="rounded text-[#244A3A] focus:ring-0"
              />
              <span>{lang === 'mr' ? 'हा विभाग प्रकाशित ठेवा' : 'Keep this section published'}</span>
            </label>

            <button
              type="submit"
              disabled={isSavingCta}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#E52E3D] hover:bg-[#C92033] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingCta ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : null}
              <span>{lang === 'mr' ? 'आवाहन विभाग जतन करा' : 'Save CTA Section'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
