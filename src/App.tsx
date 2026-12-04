import React, { Suspense, lazy, useState, useEffect, useCallback } from 'react';
import { SansthaProvider, useSanstha } from './context/SansthaContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HomeOverview } from './components/HomeOverview';
import { LightboxModal } from './components/LightboxModal';
import { SeoManager } from './components/SeoManager';
import { ArrowLeft } from 'lucide-react';
import { ApiErrorNotice } from './shared/ApiErrorNotice';
import {
  shouldAutoShowIntro,
  markIntroCompleted,
} from './features/intro/introStorage';

// Route-level code splitting for non-home views to maximize initial page performance
const AboutView = lazy(() => import('./components/AboutView').then((m) => ({ default: m.AboutView })));
const OfficialsView = lazy(() => import('./components/OfficialsView').then((m) => ({ default: m.OfficialsView })));
const InitiativesView = lazy(() => import('./components/InitiativesView').then((m) => ({ default: m.InitiativesView })));
const WorkTimelineView = lazy(() => import('./components/WorkTimelineView').then((m) => ({ default: m.WorkTimelineView })));
const GalleryView = lazy(() => import('./components/GalleryView').then((m) => ({ default: m.GalleryView })));
const VideoLibraryView = lazy(() => import('./components/VideoLibraryView').then((m) => ({ default: m.VideoLibraryView })));
const ReportsView = lazy(() => import('./features/reports/ReportsPage').then((m) => ({ default: m.ReportsView })));
const NewsView = lazy(() => import('./features/news/NewsPage').then((m) => ({ default: m.NewsView })));
const ContactView = lazy(() => import('./components/ContactView').then((m) => ({ default: m.ContactView })));
const SchemesView = lazy(() => import('./components/SchemesView').then((m) => ({ default: m.SchemesView })));
const VolunteerView = lazy(() => import('./components/VolunteerView').then((m) => ({ default: m.VolunteerView })));
const PrivacyPolicyView = lazy(() => import('./components/PrivacyPolicyView').then((m) => ({ default: m.PrivacyPolicyView })));
const TermsView = lazy(() => import('./components/TermsView').then((m) => ({ default: m.TermsView })));
const SitemapView = lazy(() => import('./components/SitemapView').then((m) => ({ default: m.SitemapView })));

const AdminPortal = lazy(() =>
  import('./admin/AdminShell').then((m) => ({ default: m.AdminShell }))
);
const loadIntroExperience = () =>
  import('./features/intro/IntroExperience').then((m) => ({ default: m.IntroExperience }));

const IntroExperience = lazy(loadIntroExperience);

if (typeof window !== 'undefined' && shouldAutoShowIntro(window.location.hash)) {
  void loadIntroExperience();
}

const RouteLoadingFallback: React.FC<{ lang: string }> = ({ lang }) => (
  <div
    className="min-h-[55vh] flex flex-col items-center justify-center space-y-3 py-20 px-4 text-center"
    role="status"
    aria-label={lang === 'mr' ? 'माहिती लोड होत आहे...' : 'Loading content...'}
  >
    <div className="animate-spin rounded-full h-8 w-8 border-3 border-[#0868C9] border-t-[#E52E3D]" />
    <p className="text-xs font-semibold text-[#475569]">
      {lang === 'mr' ? 'कृपया प्रतीक्षा करा, माहिती लोड होत आहे...' : 'Please wait, loading content...'}
    </p>
  </div>
);

const AppContent: React.FC = () => {
  const { currentRoute, setCurrentRoute, lang, isLoading, error } = useSanstha();
  const [showIntro, setShowIntro] = useState<boolean>(() =>
    typeof window !== 'undefined' ? shouldAutoShowIntro(window.location.hash) : false
  );

  // Dismiss intro cleanly if user navigates directly to a non-home public route
  useEffect(() => {
    if (showIntro && currentRoute !== 'home') {
      setShowIntro(false);
    }
  }, [currentRoute, showIntro]);

  // Clear initial boot backdrop when intro finishes, is skipped, enters non-home/admin, or Scene 01 is decoded & ready
  const clearBootBackdrop = useCallback(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-intro-boot');
    }
  }, []);

  useEffect(() => {
    if (!showIntro || currentRoute === 'admin') {
      clearBootBackdrop();
    }
  }, [showIntro, currentRoute]);

  if (currentRoute === 'admin') {
    return (
      <>
        <SeoManager />
        <React.Suspense
          fallback={
            <div
              className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] space-y-4 text-center px-4"
              role="status"
              aria-label={lang === 'mr' ? 'प्रशासक पोर्टल लोड होत आहे...' : 'Loading Admin Portal...'}
            >
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#065096] border-t-[#D92F43]" />
              <p className="text-xs text-[#475569] font-medium">
                {lang === 'mr' ? 'प्रशासक पोर्टल लोड होत आहे...' : 'Loading Admin Portal...'}
              </p>
            </div>
          }
        >
          <AdminPortal />
        </React.Suspense>
      </>
    );
  }

  const handleCloseIntro = useCallback(() => {
    markIntroCompleted();
    setShowIntro(false);
    if (currentRoute !== 'home') {
      setCurrentRoute('home');
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        document.getElementById('main-content')?.focus({ preventScroll: true });
      });
    }
  }, [currentRoute, setCurrentRoute]);

  const handleReplayIntro = useCallback(() => {
    if (currentRoute !== 'home') {
      setCurrentRoute('home');
    }
    setShowIntro(true);
  }, [currentRoute, setCurrentRoute]);

  if (showIntro) {
    const hasBootBackdrop =
      typeof document !== 'undefined' && document.documentElement.hasAttribute('data-intro-boot');
    return (
      <>
        <SeoManager />
        <Suspense
          fallback={
            <div
              className={`fixed inset-0 z-50 pointer-events-none ${
                hasBootBackdrop ? 'bg-transparent' : 'bg-[#14191e]'
              }`}
              aria-hidden="true"
            />
          }
        >
          <IntroExperience
            initialLang={lang}
            onFirstSceneReady={clearBootBackdrop}
            onComplete={handleCloseIntro}
            onSkip={handleCloseIntro}
          />
        </Suspense>
      </>
    );
  }

  const renderView = () => {
    switch (currentRoute) {
      case 'home':
        return (
          <>
            <HeroSection />
            <HomeOverview />
          </>
        );
      case 'about':
        return <AboutView />;
      case 'officials':
        return <OfficialsView />;
      case 'initiatives':
        return <InitiativesView />;
      case 'work':
        return <WorkTimelineView />;
      case 'gallery':
        return <GalleryView />;
      case 'videos':
        return <VideoLibraryView />;
      case 'reports':
        return <ReportsView />;
      case 'news':
      case 'events':
        return <NewsView />;
      case 'contact':
        return <ContactView />;
      case 'schemes':
        return <SchemesView />;
      case 'volunteer':
        return <VolunteerView />;
      case 'privacy':
        return <PrivacyPolicyView />;
      case 'terms':
        return <TermsView />;
      case 'sitemap':
        return <SitemapView />;
      default:
        return (
          <div className="max-w-xl mx-auto py-32 px-4 text-center space-y-4">
            <span className="text-4xl font-serif font-bold text-[#065096]">४०४</span>
            <h2 className="text-2xl font-serif font-bold text-[#065096]">
              {lang === 'mr' ? 'पृष्ठ आढळले नाही' : 'Page Not Found'}
            </h2>
            <p className="text-xs text-[#475569]">
              {lang === 'mr'
                ? 'आपण शोधत असलेले पृष्ठ उपलब्ध नाही किंवा त्याचा पत्ता बदलला गेला आहे.'
                : 'The requested page is unavailable or has been relocated.'}
            </p>
            <div className="pt-2">
              <button
                onClick={() => setCurrentRoute('home')}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#065096] text-white rounded-xl text-xs font-bold hover:bg-[#05437E] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#D92F43]" />
                <span>{lang === 'mr' ? 'मुख्यपृष्ठावर परत जा' : 'Return to Home'}</span>
              </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div
      data-public-surface="true"
      lang={lang}
      className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B] font-sans antialiased overflow-x-clip"
    >
      <SeoManager />

      {/* Accessible Skip to Main Content Link (WCAG 2.2 SC 2.4.1 Bypass Blocks) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#065096] focus:text-white focus:rounded-lg focus:shadow-lg focus:font-bold focus:outline-none focus:ring-2 focus:ring-[#D92F43] text-xs transition-transform"
      >
        {lang === 'mr' ? 'मुख्य मजकुराकडे थेट जा (Skip to Main Content)' : 'Skip to Main Content'}
      </a>

      {isLoading && (
        <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-200 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-[#065096] animate-pulse w-full" />
        </div>
      )}

      {error && !isLoading && (
        <ApiErrorNotice />
      )}

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 focus:outline-none">
        <Suspense fallback={<RouteLoadingFallback lang={lang} />}>
          {renderView()}
        </Suspense>
      </main>

      <Footer onReplayIntro={handleReplayIntro} />
      <LightboxModal />
    </div>
  );
};

export default function App() {
  return (
    <SansthaProvider>
      <AppContent />
    </SansthaProvider>
  );
}
