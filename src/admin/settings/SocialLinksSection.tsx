import React, { useState, useEffect } from 'react';
import { Share2, Facebook, Youtube, Instagram, Loader2, CheckCircle2 } from 'lucide-react';
import { useSanstha } from '../../context/SansthaContext';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

interface SocialLinksSectionProps {
  lang: 'mr' | 'en';
  showToast: (message: string) => void;
}

export const SocialLinksSection: React.FC<SocialLinksSectionProps> = ({
  lang,
  showToast,
}) => {
  const { siteSettings, updateSiteSetting } = useSanstha();

  const [facebookUrl, setFacebookUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [isSavingKey, setIsSavingKey] = useState<string | null>(null);

  useEffect(() => {
    if (siteSettings) {
      if (siteSettings.social_facebook_url) {
        setFacebookUrl(siteSettings.social_facebook_url.mr || siteSettings.social_facebook_url.en || '');
      }
      if (siteSettings.social_youtube_url) {
        setYoutubeUrl(siteSettings.social_youtube_url.mr || siteSettings.social_youtube_url.en || '');
      }
      if (siteSettings.social_instagram_url) {
        setInstagramUrl(siteSettings.social_instagram_url.mr || siteSettings.social_instagram_url.en || '');
      }
    }
  }, [siteSettings]);

  useRegisterWorkspaceDirty('settings', 'socialLinks', () => {
    const savedFb = siteSettings?.social_facebook_url?.mr || siteSettings?.social_facebook_url?.en || '';
    const savedYt = siteSettings?.social_youtube_url?.mr || siteSettings?.social_youtube_url?.en || '';
    const savedIg = siteSettings?.social_instagram_url?.mr || siteSettings?.social_instagram_url?.en || '';
    return facebookUrl !== savedFb || youtubeUrl !== savedYt || instagramUrl !== savedIg;
  });

  const handleSaveLink = async (
    key: string,
    val: string,
    description: string
  ) => {
    setIsSavingKey(key);
    try {
      const cleanVal = val.trim();
      const res = await updateSiteSetting(key, {
        valueMr: cleanVal,
        valueEn: cleanVal,
        description,
      });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'सोशल मीडिया लिंक जतन झाली!'
            : 'Social media link saved successfully!'
        );
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'लिंक जतन करण्यात त्रुटी आली.' : 'Failed to save social link.')
        );
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Server error');
    } finally {
      setIsSavingKey(null);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex items-center justify-between border-b border-[#E2DACB]/60 pb-3">
        <h2 className="text-lg font-serif font-bold text-[#244A3A] flex items-center gap-2">
          <Share2 className="w-5 h-5 text-[#B58A4A]" />
          <span>
            {lang === 'mr'
              ? 'सोशल मीडिया दुवे (Official Social Links)'
              : 'Official Social Media Links'}
          </span>
        </h2>
        <span className="text-xs text-[#55635B] bg-[#FAF8F3] px-2.5 py-1 rounded-lg border border-[#E2DACB]">
          {lang === 'mr' ? 'MySQL तक्ता: site_settings' : 'MySQL table: site_settings'}
        </span>
      </div>

      <div className="space-y-4">
        {/* Facebook Link */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[#244A3A]">
            <span className="flex items-center gap-1.5">
              <Facebook className="w-3.5 h-3.5 text-[#1877F2]" />
              <span>Facebook URL</span>
            </span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/shrikrushnasanstha"
              maxLength={300}
              className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <button
              type="button"
              disabled={isSavingKey === 'social_facebook_url'}
              onClick={() =>
                handleSaveLink(
                  'social_facebook_url',
                  facebookUrl,
                  'Official Facebook page URL'
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingKey === 'social_facebook_url' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#B58A4A]" />
              )}
              <span>{lang === 'mr' ? 'जतन करा' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* YouTube Link */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[#244A3A]">
            <span className="flex items-center gap-1.5">
              <Youtube className="w-3.5 h-3.5 text-[#FF0000]" />
              <span>YouTube Channel URL</span>
            </span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/@shrikrushnasanstha"
              maxLength={300}
              className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <button
              type="button"
              disabled={isSavingKey === 'social_youtube_url'}
              onClick={() =>
                handleSaveLink(
                  'social_youtube_url',
                  youtubeUrl,
                  'Official YouTube channel URL'
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingKey === 'social_youtube_url' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#B58A4A]" />
              )}
              <span>{lang === 'mr' ? 'जतन करा' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Instagram Link */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[#244A3A]">
            <span className="flex items-center gap-1.5">
              <Instagram className="w-3.5 h-3.5 text-[#DD2A7B]" />
              <span>Instagram Profile URL</span>
            </span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/shrikrushnasanstha"
              maxLength={300}
              className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <button
              type="button"
              disabled={isSavingKey === 'social_instagram_url'}
              onClick={() =>
                handleSaveLink(
                  'social_instagram_url',
                  instagramUrl,
                  'Official Instagram profile URL'
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSavingKey === 'social_instagram_url' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#B58A4A]" />
              )}
              <span>{lang === 'mr' ? 'जतन करा' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
