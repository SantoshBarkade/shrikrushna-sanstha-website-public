import React, { useState } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { HomeHeroSection } from './HomeHeroSection';
import { HomeStatsSection } from './HomeStatsSection';
import { HomeIdentitySection } from './HomeIdentitySection';
import { HomeMissionSection } from './HomeMissionSection';
import { HomeVideoSection } from './HomeVideoSection';
import { HomeNewsSection } from './HomeNewsSection';
import { HomeCtaSection } from './HomeCtaSection';
import { HomeCustomSections } from './HomeCustomSections';
import { HomeSeoSection } from './HomeSeoSection';
import { Sparkles, RefreshCw, ExternalLink } from 'lucide-react';

export interface HomePageTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  setActiveTab: (tab: any) => void;
}

export const HomePageTab: React.FC<HomePageTabProps> = ({
  lang,
  showToast,
  setActiveTab,
}) => {
  const { refreshContent } = useSanstha();

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    hero: true,
    stats: true,
    identity: false,
    mission: false,
    video: false,
    news: false,
    cta: false,
    custom: false,
    seo: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const navItems = [
    { id: 'hero', label: lang === 'mr' ? '१. मुख्य बॅनर' : '1. Hero' },
    { id: 'stats', label: lang === 'mr' ? '२. आकडेवारी' : '2. Stats' },
    { id: 'identity', label: lang === 'mr' ? '३. ओळख' : '3. Identity' },
    { id: 'mission', label: lang === 'mr' ? '४. ध्येय' : '4. Mission' },
    { id: 'video', label: lang === 'mr' ? '५. व्हिडिओ' : '5. Video' },
    { id: 'news', label: lang === 'mr' ? '६. बातम्या' : '6. News' },
    { id: 'cta', label: lang === 'mr' ? '७. सहभाग' : '7. CTA' },
    { id: 'custom', label: lang === 'mr' ? '८. अधिक विभाग' : '8. Custom' },
    { id: 'seo', label: lang === 'mr' ? '९. एसईओ' : '9. SEO' },
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="bg-gradient-to-r from-[#244A3A] to-[#183328] text-white p-6 sm:p-7 rounded-2xl border border-[#B58A4A]/40 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(circle_at_100%_0%,rgba(181,138,74,0.25),transparent_60%)] pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#B58A4A]/25 border border-[#B58A4A]/40 text-xs font-semibold text-[#F4F1E8]">
              <Sparkles className="w-3.5 h-3.5 text-[#B58A4A]" />
              <span>{lang === 'mr' ? 'घटकनिहाय थेट व्यवस्थापन' : 'Component-wise Live CMS'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-serif font-black text-white">
              {lang === 'mr' ? 'मुखपृष्ठ / Home Page' : 'Home Page'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {lang === 'mr'
                ? 'मुख्यपृष्ठावरील प्रत्येक घटक — बॅनर, आकडेवारी, ओळख, ध्येय, व्हिडिओ, बातम्या, सहभाग आवाहन आणि एसईओ — येथून थेट व्यवस्थापित करा.'
                : 'Directly manage every component of the homepage: hero banner, statistics counters, identity, mission, featured video, announcements, call-to-action, and SEO.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => refreshContent({ adminPreview: true })}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'रिफ्रेश करा' : 'Refresh Data'}</span>
            </button>
            <a
              href="#/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#B58A4A] hover:bg-[#9E753B] text-white text-xs font-bold rounded-xl shadow-md transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'थेट मुख्यपृष्ठ पाहा' : 'View Live Home'}</span>
            </a>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-white/60 font-medium mr-1">
            {lang === 'mr' ? 'थेट घटक उघडा:' : 'Quick Jump:'}
          </span>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setOpenSections((prev) => ({ ...prev, [item.id]: true }));
                const el = document.getElementById(`home-section-${item.id}`);
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <HomeHeroSection
        lang={lang}
        showToast={showToast}
        isOpen={openSections.hero}
        onToggle={() => toggleSection('hero')}
      />

      <HomeStatsSection
        lang={lang}
        showToast={showToast}
        isOpen={openSections.stats}
        onToggle={() => toggleSection('stats')}
      />

      <HomeIdentitySection
        lang={lang}
        showToast={showToast}
        isOpen={openSections.identity}
        onToggle={() => toggleSection('identity')}
      />

      <HomeMissionSection
        lang={lang}
        showToast={showToast}
        isOpen={openSections.mission}
        onToggle={() => toggleSection('mission')}
      />

      <HomeVideoSection
        lang={lang}
        showToast={showToast}
        isOpen={openSections.video}
        onToggle={() => toggleSection('video')}
        setActiveTab={setActiveTab}
      />

      <HomeNewsSection
        lang={lang}
        isOpen={openSections.news}
        onToggle={() => toggleSection('news')}
        setActiveTab={setActiveTab}
      />

      <HomeCtaSection
        lang={lang}
        showToast={showToast}
        isOpen={openSections.cta}
        onToggle={() => toggleSection('cta')}
      />

      <HomeCustomSections
        lang={lang}
        showToast={showToast}
        isOpen={openSections.custom}
        onToggle={() => toggleSection('custom')}
      />

      <HomeSeoSection
        lang={lang}
        showToast={showToast}
        isOpen={openSections.seo}
        onToggle={() => toggleSection('seo')}
      />
    </div>
  );
};
