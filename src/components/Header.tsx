import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSanstha } from '../context/SansthaContext';
import { PageRoute } from '../types';
import { SansthaLogo, SansthaEmblemSvg } from './SansthaLogo';
import { useFocusTrap } from '../utils/useFocusTrap';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';
import { ChevronLeft, ChevronRight, Menu, Phone, X } from 'lucide-react';

interface NavRouteEntry {
  id: PageRoute;
  label: string;
}

export const Header: React.FC = () => {
  const { currentRoute, setCurrentRoute, lang, setLang, t } = useSanstha();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMastheadCollapsed, setIsMastheadCollapsed] = useState(false);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const [mobileHeaderHeights, setMobileHeaderHeights] = useState({ total: 108, tier1: 58 });
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const reducedMotion = usePrefersReducedMotion();
  const headerRef = useRef<HTMLElement | null>(null);
  const tier1Ref = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const activeRouteBtnRef = useRef<HTMLButtonElement | null>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastScrollYRef = useRef(0);
  const directionRef = useRef<'up' | 'down' | null>(null);
  const reversalYRef = useRef(0);
  const lockUntilRef = useRef(0);
  const collapsedRef = useRef(false);

  const mobileDrawerRef = useFocusTrap<HTMLDivElement>({
    isOpen: mobileMenuOpen,
    onClose: () => setMobileMenuOpen(false),
    initialFocusRef: drawerCloseBtnRef,
    returnFocus: true,
    lockScroll: true,
    closeOnEscape: true,
  });

  // Measure Tier 1 and total header height so mobile collapse translates via GPU with 0px layout shift
  useEffect(() => {
    const measureHeader = () => {
      const mobile = window.innerWidth < 640;
      setIsMobileViewport(mobile);
      if (!mobile) {
        collapsedRef.current = false;
        setIsMastheadCollapsed(false);
        return;
      }
      const headerEl = headerRef.current;
      const tier1El = tier1Ref.current;
      if (!headerEl || !tier1El) return;
      const total = Math.round(headerEl.getBoundingClientRect().height);
      const tier1 = Math.round(tier1El.getBoundingClientRect().height);
      if (total > 0 && tier1 > 0) {
        setMobileHeaderHeights((prev) =>
          prev.total === total && prev.tier1 === tier1 ? prev : { total, tier1 }
        );
      }
    };

    measureHeader();
    window.addEventListener('resize', measureHeader, { passive: true });
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureHeader);
      if (headerRef.current) ro.observe(headerRef.current);
      if (tier1Ref.current) ro.observe(tier1Ref.current);
    }
    const fontSet = typeof document !== 'undefined' ? document.fonts : undefined;
    fontSet?.ready?.then(measureHeader).catch(() => {});

    return () => {
      window.removeEventListener('resize', measureHeader);
      ro?.disconnect();
    };
  }, [lang]);

  useEffect(() => {
    let rafId = 0;

    const evaluateScroll = () => {
      rafId = 0;
      const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const nextScrolled = y > 16;
      setIsScrolled((prev) => (prev !== nextScrolled ? nextScrolled : prev));

      if (window.innerWidth >= 640) {
        if (collapsedRef.current) {
          collapsedRef.current = false;
          setIsMastheadCollapsed(false);
        }
        lastScrollYRef.current = y;
        reversalYRef.current = y;
        directionRef.current = null;
        return;
      }

      const prevY = lastScrollYRef.current;
      const frameDelta = y - prevY;
      lastScrollYRef.current = y;

      // Always restore reliably when back at top of page
      if (y <= 16) {
        if (collapsedRef.current) {
          collapsedRef.current = false;
          setIsMastheadCollapsed(false);
        }
        directionRef.current = null;
        reversalYRef.current = y;
        return;
      }

      // Filter sub-3px touch jitter on Android displays
      if (Math.abs(frameDelta) < 3) return;

      const stepDir = frameDelta > 0 ? 'down' : 'up';
      if (directionRef.current !== stepDir) {
        directionRef.current = stepDir;
        reversalYRef.current = prevY;
      }

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now < lockUntilRef.current) return;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const nearBottomBounce = maxScroll > 200 && y >= maxScroll - 64;

      if (
        stepDir === 'down' &&
        !collapsedRef.current &&
        y >= 110 &&
        y - reversalYRef.current >= 36
      ) {
        collapsedRef.current = true;
        setIsMastheadCollapsed(true);
        lockUntilRef.current = now + 280;
        reversalYRef.current = y;
      } else if (
        stepDir === 'up' &&
        collapsedRef.current &&
        !nearBottomBounce &&
        reversalYRef.current - y >= 44
      ) {
        collapsedRef.current = false;
        setIsMastheadCollapsed(false);
        lockUntilRef.current = now + 280;
        reversalYRef.current = y;
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(evaluateScroll);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const overflow = scrollWidth - clientWidth > 2;
    setHasHorizontalOverflow(overflow);
    setCanScrollLeft(overflow && scrollLeft > 2);
    setCanScrollRight(overflow && scrollLeft < scrollWidth - clientWidth - 2);
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const rafId = window.requestAnimationFrame(updateScrollState);
    const onResize = () => updateScrollState();

    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', onResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollState);
      observer.observe(el);
    }

    const fontSet = typeof document !== 'undefined' ? document.fonts : undefined;
    if (fontSet?.ready) {
      fontSet.ready.then(updateScrollState).catch(() => {});
    }
    fontSet?.addEventListener?.('loadingdone', updateScrollState);
    const settleTimer = window.setTimeout(updateScrollState, 180);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', onResize);
      fontSet?.removeEventListener?.('loadingdone', updateScrollState);
      observer?.disconnect();
    };
  }, [updateScrollState, lang]);

  // Automatically reveal active route horizontally without triggering vertical scroll jumps
  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeBtn = activeRouteBtnRef.current;
    if (!container || !activeBtn) return;

    const rafId = window.requestAnimationFrame(() => {
      updateScrollState();
      const { scrollLeft, scrollWidth, clientWidth } = container;
      if (scrollWidth <= clientWidth + 2) return;

      const btnLeft = activeBtn.offsetLeft;
      const btnRight = btnLeft + activeBtn.offsetWidth;
      const isVisible = btnLeft >= scrollLeft + 4 && btnRight <= scrollLeft + clientWidth - 4;

      if (!isVisible) {
        const centeredLeft = Math.max(
          0,
          Math.min(
            scrollWidth - clientWidth,
            btnLeft - (clientWidth - activeBtn.offsetWidth) / 2
          )
        );
        container.scrollTo({
          left: centeredLeft,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [currentRoute, lang, reducedMotion, updateScrollState]);

  const handleHorizontalStep = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.55));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleNavClick = (route: PageRoute) => {
    setCurrentRoute(route);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const navLabels = t.nav as Record<string, string>;
  const schemesLabel = navLabels.schemes || (lang === 'mr' ? 'शासकीय योजना' : 'Govt Schemes');
  const volunteersLabel = navLabels.volunteer || (lang === 'mr' ? 'स्वयंसेवक' : 'Volunteers');
  const contactLabel = navLabels.contact || (lang === 'mr' ? 'संपर्क' : 'Contact');
  const contactCtaLabel = lang === 'mr' ? 'संपर्क साधा' : 'Contact Us';
  const adminPortalLabel = t.nav.admin || (lang === 'mr' ? 'अ‍ॅडमिन' : 'Admin');

  // Ordered per institutional architecture without dropdown hiding
  const navItems: NavRouteEntry[] = [
    { id: 'home', label: navLabels.home || (lang === 'mr' ? 'मुखपृष्ठ' : 'Home') },
    { id: 'about', label: t.nav.about },
    { id: 'initiatives', label: t.nav.initiatives },
    { id: 'schemes', label: schemesLabel },
    { id: 'work', label: t.nav.work },
    { id: 'gallery', label: t.nav.gallery },
    { id: 'videos', label: t.nav.videos },
    { id: 'reports', label: t.nav.reports },
    { id: 'news', label: t.nav.news },
    { id: 'officials', label: t.nav.officials },
    { id: 'volunteer', label: volunteersLabel },
    { id: 'contact', label: contactLabel },
  ];

  const isRouteActive = (route: PageRoute) =>
    route === 'news' ? currentRoute === 'news' || currentRoute === 'events' : currentRoute === route;

  const mobileSections: { heading: string; links: NavRouteEntry[] }[] = [
    {
      heading: lang === 'mr' ? 'संस्था व कार्य' : 'Institution & Programs',
      links: navItems.slice(0, 5),
    },
    {
      heading: lang === 'mr' ? 'मीडिया व प्रकाशने' : 'Media & Publications',
      links: navItems.slice(5, 9),
    },
    {
      heading: lang === 'mr' ? 'विभाग व सहभाग' : 'Departments & Outreach',
      links: navItems.slice(9, 12),
    },
  ];

  const handleHorizontalKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('button[data-nav-route-btn="true"]')
    );
    if (buttons.length === 0) return;

    const currentIdx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowRight' && currentIdx >= 0) {
      e.preventDefault();
      buttons[Math.min(buttons.length - 1, currentIdx + 1)].focus();
    } else if (e.key === 'ArrowLeft' && currentIdx >= 0) {
      e.preventDefault();
      buttons[Math.max(0, currentIdx - 1)].focus();
    } else if (e.key === 'Home' && currentIdx >= 0) {
      e.preventDefault();
      buttons[0].focus();
    } else if (e.key === 'End' && currentIdx >= 0) {
      e.preventDefault();
      buttons[buttons.length - 1].focus();
    }
  };

  const renderLanguageSwitch = (compact = false) => (
    <div
      className="inline-flex items-center rounded-md border border-slate-300 bg-white p-0.5 text-[11px] sm:text-xs lg:text-[13px] font-sans shadow-2xs shrink-0"
      role="group"
      aria-label={lang === 'mr' ? 'भाषा निवडा' : 'Language Selector'}
    >
      <button
        type="button"
        onClick={() => setLang('mr')}
        aria-pressed={lang === 'mr'}
        className={`${
          compact ? 'px-2.5 py-1.5 min-h-[36px] min-w-[36px]' : 'px-2.5 lg:px-3 py-1.5 min-h-[36px]'
        } rounded-[4px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          lang === 'mr'
            ? 'bg-[#075A96] text-white'
            : 'text-[#475569] hover:text-[#102B46]'
        }`}
      >
        मराठी
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`${
          compact ? 'px-2.5 py-1.5 min-h-[36px] min-w-[36px]' : 'px-2.5 lg:px-3 py-1.5 min-h-[36px]'
        } rounded-[4px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          lang === 'en'
            ? 'bg-[#075A96] text-white'
            : 'text-[#475569] hover:text-[#102B46]'
        }`}
      >
        EN
      </button>
    </div>
  );

  const navMaskClass =
    canScrollLeft && canScrollRight
      ? 'nav-mask-both'
      : canScrollRight
      ? 'nav-mask-right'
      : canScrollLeft
      ? 'nav-mask-left'
      : '';

  return (
    <>
      {/* Constant-height mobile spacer keeps flow & scrollY invariant when Tier 1 GPU-translates offscreen */}
      <div
        aria-hidden="true"
        className="sm:hidden shrink-0"
        style={{ height: `${mobileHeaderHeights.total}px` }}
      />

      <header
        ref={headerRef}
        style={{
          transform:
            isMobileViewport && isMastheadCollapsed
              ? `translate3d(0, -${mobileHeaderHeights.tier1}px, 0)`
              : 'translate3d(0, 0, 0)',
        }}
        className={`fixed top-0 left-0 right-0 sm:sticky sm:!transform-none z-40 will-change-transform ${
          reducedMotion ? '' : 'transition-[transform,box-shadow] duration-200 ease-out'
        } ${
          isScrolled
            ? 'shadow-[0_6px_22px_-8px_rgba(16,43,70,0.14)]'
            : 'shadow-[0_1px_3px_rgba(16,43,70,0.05)]'
        }`}
      >
        {/* TIER 1: Compact Institutional Masthead (translates smoothly out of viewport on mobile scroll down) */}
        <div
          ref={tier1Ref}
          onFocusCapture={() => {
            collapsedRef.current = false;
            setIsMastheadCollapsed(false);
          }}
          className="bg-white border-b border-[#E6DFCE]"
        >
          <div className="overflow-hidden">
            <div className="max-w-[1440px] mx-auto px-2.5 min-[360px]:px-3.5 sm:px-6 lg:px-8 py-1.5 sm:py-2.5 lg:py-3 flex items-center justify-between gap-2 sm:gap-4">
              <button
                type="button"
                onClick={() => handleNavClick('home')}
                className="cursor-pointer min-w-0 shrink text-left py-0.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075A96] focus-visible:ring-offset-2"
                aria-label={t.siteTitle}
              >
                <SansthaLogo variant="horizontal" lang={lang} />
              </button>

              {/* Utility Controls (Adaptive across Mobile, Tablet, Laptop & Desktop) */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 lg:gap-3.5 shrink-0">
                {renderLanguageSwitch(true)}

                <span className="hidden md:inline-block h-5 w-px bg-slate-200" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => handleNavClick('admin')}
                  className={`hidden md:inline-flex items-center px-1.5 py-1 text-xs lg:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075A96] ${
                    currentRoute === 'admin'
                      ? 'text-[#123D35] font-semibold underline underline-offset-4'
                      : 'text-[#64748B] hover:text-[#123D35] hover:underline underline-offset-4'
                  }`}
                >
                  <span>{adminPortalLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNavClick('contact')}
                  aria-label={contactCtaLabel}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 min-[360px]:px-3 sm:px-4 py-1.5 sm:py-2 min-h-[36px] sm:min-h-[38px] rounded-md text-[11.5px] sm:text-xs lg:text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-2xs ${
                    currentRoute === 'contact'
                      ? 'bg-[#0D2E28] text-white ring-2 ring-[#C69A43]/60'
                      : 'bg-[#123D35] hover:bg-[#0D2E28] text-white'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span className="hidden min-[360px]:inline">
                    {lang === 'en' ? (
                      <>
                        <span className="sm:hidden">Contact</span>
                        <span className="hidden sm:inline">{contactCtaLabel}</span>
                      </>
                    ) : (
                      contactCtaLabel
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* TIER 2: Fluid Touch-Scrollable Destination Rail (All Screen Sizes: Mobile, Tablet, Laptop & Desktop) */}
        <div className="bg-[#F8F5EC] border-b border-[#E5DEC9]">
          <div className="max-w-[1440px] mx-auto px-2 min-[360px]:px-3 sm:px-6 lg:px-8">
            <nav
              className="flex items-center gap-1.5 sm:gap-2"
              aria-label={lang === 'mr' ? 'मुख्य नेव्हिगेशन' : 'Primary Navigation'}
            >
              {/* Left Scroll Arrow Control (Tablet & Laptop/Desktop when overflowing) */}
              {hasHorizontalOverflow && (
                <button
                  type="button"
                  data-nav-scroll-arrow="left"
                  onClick={() => handleHorizontalStep('left')}
                  disabled={!canScrollLeft}
                  aria-label={
                    lang === 'mr'
                      ? 'नेव्हिगेशन डावीकडे स्क्रोल करा'
                      : 'Scroll navigation left'
                  }
                  className={`hidden md:inline-flex shrink-0 w-7 h-7 lg:w-8 lg:h-8 rounded-full border items-center justify-center transition-colors ${
                    canScrollLeft
                      ? 'bg-[#123D35] hover:bg-[#0D2E28] border-[#123D35] text-white shadow-xs cursor-pointer'
                      : 'bg-white/80 border-slate-300 text-slate-400 cursor-default'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
                </button>
              )}

              {/* Horizontally Scrollable Track with CSS Mask Edge Fades */}
              <div className="relative flex-1 min-w-0">
                <div
                  ref={scrollContainerRef}
                  onKeyDown={handleHorizontalKeyDown}
                  className={`flex items-center gap-0.5 sm:gap-0 overflow-x-auto no-scrollbar scroll-px-4 snap-x snap-proximity ${navMaskClass} ${
                    hasHorizontalOverflow ? '' : 'justify-between'
                  } ${reducedMotion ? '' : 'scroll-smooth'}`}
                >
                  {navItems.map((item, idx) => {
                    const active = isRouteActive(item.id);
                    const isGroupBoundary = idx === 5 || idx === 9;
                    return (
                      <React.Fragment key={item.id}>
                        {isGroupBoundary && (
                          <span
                            aria-hidden="true"
                            className="hidden md:inline-block h-4 w-px bg-[#D8D1BF]/75 mx-1 shrink-0"
                          />
                        )}
                        <button
                          ref={active ? activeRouteBtnRef : undefined}
                          type="button"
                          data-nav-route-btn="true"
                          onClick={() => handleNavClick(item.id)}
                          onFocus={(e) => {
                            const parent = scrollContainerRef.current;
                            if (!parent) return;
                            const left = e.currentTarget.offsetLeft;
                            const right = left + e.currentTarget.offsetWidth;
                            if (left < parent.scrollLeft + 4) {
                              parent.scrollTo({
                                left: Math.max(0, left - 12),
                                behavior: reducedMotion ? 'auto' : 'smooth',
                              });
                            } else if (right > parent.scrollLeft + parent.clientWidth - 4) {
                              parent.scrollTo({
                                left: right - parent.clientWidth + 12,
                                behavior: reducedMotion ? 'auto' : 'smooth',
                              });
                            }
                          }}
                          aria-current={active ? 'page' : undefined}
                          className={`relative shrink-0 snap-center inline-flex items-center px-2.5 sm:px-3 lg:px-3.5 py-2 sm:py-2.5 min-h-[40px] leading-[1.4] text-[13px] sm:text-[14px] md:text-[14.5px] lg:text-[15.5px] xl:text-[16.5px] font-sans whitespace-nowrap transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#075A96] ${
                            active
                              ? 'my-1 md:my-0 px-3 py-1.5 md:py-2.5 min-h-[38px] md:min-h-[40px] rounded-lg md:rounded-none bg-[#123D35] md:bg-[#123D35]/[0.08] text-white md:text-[#123D35] font-bold shadow-2xs md:shadow-none'
                              : 'text-[#102B46] hover:text-[#123D35] hover:bg-[#123D35]/[0.04] font-medium'
                          }`}
                        >
                          <span>{item.label}</span>
                          {active && (
                            <span
                              aria-hidden="true"
                              className="hidden md:block absolute inset-x-1.5 bottom-0 h-[3px] bg-[#C69A43] rounded-t-xs"
                            />
                          )}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Right Scroll Arrow Control (Tablet & Laptop/Desktop when overflowing) */}
              {hasHorizontalOverflow && (
                <button
                  type="button"
                  data-nav-scroll-arrow="right"
                  onClick={() => handleHorizontalStep('right')}
                  disabled={!canScrollRight}
                  aria-label={
                    lang === 'mr'
                      ? 'नेव्हिगेशन उजवीकडे स्क्रोल करा'
                      : 'Scroll navigation right'
                  }
                  className={`hidden md:inline-flex shrink-0 w-7 h-7 lg:w-8 lg:h-8 rounded-full border items-center justify-center transition-colors ${
                    canScrollRight
                      ? 'bg-[#123D35] hover:bg-[#0D2E28] border-[#123D35] text-white shadow-xs cursor-pointer'
                      : 'bg-white/80 border-slate-300 text-slate-400 cursor-default'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
                </button>
              )}

              {/* Quick Index Overview Trigger (Available on Mobile & whenever Nav Overflows) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-drawer-menu"
                aria-label={lang === 'mr' ? 'सर्व विभाग अनुक्रमणिका उघडा' : 'Open all pages directory'}
                className={`${
                  hasHorizontalOverflow ? 'inline-flex' : 'inline-flex md:hidden'
                } shrink-0 items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-md border border-[#D8D1BF] bg-white hover:bg-[#F3EEE2] text-[#123D35] text-[11.5px] sm:text-xs font-bold shadow-2xs transition-colors cursor-pointer`}
              >
                <Menu className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
                <span>{lang === 'mr' ? 'सर्व' : 'All'}</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* QUICK DIRECTORY DRAWER (Optional 1-tap overview across mobile / overflowing widths) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            tabIndex={-1}
            className="fixed inset-0 bg-[#102B46]/45 backdrop-blur-[2px] transition-opacity cursor-default"
            aria-label={lang === 'mr' ? 'नेव्हिगेशन मेनू बंद करा' : 'Close navigation menu'}
            onClick={() => setMobileMenuOpen(false)}
          />

          <div
            id="mobile-drawer-menu"
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'mr' ? 'संकेतस्थळ नेव्हिगेशन' : 'Site Navigation'}
            className="relative z-10 w-full max-w-[340px] sm:max-w-[380px] h-full bg-white shadow-2xl border-l border-[#E6DFCE] flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-5 py-3.5 border-b border-[#E6DFCE] bg-[#F8F5EC] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <SansthaEmblemSvg size={32} className="shrink-0" />
                <span aria-hidden="true" className="w-[1.5px] h-7 bg-[#C69A43]/80 shrink-0" />
                <div className="min-w-0">
                  <div className="font-serif font-bold text-sm leading-[1.4] text-[#123D35]">
                    {lang === 'mr' ? 'श्रीकृष्ण संस्था' : 'Shrikrushna Sanstha'}
                  </div>
                  <div className="text-[11px] leading-[1.35] text-[#64748B]">
                    {lang === 'mr' ? 'नादरपूर, ता. कन्नड' : 'Nadarpur, Kannad'}
                  </div>
                </div>
              </div>

              <button
                ref={drawerCloseBtnRef}
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-md border border-[#D8D1BF] bg-white text-[#102B46] hover:text-[#123D35] transition-colors cursor-pointer shrink-0"
                aria-label={lang === 'mr' ? 'नेव्हिगेशन मेनू बंद करा' : 'Close navigation menu'}
              >
                <X className="w-5 h-5" strokeWidth={1.85} />
              </button>
            </div>

            {/* Drawer Routes */}
            <nav
              className="flex-1 overflow-y-auto px-5 py-3 space-y-3.5"
              aria-label={lang === 'mr' ? 'मोबाईल नेव्हिगेशन' : 'Mobile Navigation'}
            >
              {mobileSections.map((group) => (
                <div key={group.heading} className="space-y-0.5">
                  <div className="px-3 pb-1 text-[11px] font-semibold text-[#64748B] border-b border-[#E6DFCE]/70">
                    {group.heading}
                  </div>
                  <div className="pt-0.5">
                    {group.links.map((item) => {
                      const active = isRouteActive(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          aria-current={active ? 'page' : undefined}
                          className={`w-full min-h-[44px] px-3 py-2 flex items-center justify-between text-left text-[15px] font-sans border-l-2 rounded-r-md transition-colors cursor-pointer ${
                            active
                              ? 'border-l-[#C69A43] bg-[#F8F5EC] text-[#123D35] font-bold'
                              : 'border-l-transparent text-[#102B46] hover:bg-[#F8F5EC]/60 hover:text-[#123D35] font-medium'
                          }`}
                        >
                          <span className="leading-snug">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* Drawer Footer */}
            <div className="px-5 py-3 border-t border-[#E6DFCE] bg-[#F8F5EC] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#64748B]">
                  {lang === 'mr' ? 'भाषा' : 'Language'}
                </span>
                {renderLanguageSwitch(true)}
              </div>

              <button
                type="button"
                onClick={() => handleNavClick('contact')}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[#123D35] hover:bg-[#0D2E28] text-white transition-colors cursor-pointer"
              >
                <Phone className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{contactCtaLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('admin')}
                className={`w-full min-h-[38px] inline-flex items-center justify-center px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  currentRoute === 'admin'
                    ? 'text-[#123D35] font-semibold underline underline-offset-4'
                    : 'text-[#64748B] hover:text-[#123D35] hover:underline underline-offset-4'
                }`}
              >
                <span>{adminPortalLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
