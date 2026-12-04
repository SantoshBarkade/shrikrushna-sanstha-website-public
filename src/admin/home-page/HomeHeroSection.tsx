import React from 'react';
import { useHomeHero } from './useHomeHero';
import { CheckCircle2, Info, ChevronUp, ChevronDown, Loader2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { InlineFieldError } from '../shared/InlineFieldError';

export interface HomeHeroSectionProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const HomeHeroSection: React.FC<HomeHeroSectionProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
}) => {
  const h = useHomeHero({ lang, showToast });

  return (
    <div
      id="home-section-hero"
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
            १
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-serif font-bold text-[#244A3A]">
                {lang === 'mr' ? 'मुख्य बॅनर विभाग (Hero Banner Section)' : 'Hero Banner Section'}
              </h2>
              {h.heroSectionItem ? (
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
                ? 'मुख्यपृष्ठावरील ठळक शीर्षक, उपशीर्षक, टॅगलाईन आणि बॅज मजकूर.'
                : 'Manage top headings, badge, and tagline text on the homepage.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <form noValidate onSubmit={h.handleSaveHeroSection} className="p-6 space-y-6">
          <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] space-y-3">
            <div>
              <label className="text-xs font-bold text-[#244A3A] uppercase tracking-wider block">
                {lang === 'mr' ? 'वरचा बॅज (Hero Eyebrow Badge)' : 'Top Eyebrow Badge'}
              </label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'mr'
                  ? 'हा मजकूर मुख्य बॅनरच्या शीर्षस्थानी छोट्या पट्टीमध्ये दिसतो (उदा. विविध मुद्दे • ने वेगळे करू शकता).'
                  : 'This text appears at the very top of the hero banner as a badge pill (use • to separate items).'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="home-hero-badge-mr" className="block text-xs text-slate-600 mb-1">
                  {lang === 'mr' ? 'मराठी मजकूर' : 'Marathi Text'}
                </label>
                <input
                  id="home-hero-badge-mr"
                  name="heroBadgeMr"
                  type="text"
                  value={h.heroBadgeMr}
                  onChange={(e) => h.setHeroBadgeMr(e.target.value)}
                  placeholder="उदा. ग्रामीण परिवर्तन • सांस्कृतिक समृद्धी • सर्वांगीण विकास"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#D8CEBE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 focus:border-[#244A3A]"
                />
              </div>
              <div>
                <label htmlFor="home-hero-badge-en" className="block text-xs text-slate-600 mb-1">
                  {lang === 'mr' ? 'इंग्रजी मजकूर' : 'English Text'}
                </label>
                <input
                  id="home-hero-badge-en"
                  name="heroBadgeEn"
                  type="text"
                  value={h.heroBadgeEn}
                  onChange={(e) => h.setHeroBadgeEn(e.target.value)}
                  placeholder="e.g. Rural Transformation • Cultural Heritage • Holistic Progress"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#D8CEBE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 focus:border-[#244A3A]"
                />
                <EnglishOptionalHelp />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="home-hero-title-mr" className="block text-xs font-bold text-[#244A3A]">
                {lang === 'mr' ? 'मुख्य शीर्षक ओळ १ (मराठी)' : 'Title Line 1 (Marathi)'}
              </label>
              <p className="text-[11px] text-slate-500 mb-1.5">
                {lang === 'mr' ? 'मुख्य बॅनरची पहिली ठळक ओळ.' : 'The first prominent headline of the hero banner.'}
              </p>
              <input
                id="home-hero-title-mr"
                name="heroTitleMr"
                type="text"
                value={h.heroTitleMr}
                aria-invalid={Boolean(h.heroTitleError)}
                onChange={(e) => h.setHeroTitleMr(e.target.value)}
                placeholder="उदा. संस्कृती, शिक्षण, आरोग्य"
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 ${
                  h.heroTitleError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
                }`}
                required
              />
              <InlineFieldError message={h.heroTitleError} />
            </div>
            <div>
              <label htmlFor="home-hero-title-en" className="block text-xs font-bold text-[#244A3A]">
                {lang === 'mr' ? 'मुख्य शीर्षक ओळ १ (English)' : 'Title Line 1 (English)'}
              </label>
              <p className="text-[11px] text-slate-500 mb-1.5">
                {lang === 'mr' ? 'The first prominent headline of the hero banner.' : 'The first prominent headline of the hero banner.'}
              </p>
              <input
                id="home-hero-title-en"
                name="heroTitleEn"
                type="text"
                value={h.heroTitleEn}
                onChange={(e) => h.setHeroTitleEn(e.target.value)}
                placeholder="e.g. Culture, Education, Healthcare"
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>

            <div>
              <label htmlFor="home-hero-subtitle-mr" className="block text-xs font-bold text-[#244A3A]">
                {lang === 'mr' ? 'उपशीर्षक ओळ २ (मराठी)' : 'Title Line 2 (Marathi)'}
              </label>
              <p className="text-[11px] text-slate-500 mb-1.5">
                {lang === 'mr' ? 'मुख्य बॅनरची दुसरी ठळक ओळ.' : 'The second prominent headline of the hero banner.'}
              </p>
              <input
                id="home-hero-subtitle-mr"
                name="heroSubtitleMr"
                type="text"
                value={h.heroSubtitleMr}
                onChange={(e) => h.setHeroSubtitleMr(e.target.value)}
                placeholder="उदा. आणि शाश्वत ग्रामीण विकास"
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 focus:border-[#244A3A]"
              />
            </div>
            <div>
              <label htmlFor="home-hero-subtitle-en" className="block text-xs font-bold text-[#244A3A]">
                {lang === 'mr' ? 'उपशीर्षक ओळ २ (English)' : 'Title Line 2 (English)'}
              </label>
              <p className="text-[11px] text-slate-500 mb-1.5">
                {lang === 'mr' ? 'The second prominent headline of the hero banner.' : 'The second prominent headline of the hero banner.'}
              </p>
              <input
                id="home-hero-subtitle-en"
                name="heroSubtitleEn"
                type="text"
                value={h.heroSubtitleEn}
                onChange={(e) => h.setHeroSubtitleEn(e.target.value)}
                placeholder="e.g. & Sustainable Rural Progress"
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="home-hero-tagline-mr" className="block text-xs font-bold text-[#244A3A]">
                {lang === 'mr' ? 'बॅनर टॅगलाईन / वर्णन (मराठी)' : 'Hero Tagline (Marathi)'}
              </label>
              <p className="text-[11px] text-slate-500 mb-1.5">
                {lang === 'mr' ? 'मुख्य बॅनरखाली दिसणारा परिच्छेद (वर्णन).' : 'The descriptive paragraph shown directly beneath the hero headlines.'}
              </p>
              <textarea
                id="home-hero-tagline-mr"
                name="heroTaglineMr"
                rows={3}
                value={h.heroTaglineMr}
                onChange={(e) => h.setHeroTaglineMr(e.target.value)}
                placeholder="उदा. ग्रामीण भागातील शिक्षण, सांस्कृतिक संवर्धन, आरोग्य, पर्यावरण आणि सामाजिक विकासासाठी समर्पित संस्था."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 focus:border-[#244A3A]"
              />
            </div>
            <div>
              <label htmlFor="home-hero-tagline-en" className="block text-xs font-bold text-[#244A3A]">
                {lang === 'mr' ? 'बॅनर टॅगलाईन / वर्णन (English)' : 'Hero Tagline (English)'}
              </label>
              <p className="text-[11px] text-slate-500 mb-1.5">
                {lang === 'mr' ? 'The descriptive paragraph shown directly beneath the hero headlines.' : 'The descriptive paragraph shown directly beneath the hero headlines.'}
              </p>
              <textarea
                id="home-hero-tagline-en"
                name="heroTaglineEn"
                rows={3}
                value={h.heroTaglineEn}
                onChange={(e) => h.setHeroTaglineEn(e.target.value)}
                placeholder="e.g. An institution wholeheartedly committed to quality schooling, cultural heritage preservation, public health, environment, and rural community upliftment."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A]/40 focus:border-[#244A3A]"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#244A3A]">
              <input
                type="checkbox"
                checked={h.isHeroPublished}
                onChange={(e) => h.setIsHeroPublished(e.target.checked)}
                className="rounded text-[#244A3A] focus:ring-0"
              />
              <span>{lang === 'mr' ? 'हा विभाग प्रकाशित ठेवा' : 'Keep this section published'}</span>
            </label>

            <button
              type="submit"
              disabled={h.isSavingHero}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {h.isSavingHero ? <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" /> : null}
              <span>{lang === 'mr' ? 'हिरो विभाग जतन करा' : 'Save Hero Section'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
