import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useSanstha } from '../context/SansthaContext';
import { ApiClient } from '../api';
import { InquiryCounts, VolunteerCounts } from '../types';
import { AdminTab } from './shared/types';
import { useAdminSession } from './shell/useAdminSession';
import { AdminLogin } from './shell/AdminLogin';
import { AdminHeader } from './shell/AdminHeader';
import { AdminSidebar } from './shell/AdminSidebar';
import { AdminMobileDrawer } from './shell/AdminMobileDrawer';
import { AdminToast } from './shell/AdminToast';
import { ConfirmProvider, useConfirm } from './shared/useConfirm';
import { WorkspaceDirtyProvider, useWorkspaceDirty } from './shared/useWorkspaceDirty';
import { getAdminNavItems, findNavItemByTab, AdminNavItemDef } from './shell/navItems';

const DashboardTab = lazy(() => import('./dashboard/DashboardTab').then((m) => ({ default: m.DashboardTab })));
const SettingsTab = lazy(() => import('./settings/SettingsTab').then((m) => ({ default: m.SettingsTab })));
const VideosTab = lazy(() => import('./videos/VideosTab').then((m) => ({ default: m.VideosTab })));
const InboxTab = lazy(() => import('./inbox/InboxTab').then((m) => ({ default: m.InboxTab })));
const VolunteersTab = lazy(() => import('./volunteers/VolunteersTab').then((m) => ({ default: m.VolunteersTab })));
const NewsTab = lazy(() => import('./news/NewsTab').then((m) => ({ default: m.NewsTab })));
const InitiativesTab = lazy(() => import('./initiatives/InitiativesTab').then((m) => ({ default: m.InitiativesTab })));
const OfficialsTab = lazy(() => import('./officials/OfficialsTab').then((m) => ({ default: m.OfficialsTab })));
const SchemesTab = lazy(() => import('./schemes/SchemesTab').then((m) => ({ default: m.SchemesTab })));
const ReportsTab = lazy(() => import('./reports/ReportsTab').then((m) => ({ default: m.ReportsTab })));
const EventsTab = lazy(() => import('./events/EventsTab').then((m) => ({ default: m.EventsTab })));
const GalleryTab = lazy(() => import('./gallery/GalleryTab').then((m) => ({ default: m.GalleryTab })));
const HomePageTab = lazy(() => import('./home-page/HomePageTab').then((m) => ({ default: m.HomePageTab })));
const PagesSectionsTab = lazy(() => import('./pages-sections/PagesSectionsTab').then((m) => ({ default: m.PagesSectionsTab })));
const MediaLibraryTab = lazy(() => import('./media/MediaLibraryTab').then((m) => ({ default: m.MediaLibraryTab })));

const AdminTabLoadingFallback: React.FC<{ lang: 'mr' | 'en' }> = ({ lang }) => (
  <div
    className="bg-white border border-[#D8CEBE] p-8 rounded-2xl shadow-sm text-center space-y-3"
    role="status"
    aria-label={lang === 'mr' ? 'विभाग लोड होत आहे...' : 'Loading workspace...'}
  >
    <div className="w-8 h-8 border-3 border-[#244A3A] border-t-transparent rounded-full animate-spin mx-auto" />
    <p className="text-xs font-semibold text-[#244A3A]">
      {lang === 'mr' ? 'कृपया प्रतीक्षा करा, विभाग लोड होत आहे...' : 'Loading workspace…'}
    </p>
  </div>
);

const AdminShellInner: React.FC = () => {
  const { lang, setLang, setCurrentRoute, refreshContent } = useSanstha();
  const { confirmDiscard } = useConfirm();
  const dirtyRegistry = useWorkspaceDirty();

  const {
    isAuthenticated,
    setIsAuthenticated,
    isVerifyingSession,
    adminProfile,
    setAdminProfile,
    loginError,
    setLoginError,
    handleLogout,
  } = useAdminSession({ lang });

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [toastState, setToastState] = useState<{ message: string; variant: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasAuthenticatedRef = useRef<boolean>(false);

  const isLikelyErrorToast = (msg: string): boolean => {
    const lower = msg.toLowerCase();
    return (
      msg.includes('त्रुटी') ||
      msg.includes('अयशस्वी') ||
      msg.includes('अवैध') ||
      msg.includes('अमान्य') ||
      msg.includes('रद्द') ||
      msg.includes('संपर्क तुटला') ||
      msg.includes('समर्थित नाही') ||
      msg.includes('मर्यादेपेक्षा जास्त') ||
      (msg.includes('कमाल') && (msg.includes('MB') || msg.includes('२०'))) ||
      msg.includes('आवश्यक') ||
      msg.includes('वैध') ||
      msg.includes('पूर्णांक') ||
      msg.includes('लहान असावी') ||
      msg.includes('आधीची असू शकत नाही') ||
      lower.includes('error') ||
      lower.includes('failed') ||
      lower.includes('invalid') ||
      lower.includes('exceeds') ||
      lower.includes('must be under') ||
      lower.includes('cannot be uploaded') ||
      lower.includes('not supported') ||
      lower.includes('connection was lost') ||
      lower.includes('cancelled')
    );
  };

  const showToast = (msg: string, variant?: 'success' | 'error') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    const resolvedVariant = variant ?? (isLikelyErrorToast(msg) ? 'error' : 'success');
    setToastState({ message: msg, variant: resolvedVariant });
    toastTimerRef.current = setTimeout(() => {
      setToastState(null);
    }, resolvedVariant === 'error' ? 5000 : 3500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated && !wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = true;
      void refreshContent({ adminPreview: true });
    } else if (!isAuthenticated && wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
      void refreshContent({ adminPreview: false });
    }
  }, [isAuthenticated, refreshContent]);

  const [inquiryCounts, setInquiryCounts] = useState<InquiryCounts>({
    total: 0,
    unread: 0,
    read: 0,
    replied: 0,
    archived: 0,
  });

  useEffect(() => {
    if (isAuthenticated) {
      ApiClient.getInquiries().then((res) => {
        if (res.counts) setInquiryCounts(res.counts);
      }).catch(() => {});
    }
  }, [isAuthenticated]);

  const [volunteerCounts, setVolunteerCounts] = useState<VolunteerCounts>({
    total: 0,
    new: 0,
    reviewing: 0,
    approved: 0,
    contacted: 0,
    declined: 0,
    archived: 0,
  });

  useEffect(() => {
    if (isAuthenticated) {
      ApiClient.getVolunteers().then((res) => {
        if (res.counts) setVolunteerCounts(res.counts);
      }).catch(() => {});
    }
  }, [isAuthenticated]);

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [lastUsedSubTabs, setLastUsedSubTabs] = useState<Record<string, AdminTab>>({
    news_events: 'news',
    media_gallery: 'gallery',
    messages_volunteers: 'inbox',
    org_website: 'settings',
  });

  const isCurrentWorkspaceDirty = (): boolean =>
    Boolean(dirtyRegistry?.isWorkspaceDirty(activeTab));

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isCurrentWorkspaceDirty()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [activeTab, dirtyRegistry]);

  const handleTabSwitch = async (targetTab: AdminTab) => {
    if (targetTab === activeTab) return;
    if (isCurrentWorkspaceDirty()) {
      const confirmed = await confirmDiscard(lang);
      if (!confirmed) {
        return;
      }
    }
    setActiveTab(targetTab);
    const foundItem = findNavItemByTab(targetTab);
    if (foundItem && foundItem.subTabs) {
      setLastUsedSubTabs((prev) => ({
        ...prev,
        [foundItem.id]: targetTab,
      }));
    }
  };

  const handleGuardedLogout = async () => {
    if (isCurrentWorkspaceDirty()) {
      const confirmed = await confirmDiscard(lang);
      if (!confirmed) {
        return;
      }
    }
    await handleLogout();
  };

  const handleGuardedRouteChange = async (route: Parameters<typeof setCurrentRoute>[0]) => {
    if (isCurrentWorkspaceDirty()) {
      const confirmed = await confirmDiscard(lang);
      if (!confirmed) {
        return;
      }
    }
    setCurrentRoute(route);
  };

  const navItems = getAdminNavItems(inquiryCounts.unread, volunteerCounts.new);
  const activeNavItem = findNavItemByTab(activeTab, navItems);

  const handleNavClick = (item: AdminNavItemDef) => {
    const targetTab = item.subTabs
      ? (lastUsedSubTabs[item.id] || item.defaultTab)
      : item.defaultTab;
    handleTabSwitch(targetTab);
  };

  if (isVerifyingSession) {
    return (
      <div className="min-h-screen bg-[#F7F2E8] flex items-center justify-center p-6 font-sans">
        <div className="bg-white border border-[#D8CEBE] p-8 rounded-2xl shadow-sm max-w-sm w-full text-center space-y-4">
          <div className="w-10 h-10 border-3 border-[#244A3A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#244A3A]">
            {lang === 'mr'
              ? 'प्रशासकीय सत्र तपासत आहे...'
              : 'Verifying administrative session…'}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AdminLogin
        lang={lang}
        setLang={setLang}
        setCurrentRoute={setCurrentRoute}
        onLoginSuccess={(profile) => {
          setIsAuthenticated(true);
          setAdminProfile(profile);
        }}
        loginError={loginError}
        setLoginError={setLoginError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col overflow-x-hidden">
      <AdminHeader
        lang={lang}
        activeTab={activeTab}
        handleTabSwitch={handleTabSwitch}
        adminProfile={adminProfile}
        handleLogout={handleGuardedLogout}
        setCurrentRoute={handleGuardedRouteChange}
        navItems={navItems}
        activeNavItem={activeNavItem}
        onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
      />

      <AdminMobileDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        lang={lang}
        activeTab={activeTab}
        navItems={navItems}
        handleNavClick={(item) => {
          setIsMobileDrawerOpen(false);
          handleNavClick(item);
        }}
        setCurrentRoute={handleGuardedRouteChange}
        handleLogout={handleGuardedLogout}
        adminName={adminProfile?.full_name || adminProfile?.username}
      />

      <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        <AdminSidebar
          lang={lang}
          activeTab={activeTab}
          navItems={navItems}
          handleNavClick={handleNavClick}
          setCurrentRoute={handleGuardedRouteChange}
          handleLogout={handleGuardedLogout}
        />

        <main className="lg:col-span-9 min-w-0 space-y-6">
          <Suspense fallback={<AdminTabLoadingFallback lang={lang} />}>
            {activeTab === 'dashboard' && (
              <DashboardTab
                lang={lang}
                handleTabSwitch={handleTabSwitch}
                inquiryCounts={inquiryCounts}
                volunteerCounts={volunteerCounts}
                adminProfile={adminProfile}
              />
            )}

            {activeTab === 'inbox' && (
              <InboxTab
                lang={lang}
                isAuthenticated={isAuthenticated}
                showToast={showToast}
                inquiryCounts={inquiryCounts}
                setInquiryCounts={setInquiryCounts}
              />
            )}

            {activeTab === 'volunteers' && (
              <VolunteersTab
                lang={lang}
                isAuthenticated={isAuthenticated}
                showToast={showToast}
                volunteerCounts={volunteerCounts}
                setVolunteerCounts={setVolunteerCounts}
              />
            )}

            {activeTab === 'officials' && (
              <OfficialsTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'videos' && (
              <VideosTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'gallery' && (
              <GalleryTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'initiatives' && (
              <InitiativesTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'events' && (
              <EventsTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'news' && (
              <NewsTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'schemes' && (
              <SchemesTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'reports' && (
              <ReportsTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'settings' && (
              <SettingsTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'homepage' && (
              <HomePageTab
                lang={lang}
                showToast={showToast}
                setActiveTab={setActiveTab}
              />
            )}

            {activeTab === 'pages' && (
              <PagesSectionsTab lang={lang} showToast={showToast} />
            )}

            {activeTab === 'media' && (
              <MediaLibraryTab lang={lang} showToast={showToast} />
            )}
          </Suspense>
        </main>
      </div>

      <AdminToast message={toastState?.message ?? null} variant={toastState?.variant} />
    </div>
  );
};

export const AdminShell: React.FC = () => {
  return (
    <ConfirmProvider>
      <WorkspaceDirtyProvider>
        <AdminShellInner />
      </WorkspaceDirtyProvider>
    </ConfirmProvider>
  );
};
