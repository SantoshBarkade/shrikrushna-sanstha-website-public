import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, SkipForward } from 'lucide-react';
import { SansthaLogo } from '../../components/SansthaLogo';
import { LangMode } from '../../utils/i18n';
import { INTRO_SCENES, INTRO_CONTROLS, IntroSceneId } from './introScenes';
import { IntroSceneView } from './IntroSceneView';
import './intro.css';

interface IntroExperienceProps {
  initialLang: LangMode;
  onFirstSceneReady?: () => void;
  onComplete: () => void;
  onSkip: () => void;
}

const getInitialReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export const IntroExperience: React.FC<IntroExperienceProps> = React.memo(({
  initialLang,
  onFirstSceneReady,
  onComplete,
  onSkip,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [navDirection, setNavDirection] = useState<'forward' | 'backward'>('forward');
  const [hasNavigated, setHasNavigated] = useState(false);
  // Scoped intro language starts from saved website preference without altering SansthaContext
  const [introLang, setIntroLang] = useState<LangMode>(initialLang);
  const [firstSceneLoaded, setFirstSceneLoaded] = useState(false);
  const [mountedScenes, setMountedScenes] = useState<Record<IntroSceneId, boolean>>({
    roots: true,
    vision: false,
    impact: false,
    invitation: false,
  });
  const [erroredScenes, setErroredScenes] = useState<Record<IntroSceneId, boolean>>({
    roots: false,
    vision: false,
    impact: false,
    invitation: false,
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(getInitialReducedMotion);
  const [hasBootBackdrop] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.hasAttribute('data-intro-boot')
  );

  const preloadedUrlsRef = useRef<Set<string>>(new Set([INTRO_SCENES[0].imageSrc]));
  const onFirstSceneReadyRef = useRef(onFirstSceneReady);
  onFirstSceneReadyRef.current = onFirstSceneReady;
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const currentScene = INTRO_SCENES[activeIndex] || INTRO_SCENES[0];
  const controls = INTRO_CONTROLS[introLang];
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === INTRO_SCENES.length - 1;
  const timelineRatio =
    INTRO_SCENES.length > 1 ? activeIndex / (INTRO_SCENES.length - 1) : 0;

  const handleFirstImageReady = useCallback(() => {
    setFirstSceneLoaded(true);
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          onFirstSceneReadyRef.current?.();
        });
      });
    } else {
      onFirstSceneReadyRef.current?.();
    }
  }, []);

  // Safety fallback ensures Scene 02-04 preloading begins even if Scene 01 is slow/blocked
  useEffect(() => {
    if (firstSceneLoaded) return;
    const fallbackTimer = window.setTimeout(() => {
      setFirstSceneLoaded(true);
    }, 1400);
    return () => window.clearTimeout(fallbackTimer);
  }, [firstSceneLoaded]);

  // Progressive background preload & pre-decode queue: Scene 01 gets uncontested priority,
  // then remaining scenes decode one-by-one into memory for stutter-free crossfades
  useEffect(() => {
    if (!firstSceneLoaded) return;
    let cancelled = false;
    let idleTimer: number | undefined;

    const remainingOrder = [
      ...INTRO_SCENES.slice(activeIndex + 1),
      ...INTRO_SCENES.slice(1, activeIndex + 1),
    ].filter((s) => s.id !== 'roots' && !preloadedUrlsRef.current.has(s.imageSrc));

    const queueNext = (idx: number) => {
      if (cancelled || idx >= remainingOrder.length) return;
      const target = remainingOrder[idx];
      preloadedUrlsRef.current.add(target.imageSrc);

      const img = new Image();
      img.decoding = 'async';
      const settle = () => {
        if (cancelled) return;
        setMountedScenes((prev) => (prev[target.id] ? prev : { ...prev, [target.id]: true }));
        idleTimer = window.setTimeout(() => queueNext(idx + 1), 60);
      };
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => undefined).then(settle);
        } else {
          settle();
        }
      };
      img.onerror = () => {
        if (cancelled) return;
        idleTimer = window.setTimeout(() => queueNext(idx + 1), 60);
      };
      img.src = target.imageSrc;
    };

    idleTimer = window.setTimeout(() => queueNext(0), 60);

    return () => {
      cancelled = true;
      if (idleTimer !== undefined) {
        window.clearTimeout(idleTimer);
      }
    };
  }, [activeIndex, firstSceneLoaded]);

  // Lock background page scroll cleanly while the full-viewport intro is presented
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusRaf = window.requestAnimationFrame(() => {
      containerRef.current?.focus({ preventScroll: true });
    });
    return () => {
      window.cancelAnimationFrame(focusRaf);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const goToIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(INTRO_SCENES.length - 1, nextIdx));
      if (clamped === activeIndex) return;
      const targetScene = INTRO_SCENES[clamped];
      if (targetScene) {
        setMountedScenes((prev) => (prev[targetScene.id] ? prev : { ...prev, [targetScene.id]: true }));
      }
      setHasNavigated(true);
      setNavDirection(clamped > activeIndex ? 'forward' : 'backward');
      setActiveIndex(clamped);
    },
    [activeIndex]
  );

  const handleNext = useCallback(() => {
    goToIndex(activeIndex + 1);
  }, [activeIndex, goToIndex]);

  const handlePrev = useCallback(() => {
    goToIndex(activeIndex - 1);
  }, [activeIndex, goToIndex]);

  // Intentional keyboard nav: ArrowLeft/ArrowRight step scenes; Escape never accidentally skips
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') {
        if (activeIndex < INTRO_SCENES.length - 1) {
          e.preventDefault();
          handleNext();
        }
      } else if (e.key === 'ArrowLeft') {
        if (activeIndex > 0) {
          e.preventDefault();
          handlePrev();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, handleNext, handlePrev]);

  const handleSceneError = useCallback((sceneId: IntroSceneId) => {
    setErroredScenes((prev) => (prev[sceneId] ? prev : { ...prev, [sceneId]: true }));
    if (sceneId === 'roots') {
      setFirstSceneLoaded(true);
      onFirstSceneReadyRef.current?.();
    }
  }, []);

  const chromeEnterClass = reducedMotion ? '' : 'intro-chrome-enter';

  return (
    <div
      ref={containerRef}
      lang={introLang}
      tabIndex={-1}
      role="region"
      aria-label={controls.regionLabel}
      data-intro-experience="true"
      className={`fixed inset-0 z-50 h-dvh w-full text-[#FAF7F0] flex flex-col select-none focus:outline-none overflow-hidden ${
        hasBootBackdrop && currentScene.id === 'roots' && !erroredScenes.roots && !firstSceneLoaded
          ? 'bg-transparent'
          : 'bg-[#101618]'
      }`}
    >
      {/* MINIMALIST FLOATING EDITORIAL TOP BAR (Bare Official Logo + Restrained Utility Actions) */}
      <header
        className={`absolute top-0 inset-x-0 z-30 pointer-events-none bg-gradient-to-b from-black/48 via-black/14 to-transparent pb-8 ${chromeEnterClass}`}
      >
        <div className="max-w-[1440px] mx-auto px-3.5 sm:px-8 lg:px-12 pt-3 sm:pt-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-6 pointer-events-auto">
          {/* Official Unboxed Institution Logo & Verified Address */}
          <div className="order-2 sm:order-1 min-w-0">
            <SansthaLogo
              variant="white"
              lang={introLang}
              compact
              bare
              className="intro-logo-shadow"
            />
          </div>

          {/* Right Utility Group: Scoped Language Toggle & Restrained Skip Action */}
          <div className="order-1 sm:order-2 flex items-center justify-end gap-2 sm:gap-3 shrink-0">
            <div
              className="inline-flex items-center rounded-full border border-white/25 bg-[#091614]/62 p-0.5 text-[11px] sm:text-xs"
              role="group"
              aria-label={introLang === 'mr' ? 'परिचय भाषा निवडा' : 'Intro language selector'}
            >
              <button
                type="button"
                onClick={() => setIntroLang('mr')}
                aria-pressed={introLang === 'mr'}
                className={`px-2.5 sm:px-3 py-1 min-h-[30px] rounded-full font-medium transition-[background-color,color] duration-200 cursor-pointer whitespace-nowrap ${
                  introLang === 'mr'
                    ? 'bg-[#FAF7F0] text-[#123D35] font-bold shadow-2xs'
                    : 'text-[#FAF7F0]/85 hover:text-white'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setIntroLang('en')}
                aria-pressed={introLang === 'en'}
                className={`px-2.5 sm:px-3 py-1 min-h-[30px] rounded-full font-medium transition-[background-color,color] duration-200 cursor-pointer whitespace-nowrap ${
                  introLang === 'en'
                    ? 'bg-[#FAF7F0] text-[#123D35] font-bold shadow-2xs'
                    : 'text-[#FAF7F0]/85 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onSkip}
              aria-label={controls.skipAria}
              data-intro-skip="true"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 min-h-[36px] rounded-full bg-[#091614]/62 hover:bg-[#0D211D]/86 active:scale-[0.98] border border-white/25 hover:border-[#E5C17B]/70 text-[#FAF7F0]/95 hover:text-white text-xs sm:text-[13px] font-medium transition-[transform,background-color,border-color,color] duration-200 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B]"
            >
              <span>{controls.skipLabel}</span>
              <SkipForward className="w-3.5 h-3.5 shrink-0 text-[#E5C17B]" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </header>

      {/* ACTIVE SCENE STAGE */}
      <main className="relative flex-1 min-h-0 w-full h-full">
        <IntroSceneView
          scenes={INTRO_SCENES}
          activeIndex={activeIndex}
          mountedScenes={mountedScenes}
          erroredScenes={erroredScenes}
          direction={navDirection}
          isInitialEntry={!hasNavigated && activeIndex === 0}
          firstSceneReady={firstSceneLoaded}
          lang={introLang}
          reducedMotion={reducedMotion}
          onFirstImageReady={handleFirstImageReady}
          onImageError={handleSceneError}
          onEnterWebsite={onComplete}
        />
      </main>

      {/* FLOATING OPEN-AIR EDITORIAL TIMELINE & SCENE NAVIGATION */}
      <footer
        className={`absolute bottom-0 inset-x-0 z-30 pointer-events-none bg-gradient-to-t from-[#040D0B]/80 via-[#040D0B]/36 via-55% to-transparent pt-8 sm:pt-10 px-3 sm:px-8 lg:px-12 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${chromeEnterClass}`}
      >
        <div className="max-w-[1360px] mx-auto pointer-events-auto flex items-center justify-between gap-2 sm:gap-6">
          {/* Left: Previous Control */}
          <button
            type="button"
            onClick={handlePrev}
            disabled={isFirst}
            data-intro-prev="true"
            className={`inline-flex items-center gap-1 px-2 sm:px-3 py-2 min-h-[42px] rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 intro-body-shadow transition-[transform,color] duration-200 ${
              isFirst
                ? 'text-white/30 cursor-not-allowed'
                : 'text-[#FAF7F0]/92 hover:text-[#E5C17B] active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B]'
            }`}
          >
            <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={1.85} />
            <span>{controls.prevLabel}</span>
          </button>

          {/* Center: Continuous Hairline Architectural Gold Timeline (GPU scaleX fill) */}
          <div
            className="relative flex-1 max-w-[136px] min-[375px]:max-w-[172px] sm:max-w-[300px] md:max-w-[360px] h-[38px] flex items-center"
            role="tablist"
            aria-label={controls.progressLabel}
          >
            {/* Base Fine Hairline Rail */}
            <span
              aria-hidden="true"
              className="absolute inset-x-2.5 sm:inset-x-3 top-1/2 -translate-y-1/2 h-[1.5px] bg-white/22 rounded-full pointer-events-none overflow-hidden"
            >
              {/* GPU-composited Gold Illumination Fill */}
              <span
                className={`block w-full h-full origin-left rounded-full bg-gradient-to-r from-[#C69A43]/80 via-[#E5C17B] to-[#F5DC9B] ${
                  reducedMotion ? 'transition-none' : 'transition-transform duration-[320ms] ease-out'
                }`}
                style={{ transform: `scaleX(${timelineRatio})` }}
              />
            </span>

            {/* Interactive Chapter Notches Positioned Along the Single Rail */}
            <div className="relative z-10 w-full flex items-center justify-between">
              {INTRO_SCENES.map((scene, idx) => {
                const isActive = idx === activeIndex;
                const isCompleted = idx < activeIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`${controls.goToScenePrefix} ${scene.stepNumber}`}
                    onClick={() => goToIndex(idx)}
                    className="min-w-[24px] sm:min-w-[32px] min-h-[38px] inline-flex items-center justify-center cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B] rounded-full"
                  >
                    {isActive ? (
                      <span
                        className={`w-2.5 h-2.5 rotate-45 bg-[#E5C17B] ring-2 ring-[#E5C17B]/30 ${
                          reducedMotion ? '' : 'transition-transform duration-200'
                        }`}
                      />
                    ) : isCompleted ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E5C17B]/85 group-hover:scale-125 transition-transform duration-150" />
                    ) : (
                      <span className="w-[1.5px] h-2.5 rounded-full bg-white/38 group-hover:bg-white/85 group-hover:scale-y-125 transition-[transform,background-color] duration-150" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Lightweight Gold-Hairline Continue Action (Scenes 01-03) or Quiet Website Shortcut (Scene 04) */}
          {!isLast ? (
            <button
              type="button"
              onClick={handleNext}
              data-intro-next="true"
              className="inline-flex items-center gap-1 sm:gap-1.5 px-3 sm:px-5 py-2 min-h-[40px] sm:min-h-[42px] rounded-full bg-[#091614]/65 hover:bg-[#123D35]/88 active:scale-[0.98] border border-[#E5C17B]/70 text-[#FAF7F0] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-[transform,background-color,border-color] duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5DC9B]"
            >
              <span>{controls.nextLabel}</span>
              <ChevronRight className="w-4 h-4 shrink-0 text-[#E5C17B]" strokeWidth={1.9} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              data-intro-footer-enter="true"
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-2 min-h-[40px] sm:min-h-[42px] rounded-full text-[#FAF7F0]/82 hover:text-[#E5C17B] active:scale-[0.98] text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 intro-body-shadow transition-[transform,color] duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B]"
            >
              <span>{introLang === 'mr' ? 'संकेतस्थळ' : 'Website'}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#E5C17B]" strokeWidth={1.9} />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
});
IntroExperience.displayName = 'IntroExperience';
