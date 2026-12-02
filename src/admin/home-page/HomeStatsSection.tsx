import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { parseSafeNumericSetting } from '../../utils/safeNumericParser';
import { ChevronUp, ChevronDown, Users, Home, Loader2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

export interface HomeStatsSectionProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const HomeStatsSection: React.FC<HomeStatsSectionProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
}) => {
  const { siteSettings, updateSiteSetting } = useSanstha();

  const [statsBeneficiariesMr, setStatsBeneficiariesMr] = useState('');
  const [statsBeneficiariesEn, setStatsBeneficiariesEn] = useState('');
  const [statsVillagesMr, setStatsVillagesMr] = useState('');
  const [statsVillagesEn, setStatsVillagesEn] = useState('');
  const [isSavingStats, setIsSavingStats] = useState(false);
  const baselineRef = useRef<{ bMr: string; bEn: string; vMr: string; vEn: string } | null>(null);

  useEffect(() => {
    const next = {
      bMr: siteSettings?.hero_stats_beneficiaries?.mr || '',
      bEn: siteSettings?.hero_stats_beneficiaries?.en || '',
      vMr: siteSettings?.hero_stats_villages?.mr || '',
      vEn: siteSettings?.hero_stats_villages?.en || '',
    };
    setStatsBeneficiariesMr(next.bMr);
    setStatsBeneficiariesEn(next.bEn);
    setStatsVillagesMr(next.vMr);
    setStatsVillagesEn(next.vEn);
    baselineRef.current = next;
  }, [siteSettings]);

  useRegisterWorkspaceDirty('homepage', 'stats', () => {
    const b = baselineRef.current;
    if (!b) return false;
    return (
      statsBeneficiariesMr !== b.bMr ||
      statsBeneficiariesEn !== b.bEn ||
      statsVillagesMr !== b.vMr ||
      statsVillagesEn !== b.vEn
    );
  });

  const parsedBeneficiariesPreview = useMemo(
    () => parseSafeNumericSetting(statsBeneficiariesMr || statsBeneficiariesEn, 0),
    [statsBeneficiariesMr, statsBeneficiariesEn]
  );

  const parsedVillagesPreview = useMemo(
    () => parseSafeNumericSetting(statsVillagesMr || statsVillagesEn, 0),
    [statsVillagesMr, statsVillagesEn]
  );

  const handleSaveStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingStats(true);
    try {
      const beneficiariesRes = await updateSiteSetting('hero_stats_beneficiaries', {
        valueMr: statsBeneficiariesMr.trim(),
        valueEn: statsBeneficiariesEn.trim(),
        description: 'Total rural beneficiaries count',
      });
      if (!beneficiariesRes.success) {
        showToast(
          beneficiariesRes.error ||
            (lang === 'mr' ? 'आकडेवारी जतन करताना त्रुटी आली.' : 'Failed to save statistics.')
        );
        return;
      }

      const villagesRes = await updateSiteSetting('hero_stats_villages', {
        valueMr: statsVillagesMr.trim(),
        valueEn: statsVillagesEn.trim(),
        description: 'Total covered villages count',
      });
      if (!villagesRes.success) {
        showToast(
          villagesRes.error ||
            (lang === 'mr' ? 'आकडेवारी जतन करताना त्रुटी आली.' : 'Failed to save statistics.')
        );
        return;
      }

      showToast(
        lang === 'mr'
          ? 'आकडेवारी यशस्वीरित्या अद्ययावत केली!'
          : 'Impact statistics updated successfully!'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      showToast(msg || (lang === 'mr' ? 'आकडेवारी जतन करताना त्रुटी आली.' : 'Failed to save statistics.'));
    } finally {
      setIsSavingStats(false);
    }
  };

  return (
    <div
      id="home-section-stats"
      className="bg-white rounded-2xl border border-[#E2DACB] shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full text-left p-5 sm:p-6 bg-[#FAF8F3] border-b border-[#E2DACB] flex items-center justify-between cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0868C9]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0868C9] text-white flex items-center justify-center font-bold">
            २
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-[#071D43]">
              {lang === 'mr' ? 'ठळक आकडेवारी व प्रभाव (Impact Counters)' : 'Impact Statistics & Counters'}
            </h2>
            <p className="text-xs text-[#55635B] mt-0.5">
              {lang === 'mr'
                ? 'मुख्यपृष्ठावरील लाभार्थी आणि ग्रामपंचायत विस्तार संख्या थेट नियंत्रित करा.'
                : 'Manage beneficiaries reached and covered gram panchayats counters.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <form onSubmit={handleSaveStats} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-[#F0F7FF] border border-[#B8D8F8] space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0868C9]" />
                  <span className="text-xs font-bold text-[#071D43] uppercase tracking-wider">
                    {lang === 'mr' ? '१. एकूण लाभार्थी (Beneficiaries)' : '1. Total Beneficiaries'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  {lang === 'mr'
                    ? 'हा आकडा मुख्यपृष्ठावर आणि संस्थेविषयी पृष्ठावर "लाभार्थी" कार्डमध्ये दिसतो. रिकामा किंवा ० ठेवल्यास हे कार्ड लपवले जाईल.'
                    : 'This counter appears in the Beneficiaries card on Home and About pages. If left blank or 0, the card will be hidden.'}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'mr' ? 'मराठी आकडा / मजकूर' : 'Marathi Metric Text'}
                  </label>
                  <input
                    type="text"
                    value={statsBeneficiariesMr}
                    onChange={(e) => setStatsBeneficiariesMr(e.target.value)}
                    placeholder="उदा. ५०००+ किंवा 5000+"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#B8D8F8] rounded-xl focus:outline-hidden focus:border-[#0868C9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'mr' ? 'इंग्रजी आकडा / मजकूर' : 'English Metric Text'}
                  </label>
                  <input
                    type="text"
                    value={statsBeneficiariesEn}
                    onChange={(e) => setStatsBeneficiariesEn(e.target.value)}
                    placeholder="e.g. 5000+"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#B8D8F8] rounded-xl focus:outline-hidden focus:border-[#0868C9]"
                  />
                  <EnglishOptionalHelp />
                </div>
              </div>

              <div className="pt-2 border-t border-[#B8D8F8]/60 flex items-center justify-between text-xs text-slate-600">
                <span>{lang === 'mr' ? 'थेट काउंट-अप व्हॅल्यू:' : 'Live Count-up Target:'}</span>
                {parsedBeneficiariesPreview > 0 ? (
                  <span className="font-mono font-bold text-[#0868C9]">{parsedBeneficiariesPreview}+</span>
                ) : (
                  <span className="font-mono font-bold text-slate-400">
                    {lang === 'mr' ? 'लपवले जाईल (०)' : 'Hidden (0)'}
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <Home className="w-4 h-4 text-[#16A34A]" />
                  <span className="text-xs font-bold text-[#064E3B] uppercase tracking-wider">
                    {lang === 'mr' ? '२. ग्रामपंचायती (Gram Panchayats)' : '2. Gram Panchayats Outreach'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  {lang === 'mr'
                    ? 'हा आकडा मुख्यपृष्ठावर आणि संस्थेविषयी पृष्ठावर "ग्रामपंचायती" कार्डमध्ये दिसतो. रिकामा किंवा ० ठेवल्यास हे कार्ड लपवले जाईल.'
                    : 'This counter appears in the Villages card on Home and About pages. If left blank or 0, the card will be hidden.'}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'mr' ? 'मराठी आकडा / मजकूर' : 'Marathi Metric Text'}
                  </label>
                  <input
                    type="text"
                    value={statsVillagesMr}
                    onChange={(e) => setStatsVillagesMr(e.target.value)}
                    placeholder="उदा. २५+ किंवा 25+"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#BBF7D0] rounded-xl focus:outline-hidden focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'mr' ? 'इंग्रजी आकडा / मजकूर' : 'English Metric Text'}
                  </label>
                  <input
                    type="text"
                    value={statsVillagesEn}
                    onChange={(e) => setStatsVillagesEn(e.target.value)}
                    placeholder="e.g. 25+"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#BBF7D0] rounded-xl focus:outline-hidden focus:border-[#16A34A]"
                  />
                  <EnglishOptionalHelp />
                </div>
              </div>

              <div className="pt-2 border-t border-[#BBF7D0]/60 flex items-center justify-between text-xs text-slate-600">
                <span>{lang === 'mr' ? 'थेट काउंट-अप व्हॅल्यू:' : 'Live Count-up Target:'}</span>
                {parsedVillagesPreview > 0 ? (
                  <span className="font-mono font-bold text-[#16A34A]">{parsedVillagesPreview}+</span>
                ) : (
                  <span className="font-mono font-bold text-slate-400">
                    {lang === 'mr' ? 'लपवले जाईल (०)' : 'Hidden (0)'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={isSavingStats}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0868C9] hover:bg-[#0652A1] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingStats ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : null}
              <span>{lang === 'mr' ? 'आकडेवारी जतन करा' : 'Save Statistics'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
