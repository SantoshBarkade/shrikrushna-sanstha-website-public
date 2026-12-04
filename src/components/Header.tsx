import React, { useState, useEffect, useRef } from 'react';
import { useSanstha } from '../context/SansthaContext';
import { PageRoute } from '../types';
import { SansthaLogo, SansthaEmblemSvg } from './SansthaLogo';
import { useFocusTrap } from '../utils/useFocusTrap';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';
import { ChevronDown, Home, Menu, Phone, User, X } from 'lucide-react';

interface NavRouteItem {
  id: PageRoute;
  label: string;
  desc?: string;
}

interface NavDropdownGroup {
  key: string;
  label: string;
  align?: 'center' | 'right';
  items: NavRouteItem[];
}

type DesktopNavEntry =
  | { type: 'link'; id: PageRoute; label: string; icon?: 'home' }
  | { type: 'dropdown'; group: NavDropdownGroup };

export const Header: React.FC = () => {
  const { currentRoute, setCurrentRoute, lang, setLang, t } = useSanstha();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdownKey, setOpenDropdownKey] = useState<string | null>(null);

  const reducedMotion = usePrefersReducedMotion();
  const headerRef = useRef<HTMLElement | null>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  const mobileDrawerRef = useFocusTrap<HTMLDivElement>({
    isOpen: mobileMenuOpen,
    onClose: () => setMobileMenuOpen(false),
    initialFocusRef: drawerCloseBtnRef,
    returnFocus: true,
    lockScroll: true,
    closeOnEscape: true,
  });

  // Close open dropdowns cleanly on outside click or Escape
  useEffect(() => {
    if (!openDropdownKey) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdownKey(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdownKey(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdownKey]);

  const handleNavClick = (route: PageRoute) => {
    setOpenDropdownKey(null);
    setMobileMenuOpen(false);
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const navLabels = t.nav as Record<string, string>;
  const homeLabel = navLabels.home || (lang === 'mr' ? 'मुखपृष्ठ' : 'Home');
  const aboutLabel = t.nav.about;
  const initiativesLabel = t.nav.initiatives;
  const schemesLabel = navLabels.schemes || (lang === 'mr' ? 'शासकीय योजना' : 'Govt Schemes');
  const workLabel = t.nav.work;
  const galleryLabel = t.nav.gallery;
  const videosLabel = t.nav.videos;
  const reportsLabel = t.nav.reports;
  const newsShortLabel = lang === 'mr' ? 'बातम्या' : 'News';
  const officialsLabel = t.nav.officials;
  const volunteersLabel = navLabels.volunteer || (lang === 'mr' ? 'स्वयंसेवक' : 'Volunteers');
  const contactLabel = navLabels.contact || (lang === 'mr' ? 'संपर्क' : 'Contact');
  const contactCtaLabel = lang === 'mr' ? 'संपर्क साधा' : 'Contact Us';
  const adminPortalAria = t.nav.admin || (lang === 'mr' ? 'अ‍ॅडमिन' : 'Admin');

  const aboutDropdown: NavDropdownGroup = {
    key: 'about-group',
    label: lang === 'mr' ? aboutLabel : 'About',
    align: 'center',
    items: [
      {
        id: 'about',
        label: lang === 'mr' ? 'संस्थेविषयी परिचय' : 'About the Sanstha',
        desc: lang === 'mr' ? 'इतिहास, ध्येय आणि उद्दिष्टे' : 'Mission, vision and heritage',
      },
      {
        id: 'officials',
        label: officialsLabel,
        desc: lang === 'mr' ? 'विश्वस्त मंडळ व कार्यकारणी' : 'Executive board & leadership',
      },
      {
        id: 'volunteer',
        label: volunteersLabel,
        desc: lang === 'mr' ? 'ग्रामविकास कार्यात सहभाग' : 'Join community service initiatives',
      },
    ],
  };

  const workDropdown: NavDropdownGroup = {
    key: 'work-group',
    label: lang === 'mr' ? 'कार्य व योजना' : 'Programs',
    align: 'center',
    items: [
      { id: 'initiatives', label: initiativesLabel },
      { id: 'schemes', label: schemesLabel },
      { id: 'work', label: workLabel },
    ],
  };

  const mediaDropdown: NavDropdownGroup = {
    key: 'media-group',
    label: lang === 'mr' ? 'मीडिया व अहवाल' : 'Media',
    align: 'center',
    items: [
      { id: 'gallery', label: galleryLabel },
      { id: 'videos', label: videosLabel },
      { id: 'reports', label: reportsLabel },
    ],
  };

  const newsDropdown: NavDropdownGroup = {
    key: 'news-group',
    label: newsShortLabel,
    align: 'right',
    items: [
      {
        id: 'news',
        label: lang === 'mr' ? 'बातम्या व सूचना' : 'News & Notices',
        desc: lang === 'mr' ? 'अधिकृत बातम्या व घोषणा' : 'Press coverage and announcements',
      },
      {
        id: 'events',
        label: lang === 'mr' ? 'कार्यक्रम व शिबिरे' : 'Events & Programs',
        desc: lang === 'mr' ? 'आगामी उपक्रम व संवाद' : 'Upcoming gatherings and camps',
      },
    ],
  };

  // Large Desktop (1420px+: 1440, 1600, 1920): Complete spacious horizontal nav
  const desktopNavEntries: DesktopNavEntry[] = [
    { type: 'link', id: 'home', label: homeLabel, icon: 'home' },
    { type: 'dropdown', group: aboutDropdown },
    { type: 'link', id: 'initiatives', label: initiativesLabel },
    { type: 'link', id: 'schemes', label: lang === 'mr' ? 'शासकीय योजना' : 'Schemes' },
    { type: 'link', id: 'work', label: workLabel },
    { type: 'link', id: 'gallery', label: galleryLabel },
    { type: 'link', id: 'videos', label: videosLabel },
    { type: 'link', id: 'reports', label: reportsLabel },
    { type: 'dropdown', group: newsDropdown },
  ];

  // Standard Laptop (1100px–1419px: covers 1100, 1200, 1280, 1366): Uncongested 5-group dropdown navigation
  const laptopGroupedNavEntries: DesktopNavEntry[] = [
    { type: 'link', id: 'home', label: homeLabel, icon: 'home' },
    { type: 'dropdown', group: aboutDropdown },
    { type: 'dropdown', group: workDropdown },
    { type: 'dropdown', group: mediaDropdown },
    { type: 'dropdown', group: newsDropdown },
  ];

  const isRouteActive = (route: PageRoute) => currentRoute === route;

  const isGroupActive = (group: NavDropdownGroup) =>
    group.items.some((item) => item.id === currentRoute);

  const mobileSections: { heading: string; links: NavRouteItem[] }[] = [
    {
      heading: lang === 'mr' ? 'संस्था व परिचय' : 'Institution',
      links: [
        { id: 'home', label: homeLabel },
        { id: 'about', label: aboutLabel },
        { id: 'officials', label: officialsLabel },
        { id: 'volunteer', label: volunteersLabel },
      ],
    },
    {
      heading: lang === 'mr' ? 'कार्य व योजना' : 'Work & Schemes',
      links: [
        { id: 'initiatives', label: initiativesLabel },
        { id: 'schemes', label: schemesLabel },
        { id: 'work', label: workLabel },
      ],
    },
    {
      heading: lang === 'mr' ? 'मीडिया व अद्यतने' : 'Media & Updates',
      links: [
        { id: 'gallery', label: galleryLabel },
        { id: 'videos', label: videosLabel },
        { id: 'reports', label: reportsLabel },
        { id: 'news', label: lang === 'mr' ? 'बातम्या व सूचना' : 'News & Notices' },
        { id: 'events', label: lang === 'mr' ? 'कार्यक्रम व शिबिरे' : 'Events' },
        { id: 'contact', label: contactLabel },
      ],
    },
  ];

  const renderLanguageSwitch = (compact = false) => (
    <div
      className="inline-flex items-center rounded-full border border-slate-200/90 bg-white p-0.5 text-[10.5px] min-[375px]:text-[11px] min-[1100px]:text-xs font-sans shadow-2xs shrink-0"
      role="group"
      aria-label={lang === 'mr' ? 'भाषा निवडा' : 'Language Selector'}
    >
      <button
        type="button"
        onClick={() => setLang('mr')}
        aria-pressed={lang === 'mr'}
        className={`${
          compact
            ? 'px-2 min-[375px]:px-2.5 py-1 min-h-[30px]'
            : 'px-2.5 py-1 min-h-[32px]'
        } rounded-full transition-colors cursor-pointer whitespace-nowrap ${
          lang === 'mr'
            ? 'bg-[#E6F1FC] text-[#05509E] font-bold shadow-2xs'
            : 'text-slate-600 hover:text-slate-900 font-medium'
        }`}
      >
        मराठी
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`${
          compact
            ? 'px-2 min-[375px]:px-2.5 py-1 min-h-[30px]'
            : 'px-2.5 py-1 min-h-[32px]'
        } rounded-full transition-colors cursor-pointer whitespace-nowrap ${
          lang === 'en'
            ? 'bg-[#E6F1FC] text-[#05509E] font-bold shadow-2xs'
            : 'text-slate-600 hover:text-slate-900 font-medium'
        }`}
      >
        EN
      </button>
    </div>
  );

  const renderDesktopNavEntry = (entry: DesktopNavEntry, scopePrefix: string) => {
    if (entry.type === 'link') {
      const active = isRouteActive(entry.id);
      return (
        <button
          key={`${scopePrefix}-${entry.id}`}
          type="button"
          data-nav-route-btn="true"
          onClick={() => handleNavClick(entry.id)}
          aria-current={active ? 'page' : undefined}
          className={`relative shrink-0 inline-flex items-center gap-1.5 px-2.5 min-[1420px]:px-2.5 min-[1560px]:px-3 py-2 min-h-[40px] rounded-md text-[13.5px] min-[1420px]:text-[14px] font-sans whitespace-nowrap transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#123D35] ${
            active
              ? 'text-[#123D35] font-bold'
              : 'text-slate-700 hover:text-[#123D35] hover:bg-slate-100/70 font-medium'
          }`}
        >
          {entry.icon === 'home' && (
            <Home
              className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#123D35]' : 'text-slate-400'}`}
              strokeWidth={2}
            />
          )}
          <span className="leading-[1.4]">{entry.label}</span>
          {active && (
            <span
              aria-hidden="true"
              className="absolute inset-x-2.5 -bottom-0.5 h-[2.5px] bg-[#C69A43] rounded-full"
            />
          )}
        </button>
      );
    }

    const { group } = entry;
    const dropdownStateKey = `${scopePrefix}-${group.key}`;
    const isOpen = openDropdownKey === dropdownStateKey;
    const active = isGroupActive(group);

    return (
      <div key={dropdownStateKey} className="relative shrink-0">
        <button
          type="button"
          data-nav-dropdown-trigger={group.key}
          onClick={() =>
            setOpenDropdownKey((prev) => (prev === dropdownStateKey ? null : dropdownStateKey))
          }
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className={`relative shrink-0 inline-flex items-center gap-1 px-2.5 min-[1560px]:px-3 py-2 min-h-[40px] rounded-md text-[13.5px] min-[1420px]:text-[14px] font-sans whitespace-nowrap transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#123D35] ${
            active || isOpen
              ? 'text-[#123D35] font-bold'
              : 'text-slate-700 hover:text-[#123D35] hover:bg-slate-100/70 font-medium'
          }`}
        >
          <span className="leading-[1.4]">{group.label}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-[#123D35]' : 'text-slate-400'
            }`}
            strokeWidth={2}
          />
          {active && (
            <span
              aria-hidden="true"
              className="absolute inset-x-2.5 -bottom-0.5 h-[2.5px] bg-[#C69A43] rounded-full"
            />
          )}
        </button>

        {isOpen && (
          <div
            role="menu"
            data-nav-dropdown-menu={group.key}
            aria-label={group.label}
            className={`absolute top-full mt-2 min-w-[244px] rounded-xl bg-white border border-slate-200/90 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.16)] p-1.5 z-50 ${
              group.align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
            }`}
          >
            {group.items.map((item) => {
              const itemActive = isRouteActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg flex flex-col gap-0.5 transition-colors cursor-pointer border-l-2 ${
                    itemActive
                      ? 'border-l-[#C69A43] bg-[#F4F8F7] text-[#123D35]'
                      : 'border-l-transparent text-slate-800 hover:bg-slate-50 hover:text-[#123D35]'
                  }`}
                >
                  <span
                    className={`text-[13.5px] leading-[1.45] ${
                      itemActive ? 'font-bold' : 'font-semibold'
                    }`}
                  >
                    {item.label}
                  </span>
                  {item.desc && (
                    <span className="text-[11px] leading-[1.35] text-slate-500 font-normal">
                      {item.desc}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* STABLE STICKY SINGLE-ROW NEUTRAL HEADER (Pure CSS breakpoints, zero resize/scroll-hide listeners) */}
      <header
        ref={headerRef}
        data-public-header="true"
        className="sticky top-0 z-40 w-full bg-[#FCFCFD]/96 backdrop-blur-md border-b border-slate-200/85 shadow-[0_1px_12px_-4px_rgba(15,23,42,0.08)]"
      >
        <div className="max-w-[1440px] mx-auto px-2.5 min-[375px]:px-3.5 sm:px-5 lg:px-7 min-[1420px]:px-8 py-1.5 min-[1100px]:py-2 min-h-[58px] sm:min-h-[64px] min-[1100px]:min-h-[68px] flex items-center justify-between gap-2 min-[1100px]:gap-4">
          {/* LEFT: Unboxed Official Sanstha Emblem & Two-Line Institutional Title */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="cursor-pointer min-w-0 shrink-0 text-left py-0.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#123D35] focus-visible:ring-offset-2"
            aria-label={t.siteTitle}
          >
            <SansthaLogo variant="horizontal" lang={lang} />
          </button>

          {/* CENTER (1420px+ Large Desktop: 1440, 1600, 1920): Complete Spacious Single-Row Navigation */}
          <nav
            aria-label={lang === 'mr' ? 'मुख्य नेव्हिगेशन' : 'Primary Navigation'}
            className="hidden min-[1420px]:flex items-center justify-center gap-1 min-[1560px]:gap-2 min-w-0"
          >
            {desktopNavEntries.map((entry) => renderDesktopNavEntry(entry, 'desktop'))}
          </nav>

          {/* CENTER (1100px–1419px Standard Laptop: 1100, 1200, 1280, 1366): Uncrowded Grouped Dropdown Nav */}
          <nav
            aria-label={lang === 'mr' ? 'कॉम्पॅक्ट नेव्हिगेशन' : 'Compact Navigation'}
            className="hidden min-[1100px]:flex min-[1420px]:hidden items-center justify-center gap-1 min-[1200px]:gap-2 min-[1320px]:gap-3.5 min-w-0"
          >
            {laptopGroupedNavEntries.map((entry) => renderDesktopNavEntry(entry, 'laptop'))}
          </nav>

          {/* RIGHT: Utility Controls (Soft-Blue Language Toggle, Person+Admin Link, Premium Red Contact Button & Tablet/Mobile Drawer Trigger) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-[1100px]:gap-3 shrink-0">
            {renderLanguageSwitch(true)}

            <span className="hidden md:inline-block h-5 w-px bg-slate-200" aria-hidden="true" />

            <button
              type="button"
              onClick={() => handleNavClick('admin')}
              aria-label={adminPortalAria}
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs min-[1100px]:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#123D35] ${
                currentRoute === 'admin'
                  ? 'text-[#123D35] font-bold bg-slate-100'
                  : 'text-slate-700 hover:text-[#123D35] hover:bg-slate-100/80'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0 text-slate-500" strokeWidth={2} />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              aria-label={contactCtaLabel}
              className={`hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 min-[1100px]:px-4 py-1.5 sm:py-2 min-h-[36px] min-[1100px]:min-h-[38px] rounded-full text-xs min-[1100px]:text-[13px] font-semibold text-white bg-gradient-to-r from-[#D92F43] to-[#C21E32] hover:from-[#C72539] hover:to-[#AC182A] shadow-[0_4px_14px_-2px_rgba(217,47,67,0.38)] transition-all cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92F43] focus-visible:ring-offset-2 ${
                currentRoute === 'contact' ? 'ring-2 ring-[#C69A43]/75 ring-offset-1' : ''
              }`}
            >
              <Phone className="w-3.5 h-3.5 shrink-0 text-white" strokeWidth={2} />
              <span>{contactCtaLabel}</span>
            </button>

            {/* Mobile (320px–767px) & Tablet (768px–1099px: 768, 820, 900, 1024) Menu Drawer Trigger */}
            <button
              type="button"
              data-mobile-menu-trigger="true"
              onClick={() => {
                setOpenDropdownKey(null);
                setMobileMenuOpen(true);
              }}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-drawer-menu"
              aria-label={lang === 'mr' ? 'सर्व विभाग मेनू उघडा' : 'Open navigation menu'}
              className="min-[1100px]:hidden inline-flex items-center justify-center gap-1.5 px-2.5 min-[390px]:px-3 py-1.5 min-h-[38px] rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-[#123D35] text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#123D35]"
            >
              <Menu className="w-4 h-4 shrink-0" strokeWidth={2.1} />
              <span className="hidden min-[390px]:inline">
                {lang === 'mr' ? 'मेनू' : 'Menu'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ACCESSIBLE SLIDE-OVER DIRECTORY DRAWER (Mobile 320px–767px & Tablet 768px–1099px) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            tabIndex={-1}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity cursor-default"
            aria-label={lang === 'mr' ? 'नेव्हिगेशन मेनू बंद करा' : 'Close navigation menu'}
            onClick={() => setMobileMenuOpen(false)}
          />

          <div
            id="mobile-drawer-menu"
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'mr' ? 'संकेतस्थळ नेव्हिगेशन' : 'Site Navigation'}
            className="relative z-10 w-full max-w-[340px] sm:max-w-[380px] h-full bg-[#FCFCFD] shadow-2xl border-l border-slate-200 flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-5 py-3.5 border-b border-slate-200/90 bg-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <SansthaEmblemSvg size={32} className="shrink-0" />
                <span aria-hidden="true" className="w-[1.5px] h-7 bg-[#C69A43]/80 shrink-0" />
                <div className="min-w-0">
                  <div className="font-serif font-bold text-sm leading-[1.42] pt-[1px] text-[#123D35]">
                    {lang === 'mr' ? 'श्रीकृष्ण संस्था' : 'Shrikrushna Sanstha'}
                  </div>
                  <div className="text-[11px] leading-[1.35] text-slate-500">
                    {lang === 'mr' ? 'नादरपूर, ता. कन्नड' : 'Nadarpur, Kannad'}
                  </div>
                </div>
              </div>

              <button
                ref={drawerCloseBtnRef}
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:text-[#123D35] transition-colors cursor-pointer shrink-0"
                aria-label={lang === 'mr' ? 'नेव्हिगेशन मेनू बंद करा' : 'Close navigation menu'}
              >
                <X className="w-5 h-5" strokeWidth={1.85} />
              </button>
            </div>

            {/* Drawer Routes */}
            <nav
              className="flex-1 overflow-y-auto px-5 py-3 space-y-3"
              aria-label={lang === 'mr' ? 'मोबाईल नेव्हिगेशन' : 'Mobile Navigation'}
            >
              {mobileSections.map((group) => (
                <div key={group.heading} className="space-y-0.5">
                  <div className="px-3 pb-1 text-[11px] font-semibold text-slate-500 border-b border-slate-200/80">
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
                              ? 'border-l-[#C69A43] bg-[#F4F8F7] text-[#123D35] font-bold'
                              : 'border-l-transparent text-slate-700 hover:bg-slate-100/70 hover:text-[#123D35] font-medium'
                          }`}
                        >
                          <span className="leading-[1.45]">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* Drawer Footer */}
            <div className="px-5 py-3 border-t border-slate-200/90 bg-white space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  {lang === 'mr' ? 'भाषा' : 'Language'}
                </span>
                {renderLanguageSwitch(true)}
              </div>

              <button
                type="button"
                onClick={() => handleNavClick('contact')}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-r from-[#D92F43] to-[#C21E32] hover:from-[#C72539] hover:to-[#AC182A] shadow-[0_4px_14px_-2px_rgba(217,47,67,0.35)] transition-all cursor-pointer"
              >
                <Phone className="w-4 h-4 shrink-0 text-white" strokeWidth={2} />
                <span>{contactCtaLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('admin')}
                aria-label={adminPortalAria}
                className={`w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  currentRoute === 'admin'
                    ? 'text-[#123D35] font-bold underline underline-offset-4'
                    : 'text-slate-600 hover:text-[#123D35] hover:underline underline-offset-4'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0 text-slate-500" strokeWidth={2} />
                <span>Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
