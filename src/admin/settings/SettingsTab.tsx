import React, { useState, useEffect } from 'react';
import { Settings, Loader2 } from 'lucide-react';
import { useSanstha } from '../../context/SansthaContext';
import { ContactAddressSection } from './ContactAddressSection';
import { LegalAndMapSection } from './LegalAndMapSection';
import { SocialLinksSection } from './SocialLinksSection';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

interface SettingsTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ lang, showToast }) => {
  const { siteSettings, updateSiteSetting } = useSanstha();

  // --- SITE SETTINGS FORM STATE (Footer Tagline) ---
  const [taglineMr, setTaglineMr] = useState('');
  const [taglineEn, setTaglineEn] = useState('');
  const [isSavingSettingKey, setIsSavingSettingKey] = useState<string | null>(null);

  useEffect(() => {
    if (siteSettings?.sanstha_tagline) {
      setTaglineMr(siteSettings.sanstha_tagline.mr || '');
      setTaglineEn(siteSettings.sanstha_tagline.en || '');
    }
  }, [siteSettings]);

  useRegisterWorkspaceDirty('settings', 'footerTagline', () => {
    const savedMr = siteSettings?.sanstha_tagline?.mr || '';
    const savedEn = siteSettings?.sanstha_tagline?.en || '';
    return taglineMr !== savedMr || taglineEn !== savedEn;
  });

  const handleSaveSetting = async (
    key: string,
    valueMr: string,
    valueEn: string,
    description?: string
  ) => {
    setIsSavingSettingKey(key);
    try {
      const res = await updateSiteSetting(key, { valueMr, valueEn, description });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'सेटिंग्ज यशस्वीरित्या जतन केली!'
            : 'Site setting updated successfully!'
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'जतन करण्यात त्रुटी आली.' : 'Failed to save setting.'));
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error.'));
    } finally {
      setIsSavingSettingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#244A3A] text-[#B58A4A] flex items-center justify-center">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'संपर्क व संस्था माहिती / Contact & Organisation' : 'Contact & Organisation'}
            </h2>
            <p className="text-xs text-[#55635B]">
              {lang === 'mr'
                ? 'संस्थेची संपर्क माहिती, कायदेशीर नोंदणी, सोशल लिंक्स आणि तळटीप मजकूर थेट बदला.'
                : 'Manage institutional contact details, legal registrations, social links, and footer tagline directly.'}
            </p>
          </div>
        </div>
      </div>

      {/* 1. Official Contact & Address Section */}
      <ContactAddressSection lang={lang} showToast={showToast} />

      {/* 2. Legal Registrations & Google Maps Embed Section */}
      <LegalAndMapSection lang={lang} showToast={showToast} />

      {/* 3. Official Social Links Section */}
      <SocialLinksSection lang={lang} showToast={showToast} />

      {/* 4. Footer Tagline Setting */}
      <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
        <div>
          <h3 className="text-sm font-serif font-bold text-[#244A3A]">
            {lang === 'mr'
              ? '४. तळटीप – संस्थेचे थोडक्यात वर्णन (Footer Tagline)'
              : '4. Footer: short description of the organisation'}
          </h3>
          <p className="text-xs text-[#55635B] mt-0.5">
            {lang === 'mr'
              ? 'हा मजकूर वेबसाइटच्या तळाशी (Footer) दिसतो.'
              : 'This text appears at the bottom (Footer) of the website.'}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'तळटीप मजकूर (मराठी)' : 'Footer Tagline (Marathi)'}
            </label>
            <input
              type="text"
              value={taglineMr}
              onChange={(e) => setTaglineMr(e.target.value)}
              placeholder="उदा. नादरपूर व परिसरातील सर्वांगीण विकासासाठी कटिबद्ध"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'तळटीप मजकूर (English)' : 'Footer Tagline (English)'}
            </label>
            <input
              type="text"
              value={taglineEn}
              onChange={(e) => setTaglineEn(e.target.value)}
              placeholder="e.g. Committed to holistic development in Nadarpur and surrounding villages"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
        </div>
        <button
          type="button"
          disabled={isSavingSettingKey === 'sanstha_tagline'}
          onClick={() =>
            handleSaveSetting(
              'sanstha_tagline',
              taglineMr,
              taglineEn,
              'Primary Sanstha tagline'
            )
          }
          className="inline-flex items-center gap-2 px-5 py-2 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-60"
        >
          {isSavingSettingKey === 'sanstha_tagline' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" />
          ) : null}
          <span>{lang === 'mr' ? 'तळटीप जतन करा' : 'Save Footer Tagline'}</span>
        </button>
      </div>
    </div>
  );
};
