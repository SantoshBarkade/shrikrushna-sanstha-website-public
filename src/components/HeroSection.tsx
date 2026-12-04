import React, { useMemo } from 'react';
import { useSanstha } from '../context/SansthaContext';
import { ArrowRight, FileText, GraduationCap, HeartPulse, Landmark, Sprout, Quote } from 'lucide-react';
import { motion } from 'motion/react';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';

export const HeroSection: React.FC = () => {
  const { setCurrentRoute, lang, siteSettings, state } = useSanstha();
  const reducedMotion = usePrefersReducedMotion();

  const fourPillars = [
    { id: 'education', titleMr: 'शिक्षण', titleEn: 'Education', descMr: 'गुणवत्तापूर्ण शिक्षण आणि विद्यार्थ्यांच्या सर्वांगीण विकासासाठी उपक्रम.', descEn: 'Quality education and holistic child development initiatives.', icon: GraduationCap, accent: '#0284C7', wash: 'from-[#0284C7] to-[#38BDF8]', route: 'initiatives' as const },
    { id: 'health', titleMr: 'आरोग्य', titleEn: 'Healthcare', descMr: 'ग्रामीण आरोग्य, जनजागृती आणि आरोग्य सेवा कार्यक्रम.', descEn: 'Rural healthcare camps, health awareness, and medical care programs.', icon: HeartPulse, accent: '#E11D48', wash: 'from-[#E11D48] to-[#FB7185]', route: 'initiatives' as const },
    { id: 'culture', titleMr: 'संस्कृती', titleEn: 'Culture', descMr: 'सांस्कृतिक वारसा संवर्धन आणि सामाजिक ऐक्य.', descEn: 'Preserving cultural heritage, arts, and community harmony.', icon: Landmark, accent: '#16A34A', wash: 'from-[#16A34A] to-[#4ADE80]', route: 'work' as const },
    { id: 'community', titleMr: 'समुदाय', titleEn: 'Community', descMr: 'शाश्वत ग्रामीण विकास आणि समुदाय सहयोग वाढविणे.', descEn: 'Sustainable rural progress and empowering community leadership.', icon: Sprout, accent: '#D97706', wash: 'from-[#D97706] to-[#FBBF24]', route: 'initiatives' as const },
  ];

  // Dynamic settings from CMS (site_settings table) with guaranteed canonical fallbacks
  const dotColors = ['bg-[#E52E3D]', 'bg-[#38BDF8]', 'bg-[#4ADE80]', 'bg-[#FBBF24]'];

  const rawBadgeSetting = siteSettings?.hero_badge?.[lang]?.trim();
  const badgeSegments = useMemo(() => {
    const fallbackSegments =
      lang === 'mr'
        ? ['ग्रामीण परिवर्तन', 'सांस्कृतिक समृद्धी', 'सर्वांगीण विकास']
        : ['Rural Transformation', 'Cultural Heritage', 'Holistic Progress'];

    if (!rawBadgeSetting || rawBadgeSetting.length === 0) {
      return fallbackSegments;
    }
    if (rawBadgeSetting.includes('•')) {
      const parts = rawBadgeSetting
        .split('•')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
      return parts.length > 0 ? parts : fallbackSegments;
    }
    return [rawBadgeSetting];
  }, [rawBadgeSetting, lang]);

  // Dynamic CMS sections configured for Home page
  const heroSec = useMemo(
    () =>
      (state.pageSections || []).find(
        (s) => s.pageSlug === 'home' && s.sectionKey === 'hero' && s.isPublished
      ),
    [state.pageSections]
  );

  const heroTitleLine1 =
    (lang === 'mr' ? heroSec?.titleMr?.trim() : heroSec?.titleEn?.trim()) ||
    (lang === 'mr' ? 'संस्कृती, शिक्षण, आरोग्य' : 'Culture, Education, Healthcare');

  const heroTitleLine2 =
    (lang === 'mr' ? heroSec?.subtitleMr?.trim() : heroSec?.subtitleEn?.trim()) ||
    (lang === 'mr' ? 'आणि शाश्वत ग्रामीण विकास' : '& Sustainable Rural Progress');

  const heroTagline =
    (lang === 'mr' ? heroSec?.contentMr?.trim() : heroSec?.contentEn?.trim()) ||
    (lang === 'mr'
      ? 'ग्रामीण भागातील शिक्षण, सांस्कृतिक संवर्धन, आरोग्य, पर्यावरण आणि सामाजिक विकासासाठी समर्पित संस्था.'
      : 'An institution wholeheartedly committed to quality schooling, cultural heritage preservation, public health, environment, and rural community upliftment.');

  return (
    <section
      className="relative overflow-hidden min-h-[480px] sm:min-h-[560px] lg:min-h-[clamp(580px,calc(100svh-116px),800px)] flex flex-col justify-end"
      aria-label="मुख्य परिचय"
    >
      {/* Cinematic rural Maharashtra village background image */}
      <img
        src="/hero-village-bg.jpg"
        alt="श्रीकृष्ण संस्था - ग्रामीण महाराष्ट्र"
        width={1920}
        height={1080}
        className="absolute inset-0 w-full h-full object-cover object-[60%_35%] md:object-center pointer-events-none select-none"
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />
      {/* Balanced readability scrim preserving sunrise sky, hills & village temple visibility */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/48 to-black/78 md:bg-gradient-to-r md:from-black/78 md:via-black/42 md:to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15 pointer-events-none" />

      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10 w-full pt-12 pb-6 sm:pt-12 sm:pb-10 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-end">
          <div className="lg:col-span-8 space-y-4 sm:space-y-6">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex flex-wrap items-center gap-2 sm:gap-3 px-3.5 sm:px-4 py-1.5 rounded-xl sm:rounded-full text-xs font-semibold text-white bg-[#102B46]/85 border border-white/20 shadow-md backdrop-blur-sm max-w-full"
            >
              {badgeSegments.map((segment, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-white/40 hidden sm:inline">•</span>}
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${dotColors[idx % dotColors.length]}`} />
                    {segment}
                  </span>
                </React.Fragment>
              ))}
            </motion.div>

            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08 }}
              className="text-balance text-[26px] sm:text-4xl md:text-5xl lg:text-[48px] font-serif font-extrabold text-white tracking-normal leading-[1.2] drop-shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
            >
              <span className="block">{heroTitleLine1}</span>
              <span className="block mt-1.5">{heroTitleLine2}</span>
              <span className="inline-flex flex-wrap items-center gap-2.5 mt-3">
                <span className="inline-block px-3.5 py-0.5 rounded-md bg-[#D92F43] text-white shadow-sm text-2xl sm:text-3xl md:text-4xl">
                  {lang === 'mr' ? 'एकत्रितपणे' : 'Together'}
                </span>
                <span className="text-white/95 text-xl sm:text-2xl md:text-3xl font-medium">
                  {lang === 'mr' ? 'सर्वांच्या विकासासाठी' : 'for Collective Growth'}
                </span>
              </span>
            </motion.h1>

            <p className="text-base sm:text-lg text-white/95 font-sans leading-relaxed max-w-xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
              {heroTagline}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5 pt-1">
              <button
                onClick={() => {
                  setCurrentRoute('work');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="relative inline-flex items-center justify-center gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 bg-white hover:bg-[#F8F5EC] text-[#123D35] border border-white/90 text-sm sm:text-[15px] font-bold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer group overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>{lang === 'mr' ? 'आमचे कार्य पाहा' : 'View Our Work'}</span>
                <ArrowRight className="w-4 h-4 text-[#123D35] group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => {
                  setCurrentRoute('about');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 bg-[#D92F43] hover:bg-[#B82233] text-white border border-[#D92F43] hover:border-[#B82233] text-sm sm:text-[15px] font-bold rounded-lg shadow-md transition-colors duration-200 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <FileText className="w-4 h-4" />
                <span>{lang === 'mr' ? 'संस्थेविषयी सविस्तर माहिती' : 'About the Sanstha'}</span>
              </button>
            </div>
          </div>

          {/* Quote Card placed cleanly at bottom-right */}
          <div className="lg:col-span-4 flex justify-start lg:justify-end items-end pb-1">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="bg-white/96 backdrop-blur-sm p-4 sm:p-5 rounded-xl shadow-[0_14px_34px_-10px_rgba(16,43,70,0.22)] border border-[#E6DFCE] max-w-[360px] w-full"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#123D35]/[0.08] flex items-center justify-center shrink-0">
                  <Quote className="w-4 h-4 text-[#123D35]" />
                </div>
                <div>
                  <p className="font-serif font-bold text-xs sm:text-[13px] text-[#123D35] leading-snug">
                    {lang === 'mr'
                      ? '“॥ सेवा परमो धर्मः • ग्रामविकास हाच उज्ज्वल भविष्याचा पाया ॥”'
                      : '“Service is Supreme Duty • Rural Development is the Foundation of a Bright Future”'}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="w-6 h-[2px] bg-[#C69A43] rounded-full" />
                    <span className="text-[11px] text-[#64748B] font-medium">
                      {lang === 'mr' ? 'संस्थेचे ब्रीदवाक्य' : 'Institutional Motto'}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Four Pillars */}
        <div className="mt-6 sm:mt-10 lg:mt-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {fourPillars.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <motion.button
                  key={pillar.id}
                  type="button"
                  initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 + index * 0.04 }}
                  whileHover={reducedMotion ? undefined : { y: -3 }}
                  onClick={() => {
                    setCurrentRoute(pillar.route);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group text-left rounded-xl bg-white/95 backdrop-blur-sm border border-white/90 shadow-[0_12px_28px_rgba(16,43,70,0.10)] p-3 sm:p-5 cursor-pointer transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#123D35]/30 hover:shadow-[0_18px_38px_rgba(16,43,70,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123D35] flex flex-col justify-between min-w-0"
                  aria-label={`${lang === 'mr' ? pillar.titleMr : pillar.titleEn}`}
                >
                  <div className="flex items-center justify-between gap-2 sm:gap-3 mb-2 sm:mb-3">
                    <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-tr ${pillar.wash} text-white flex items-center justify-center shadow-md shrink-0`}>
                      <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" style={{ color: pillar.accent }} />
                  </div>
                  <div>
                    <h2 className="font-serif font-bold text-sm sm:text-lg text-[#071D43] leading-snug">{lang === 'mr' ? pillar.titleMr : pillar.titleEn}</h2>
                    <p className="text-[11px] sm:text-[13px] text-slate-600 leading-snug sm:leading-relaxed mt-1 sm:mt-1.5 line-clamp-2 sm:line-clamp-none">
                      {lang === 'mr' ? pillar.descMr : pillar.descEn}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
