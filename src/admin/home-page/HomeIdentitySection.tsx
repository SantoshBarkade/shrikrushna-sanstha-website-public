import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { CheckCircle2, Info, ChevronUp, ChevronDown, Loader2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

export interface HomeIdentitySectionProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const HomeIdentitySection: React.FC<HomeIdentitySectionProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
}) => {
  const { state, addPageSection, updatePageSection } = useSanstha();

  const identitySectionItem = useMemo(
    () =>
      (state.pageSections || []).find(
        (s) =>
          s.pageSlug === 'home' &&
          (s.sectionKey === 'identity' || s.sectionKey === 'about_sanstha')
      ),
    [state.pageSections]
  );

  const [identityTitleMr, setIdentityTitleMr] = useState('');
  const [identityTitleEn, setIdentityTitleEn] = useState('');
  const [identitySubtitleMr, setIdentitySubtitleMr] = useState('');
  const [identitySubtitleEn, setIdentitySubtitleEn] = useState('');
  const [identityContentMr, setIdentityContentMr] = useState('');
  const [identityContentEn, setIdentityContentEn] = useState('');
  const [isIdentityPublished, setIsIdentityPublished] = useState(true);
  const [isSavingIdentity, setIsSavingIdentity] = useState(false);
  const baselineRef = useRef<{
    titleMr: string; titleEn: string; subtitleMr: string; subtitleEn: string;
    contentMr: string; contentEn: string; isPublished: boolean;
  } | null>(null);

  useEffect(() => {
    const next = identitySectionItem
      ? {
          titleMr: identitySectionItem.titleMr || '',
          titleEn: identitySectionItem.titleEn || '',
          subtitleMr: identitySectionItem.subtitleMr || '',
          subtitleEn: identitySectionItem.subtitleEn || '',
          contentMr: identitySectionItem.contentMr || '',
          contentEn: identitySectionItem.contentEn || '',
          isPublished: identitySectionItem.isPublished,
        }
      : {
          titleMr: 'ग्रामीण विकासासाठी समर्पित संस्था',
          titleEn: 'An Institution Dedicated to Rural Transformation',
          subtitleMr: 'आमची ओळख',
          subtitleEn: 'Our Identity',
          contentMr:
            'नादरपूर व परिसरातील ग्रामीण भागात शिक्षण, कला-संस्कृती, आरोग्य, पर्यावरण आणि सामाजिक विकास यासाठी कार्य करणारी एक सेवाभावी संस्था. स्थानिक समुदायासोबत सहकार्याने शाश्वत विकासाच्या उपक्रमांवर आमचा भर आहे.',
          contentEn:
            'A public welfare organization working tirelessly across Nadarpur and surrounding rural regions for education, arts & culture, public health, environment, and social upliftment through active community cooperation.',
          isPublished: true,
        };
    setIdentityTitleMr(next.titleMr);
    setIdentityTitleEn(next.titleEn);
    setIdentitySubtitleMr(next.subtitleMr);
    setIdentitySubtitleEn(next.subtitleEn);
    setIdentityContentMr(next.contentMr);
    setIdentityContentEn(next.contentEn);
    setIsIdentityPublished(next.isPublished);
    baselineRef.current = next;
  }, [identitySectionItem]);

  useRegisterWorkspaceDirty('homepage', 'identity', () => {
    const b = baselineRef.current;
    if (!b) return false;
    return (
      identityTitleMr !== b.titleMr ||
      identityTitleEn !== b.titleEn ||
      identitySubtitleMr !== b.subtitleMr ||
      identitySubtitleEn !== b.subtitleEn ||
      identityContentMr !== b.contentMr ||
      identityContentEn !== b.contentEn ||
      isIdentityPublished !== b.isPublished
    );
  });

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingIdentity(true);
    try {
      const res = identitySectionItem
        ? await updatePageSection(identitySectionItem.id, {
            titleMr: identityTitleMr.trim(),
            titleEn: identityTitleEn.trim(),
            subtitleMr: identitySubtitleMr.trim(),
            subtitleEn: identitySubtitleEn.trim(),
            contentMr: identityContentMr.trim(),
            contentEn: identityContentEn.trim(),
            isPublished: isIdentityPublished,
          })
        : await addPageSection({
            pageSlug: 'home',
            sectionKey: 'identity',
            titleMr: identityTitleMr.trim(),
            titleEn: identityTitleEn.trim(),
            subtitleMr: identitySubtitleMr.trim(),
            subtitleEn: identitySubtitleEn.trim(),
            contentMr: identityContentMr.trim(),
            contentEn: identityContentEn.trim(),
            displayOrder: 10,
            isPublished: isIdentityPublished,
          });

      if (!res.success) {
        showToast(
          res.error ||
            (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save identity section.')
        );
        return;
      }

      showToast(
        lang === 'mr'
          ? 'संस्थेची ओळख विभाग यशस्वीरित्या जतन केला!'
          : 'Identity section updated successfully!'
      );
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save identity section.'));
    } finally {
      setIsSavingIdentity(false);
    }
  };

  return (
    <div
      id="home-section-identity"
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
            ३
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-serif font-bold text-[#244A3A]">
                {lang === 'mr' ? 'संस्थेची ओळख विभाग (Our Identity & About)' : 'Our Identity Section'}
              </h2>
              {identitySectionItem ? (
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
                ? 'व्हिडिओ कार्डच्या शेजारी दिसणारा मुख्य परिचय आणि संस्थेच्या कार्याचे वर्णन.'
                : 'Manage introduction text and organization identity displayed alongside the video.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <form onSubmit={handleSaveIdentity} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'उपशीर्षक (मराठी)' : 'Subtitle (Marathi)'}
              </label>
              <input
                type="text"
                value={identitySubtitleMr}
                onChange={(e) => setIdentitySubtitleMr(e.target.value)}
                placeholder="उदा. आमची ओळख"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'उपशीर्षक (English)' : 'Subtitle (English)'}
              </label>
              <input
                type="text"
                value={identitySubtitleEn}
                onChange={(e) => setIdentitySubtitleEn(e.target.value)}
                placeholder="e.g. Our Identity"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'मुख्य शीर्षक (मराठी)' : 'Title (Marathi)'}
              </label>
              <input
                type="text"
                value={identityTitleMr}
                onChange={(e) => setIdentityTitleMr(e.target.value)}
                placeholder="उदा. ग्रामीण विकासासाठी समर्पित संस्था"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'मुख्य शीर्षक (English)' : 'Title (English)'}
              </label>
              <input
                type="text"
                value={identityTitleEn}
                onChange={(e) => setIdentityTitleEn(e.target.value)}
                placeholder="e.g. An Institution Dedicated to Rural Transformation"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'सविस्तर परिचय मजकूर (मराठी)' : 'Identity Description (Marathi)'}
              </label>
              <textarea
                rows={4}
                value={identityContentMr}
                onChange={(e) => setIdentityContentMr(e.target.value)}
                placeholder="नादरपूर व परिसरातील ग्रामीण भागात..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'सविस्तर परिचय मजकूर (English)' : 'Identity Description (English)'}
              </label>
              <textarea
                rows={4}
                value={identityContentEn}
                onChange={(e) => setIdentityContentEn(e.target.value)}
                placeholder="A public welfare organization working tirelessly..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#244A3A]">
              <input
                type="checkbox"
                checked={isIdentityPublished}
                onChange={(e) => setIsIdentityPublished(e.target.checked)}
                className="rounded text-[#244A3A] focus:ring-0"
              />
              <span>{lang === 'mr' ? 'हा विभाग प्रकाशित ठेवा' : 'Keep this section published'}</span>
            </label>

            <button
              type="submit"
              disabled={isSavingIdentity}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingIdentity ? <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" /> : null}
              <span>{lang === 'mr' ? 'ओळख विभाग जतन करा' : 'Save Identity Section'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
