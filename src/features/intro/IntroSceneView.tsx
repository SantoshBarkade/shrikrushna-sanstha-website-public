import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { IntroSceneDefinition, IntroSceneId } from './introScenes';
import { LangMode } from '../../utils/i18n';

interface IntroSceneViewProps {
  scenes: IntroSceneDefinition[];
  activeIndex: number;
  mountedScenes: Record<IntroSceneId, boolean>;
  erroredScenes: Record<IntroSceneId, boolean>;
  direction: 'forward' | 'backward';
  isInitialEntry: boolean;
  firstSceneReady: boolean;
  lang: LangMode;
  reducedMotion: boolean;
  onFirstImageReady: () => void;
  onImageError: (sceneId: IntroSceneId) => void;
  onEnterWebsite: () => void;
}

export const IntroSceneView: React.FC<IntroSceneViewProps> = ({
  scenes,
  activeIndex,
  mountedScenes,
  erroredScenes,
  direction,
  isInitialEntry,
  firstSceneReady,
  lang,
  reducedMotion,
  onFirstImageReady,
  onImageError,
  onEnterWebsite,
}) => {
  const scene = scenes[activeIndex] || scenes[0];
  const copy = scene.copy[lang];
  const isSplitScene3 = scene.layoutMode === 'mobile-contained-split';
  const rootImgRef = useRef<HTMLImageElement | null>(null);
  const notifiedRootReadyRef = useRef(false);

  const settleFirstImage = (img: HTMLImageElement | null) => {
    if (notifiedRootReadyRef.current) return;
    notifiedRootReadyRef.current = true;
    const decodePromise =
      img && typeof img.decode === 'function'
        ? img.decode().catch(() => undefined)
        : Promise.resolve();
    decodePromise.then(() => {
      onFirstImageReady();
    });
  };

  // Handle cached/preloaded Scene 01 images whose load completed prior to React hydration
  useEffect(() => {
    const img = rootImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      settleFirstImage(img);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyTransitionClass =
    reducedMotion || isInitialEntry
      ? ''
      : direction === 'forward'
      ? 'intro-copy-forward'
      : 'intro-copy-backward';

  const pillars =
    scene.id === 'impact' && copy.description
      ? copy.description
          .split('·')
          .map((p) => p.trim())
          .filter(Boolean)
      : [];

  return (
    <div
      className={`intro-scene-stage relative w-full h-full flex flex-col justify-end overflow-hidden ${
        scene.id === 'roots' && !erroredScenes.roots && !firstSceneReady
          ? 'bg-transparent'
          : scene.id === 'roots' && !erroredScenes.roots
          ? 'bg-[#14191e]'
          : 'bg-[#101618]'
      }`}
    >
      {/* Atmospheric warm dusk-horizon fallback surface (opaque base prevents underlying crossfade bleed on portrait Scene 03) */}
      {(Boolean(erroredScenes[scene.id]) || isSplitScene3) && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none bg-[#061310] bg-[radial-gradient(ellipse_at_top_right,rgba(198,154,67,0.16),transparent_60%),radial-gradient(ellipse_at_bottom_left,rgba(14,42,36,0.92),#05110E)]"
        />
      )}

      {/* PERSISTENT FULL-BLEED PHOTOGRAPHY CROSSFADE STACK (Zero unmount/decode flash on transitions) */}
      {scenes.map((item, idx) => {
        const isActive = idx === activeIndex;
        const isErrored = Boolean(erroredScenes[item.id]);
        const shouldRenderLayer = !isErrored && (Boolean(mountedScenes[item.id]) || isActive);
        if (!shouldRenderLayer) return null;

        const isRootScene = item.id === 'roots';
        const isImpactFullbleed = item.layoutMode === 'mobile-contained-split';
        const kenBurnsClass =
          reducedMotion || !isActive
            ? ''
            : isRootScene && isInitialEntry
            ? 'intro-kenburns-initial'
            : 'intro-kenburns';

        const opacityTransitionClass =
          reducedMotion || (isInitialEntry && isRootScene)
            ? ''
            : 'transition-opacity duration-300 ease-out';

        const imgNode = (
          <img
            ref={isRootScene ? rootImgRef : undefined}
            src={item.imageSrc}
            alt={isActive ? copy.alt : ''}
            aria-hidden={!isActive || undefined}
            width={1376}
            height={768}
            decoding="async"
            fetchPriority={isRootScene ? 'high' : isActive ? 'auto' : 'low'}
            onLoad={(e) => {
              if (isRootScene) {
                settleFirstImage(e.currentTarget);
              }
            }}
            onError={() => onImageError(item.id)}
            className={`${isImpactFullbleed ? 'intro-scene3-fullbleed ' : ''}absolute inset-0 w-full h-full object-cover ${
              isImpactFullbleed ? 'object-center' : item.focalClass
            } select-none pointer-events-none ${opacityTransitionClass} ${
              isActive ? (isImpactFullbleed ? 'opacity-100 z-[2]' : 'opacity-100 z-[1]') : 'opacity-0 z-0'
            } ${kenBurnsClass}`}
          />
        );

        return item.mobileImageSrc ? (
          <picture key={item.id} className="contents">
            <source
              media="(max-width: 639px) and (orientation: portrait)"
              srcSet={item.mobileImageSrc}
              width={640}
              height={768}
            />
            {imgNode}
          </picture>
        ) : (
          <React.Fragment key={item.id}>{imgNode}</React.Fragment>
        );
      })}

      {/* PORTRAIT SCENE 03 CONTAINED 16:9 FRAME (Keeps all 4 pillars uncropped below landscape breakpoint) */}
      {isSplitScene3 && !erroredScenes.impact && (
        <div
          className={`intro-scene3-contained-wrap relative z-10 w-full px-3.5 sm:px-8 pt-[122px] min-[375px]:pt-[118px] sm:pt-[96px] pb-2 shrink-0 flex-col items-center justify-center ${
            reducedMotion ? '' : 'intro-card-enter'
          }`}
        >
          <div className="relative w-full max-w-[740px] aspect-video rounded-xl sm:rounded-2xl overflow-hidden border border-[#E5C17B]/35 shadow-[0_14px_36px_rgba(0,0,0,0.45)] bg-[#071512]">
            <img
              src={scene.imageSrc}
              alt={copy.alt}
              width={1376}
              height={768}
              decoding="async"
              fetchPriority="auto"
              onError={() => onImageError(scene.id)}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}

      {/* PER-SCENE LOCALIZED SCRIMS (Preserve sunlit clouds, faces, dancers & temple spire completely) */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none z-[2] ${
          reducedMotion ? '' : 'transition-opacity duration-300 ease-out'
        }`}
      >
        {scene.id === 'roots' && (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(4,12,10,0.74)_0%,rgba(4,12,10,0.28)_44%,transparent_72%)]" />
        )}

        {scene.id === 'vision' && (
          <div className="absolute inset-x-0 bottom-0 h-[38%] sm:h-[34%] bg-gradient-to-t from-[#040E0C]/90 via-[#040E0C]/52 via-52% to-transparent" />
        )}

        {scene.id === 'impact' && (
          <div className="intro-scene3-fullbleed absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-[#040E0C]/90 via-[#040E0C]/48 via-48% to-transparent" />
        )}

        {scene.id === 'invitation' && (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_54%,rgba(4,11,9,0.56)_0%,rgba(4,11,9,0.24)_42%,transparent_70%)]" />
        )}
      </div>

      {/* PER-SCENE EDITORIAL COMPOSITION (Keyed only on scene.id so MR<->EN swap never replays animations) */}
      {scene.id === 'invitation' ? (
        /* SCENE 04 — DISTINCTIVE CENTERED CEREMONIAL INVITATION */
        <div
          key={scene.id}
          className={`relative z-20 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 my-auto pt-28 sm:pt-28 pb-[88px] sm:pb-[108px] overflow-y-auto no-scrollbar ${copyTransitionClass}`}
        >
          <div className="max-w-[44rem] mx-auto flex flex-col items-center text-center space-y-3 sm:space-y-4">
            <div className="intro-stagger-1 inline-flex items-center gap-3 text-[11px] sm:text-xs font-semibold tracking-[0.14em] text-[#E5C17B] intro-body-shadow">
              <span
                aria-hidden="true"
                className="w-7 sm:w-12 h-[1px] bg-gradient-to-r from-transparent to-[#E5C17B]/85"
              />
              <span>{copy.kicker}</span>
              <span
                aria-hidden="true"
                className="w-7 sm:w-12 h-[1px] bg-gradient-to-l from-transparent to-[#E5C17B]/85"
              />
            </div>

            <h1 className="intro-stagger-2 font-serif font-extrabold tracking-normal text-[#FAF7F0] intro-heading-shadow text-[24px] min-[375px]:text-[27px] sm:text-[38px] lg:text-[46px] leading-[1.44] pt-[0.06em] max-w-[38rem]">
              {copy.heading}
            </h1>

            {copy.description && (
              <p className="intro-stagger-3 font-sans text-[13.5px] sm:text-[16.5px] leading-[1.6] text-[#FAF7F0]/86 max-w-[31rem] intro-body-shadow">
                {copy.description}
              </p>
            )}

            {copy.ctaLabel && (
              <div className="intro-stagger-4 pt-2 sm:pt-4">
                <button
                  type="button"
                  onClick={onEnterWebsite}
                  data-intro-enter-cta="true"
                  className="inline-flex items-center justify-center gap-3 pl-6 pr-4 sm:pl-8 sm:pr-5 py-3 sm:py-3.5 min-h-[50px] sm:min-h-[54px] rounded-full bg-gradient-to-r from-[#C82236] via-[#D92F43] to-[#BD1E31] hover:from-[#B71D2F] hover:to-[#9F1727] active:scale-[0.98] text-[#FAF7F0] ring-1 ring-[#E5C17B]/65 hover:ring-[#F5DC9B] text-sm sm:text-base font-bold shadow-[0_12px_30px_rgba(0,0,0,0.42)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF7F0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071512]"
                >
                  <span>{copy.ctaLabel}</span>
                  <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/18 border border-white/25 flex items-center justify-center group-hover:translate-x-0.5 transition-transform shrink-0">
                    <ArrowRight className="w-4 h-4 text-white" strokeWidth={2.1} />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : scene.id === 'vision' ? (
        /* SCENE 02 — LOWER-BAND ASYMMETRIC EDITORIAL PAIRING (Keep Community Faces 100% Clear) */
        <div
          key={scene.id}
          className={`relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-[68px] sm:pb-[82px] mt-auto pt-24 overflow-y-auto no-scrollbar ${copyTransitionClass}`}
        >
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2.5 md:gap-12">
            <div className="max-w-[36rem] space-y-1.5 sm:space-y-2.5">
              <div className="intro-stagger-1 inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-semibold tracking-[0.12em] text-[#E5C17B] intro-body-shadow">
                <span className="w-5 h-[1px] bg-[#E5C17B]/85" aria-hidden="true" />
                <span>{copy.kicker}</span>
              </div>
              <h1 className="intro-stagger-2 font-serif font-extrabold tracking-normal text-[#FAF7F0] intro-heading-shadow text-[22px] min-[375px]:text-[24px] sm:text-[32px] lg:text-[40px] leading-[1.44] pt-[0.06em]">
                {copy.heading}
              </h1>
            </div>

            {copy.description && (
              <p className="intro-stagger-3 font-sans text-[13.5px] sm:text-[15.5px] lg:text-[17px] leading-[1.58] text-[#FAF7F0]/88 max-w-[26rem] md:pb-1.5 intro-body-shadow">
                {copy.description}
              </p>
            )}
          </div>
        </div>
      ) : (
        /* SCENE 01 (ANCHORED LOWER-LEFT EARTH) & SCENE 03 (CONTAINED PORTRAIT / LOWER SHOWCASE) */
        <div
          key={scene.id}
          className={`relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-[68px] sm:pb-[84px] overflow-y-auto no-scrollbar ${
            isSplitScene3
              ? 'flex-1 min-h-0 flex flex-col justify-center sm:justify-end pt-3 sm:pt-20'
              : 'mt-auto pt-28 sm:pt-32'
          } ${copyTransitionClass}`}
        >
          <div
            className={`${
              isSplitScene3
                ? 'max-w-[44rem] space-y-2.5 sm:space-y-3 mx-auto sm:mx-0 text-center sm:text-left'
                : 'max-w-[40rem] space-y-2 sm:space-y-3'
            }`}
          >
            {/* Refined Typographic Eyebrow with Hairline Gold Rule (Zero pill chrome) */}
            <div
              className={`intro-stagger-1 flex items-center gap-2.5 ${
                isSplitScene3 ? 'justify-center sm:justify-start' : ''
              }`}
            >
              <span className="text-[11px] sm:text-xs font-semibold tracking-[0.12em] text-[#E5C17B] intro-body-shadow">
                {copy.kicker}
              </span>
              {!reducedMotion && (
                <span
                  aria-hidden="true"
                  className="intro-rule-draw inline-block w-10 h-[1px] bg-gradient-to-r from-[#E5C17B]/85 to-transparent"
                />
              )}
            </div>

            {/* Devanagari-Safe Serif Display Heading */}
            <h1
              className={`intro-stagger-2 font-serif font-extrabold tracking-normal text-[#FAF7F0] intro-heading-shadow pt-[0.06em] ${
                isSplitScene3
                  ? 'text-[22px] min-[375px]:text-[24px] sm:text-[32px] lg:text-[40px] leading-[1.44]'
                  : 'text-[23px] min-[375px]:text-[26px] sm:text-4xl lg:text-[44px] leading-[1.44]'
              }`}
            >
              {copy.heading}
            </h1>

            {/* Scene 03 Refined Editorial Pillar Index (No chunky rectangular chips) vs Scene 01 Quiet Address */}
            {scene.id === 'impact' && pillars.length > 0 ? (
              <div className="intro-stagger-3 flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1.5 pt-0.5 text-xs sm:text-[15px] font-medium text-[#FAF7F0]/90 intro-body-shadow">
                {pillars.map((pillar, idx) => (
                  <React.Fragment key={pillar}>
                    {idx > 0 && (
                      <span className="text-[#E5C17B] text-xs" aria-hidden="true">
                        •
                      </span>
                    )}
                    <span className="leading-[1.52]">{pillar}</span>
                  </React.Fragment>
                ))}
              </div>
            ) : (
              copy.description && (
                <p className="intro-stagger-3 font-sans text-[13px] sm:text-[16px] lg:text-[17.5px] leading-[1.58] text-[#FAF7F0]/86 max-w-xl intro-body-shadow">
                  {copy.description}
                </p>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
