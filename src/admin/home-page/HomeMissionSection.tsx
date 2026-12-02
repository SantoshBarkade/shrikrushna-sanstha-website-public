import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { CheckCircle2, Info, ChevronUp, ChevronDown, Loader2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

export interface HomeMissionSectionProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const HomeMissionSection: React.FC<HomeMissionSectionProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
}) => {
  const { state, addPageSection, updatePageSection } = useSanstha();

  const missionSectionItem = useMemo(
    () =>
      (state.pageSections || []).find(
        (s) => s.pageSlug === 'home' && s.sectionKey === 'mission'
      ),
    [state.pageSections]
  );

  const [missionTitleMr, setMissionTitleMr] = useState('');
  const [missionTitleEn, setMissionTitleEn] = useState('');
  const [missionContentMr, setMissionContentMr] = useState('');
  const [missionContentEn, setMissionContentEn] = useState('');
  const [isMissionPublished, setIsMissionPublished] = useState(true);
  const [isSavingMission, setIsSavingMission] = useState(false);
  const baselineRef = useRef<{
    titleMr: string; titleEn: string; contentMr: string; contentEn: string; isPublished: boolean;
  } | null>(null);

  useEffect(() => {
    const next = missionSectionItem
      ? {
          titleMr: missionSectionItem.titleMr || '',
          titleEn: missionSectionItem.titleEn || '',
          contentMr: missionSectionItem.contentMr || '',
          contentEn: missionSectionItem.contentEn || '',
          isPublished: missionSectionItem.isPublished,
        }
      : {
          titleMr: 'संस्थेचे ध्येय',
          titleEn: 'Sanstha Mission',
          contentMr: '“संस्कृतीचे जतन, शिक्षणाचा प्रसार, आणि समृद्ध ग्रामीण विकास हीच आमची दिशा.”',
          contentEn: '“Preserving culture, advancing education, and fostering sustainable rural progress is our core direction.”',
          isPublished: true,
        };
    setMissionTitleMr(next.titleMr);
    setMissionTitleEn(next.titleEn);
    setMissionContentMr(next.contentMr);
    setMissionContentEn(next.contentEn);
    setIsMissionPublished(next.isPublished);
    baselineRef.current = next;
  }, [missionSectionItem]);

  useRegisterWorkspaceDirty('homepage', 'mission', () => {
    const b = baselineRef.current;
    if (!b) return false;
    return (
      missionTitleMr !== b.titleMr ||
      missionTitleEn !== b.titleEn ||
      missionContentMr !== b.contentMr ||
      missionContentEn !== b.contentEn ||
      isMissionPublished !== b.isPublished
    );
  });

  const handleSaveMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingMission(true);
    try {
      const res = missionSectionItem
        ? await updatePageSection(missionSectionItem.id, {
            titleMr: missionTitleMr.trim(),
            titleEn: missionTitleEn.trim(),
            subtitleMr: 'Mission & Vision',
            subtitleEn: 'Mission & Vision',
            contentMr: missionContentMr.trim(),
            contentEn: missionContentEn.trim(),
            isPublished: isMissionPublished,
          })
        : await addPageSection({
            pageSlug: 'home',
            sectionKey: 'mission',
            titleMr: missionTitleMr.trim(),
            titleEn: missionTitleEn.trim(),
            subtitleMr: 'Mission & Vision',
            subtitleEn: 'Mission & Vision',
            contentMr: missionContentMr.trim(),
            contentEn: missionContentEn.trim(),
            displayOrder: 20,
            isPublished: isMissionPublished,
          });

      if (!res.success) {
        showToast(
          res.error ||
            (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save mission quote.')
        );
        return;
      }

      showToast(
        lang === 'mr'
          ? 'ध्येय विधान विभाग यशस्वीरित्या जतन केला!'
          : 'Mission quote updated successfully!'
      );
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'माहिती जतन करताना त्रुटी आली.' : 'Failed to save mission quote.'));
    } finally {
      setIsSavingMission(false);
    }
  };

  return (
    <div
      id="home-section-mission"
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
            ४
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-serif font-bold text-[#244A3A]">
                {lang === 'mr' ? 'संस्थेचे ध्येय व सुवचन (Mission Quote)' : 'Mission Statement & Quote'}
              </h2>
              {missionSectionItem ? (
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
                ? 'आकडेवारी कार्डच्या उजव्या बाजूला दिसणारे संस्थेचे ध्येय व घोषवाक्य.'
                : 'Manage mission quote displayed in the featured quote box beside impact statistics.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <form onSubmit={handleSaveMission} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'ध्येय शीर्षक / लेबल (मराठी)' : 'Mission Label (Marathi)'}
              </label>
              <input
                type="text"
                value={missionTitleMr}
                onChange={(e) => setMissionTitleMr(e.target.value)}
                placeholder="उदा. संस्थेचे ध्येय"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'ध्येय शीर्षक / लेबल (English)' : 'Mission Label (English)'}
              </label>
              <input
                type="text"
                value={missionTitleEn}
                onChange={(e) => setMissionTitleEn(e.target.value)}
                placeholder="e.g. Sanstha Mission"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'ध्येय सुवचन मजकूर (मराठी)' : 'Mission Quote (Marathi)'}
              </label>
              <textarea
                rows={3}
                value={missionContentMr}
                onChange={(e) => setMissionContentMr(e.target.value)}
                placeholder="उदा. “संस्कृतीचे जतन, शिक्षणाचा प्रसार, आणि समृद्ध ग्रामीण विकास हीच आमची दिशा.”"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'ध्येय सुवचन मजकूर (English)' : 'Mission Quote (English)'}
              </label>
              <textarea
                rows={3}
                value={missionContentEn}
                onChange={(e) => setMissionContentEn(e.target.value)}
                placeholder="e.g. “Preserving culture, advancing education, and fostering sustainable rural progress is our core direction.”"
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#244A3A]">
              <input
                type="checkbox"
                checked={isMissionPublished}
                onChange={(e) => setIsMissionPublished(e.target.checked)}
                className="rounded text-[#244A3A] focus:ring-0"
              />
              <span>{lang === 'mr' ? 'हा विभाग प्रकाशित ठेवा' : 'Keep this section published'}</span>
            </label>

            <button
              type="submit"
              disabled={isSavingMission}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingMission ? <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" /> : null}
              <span>{lang === 'mr' ? 'ध्येय विधान जतन करा' : 'Save Mission Quote'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
