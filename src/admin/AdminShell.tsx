import React, { useState, useEffect } from 'react';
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

import { DashboardTab } from './dashboard/DashboardTab';
import { SettingsTab } from './settings/SettingsTab';
import { VideosTab } from './videos/VideosTab';
import { InboxTab } from './inbox/InboxTab';
import { VolunteersTab } from './volunteers/VolunteersTab';
import { NewsTab } from './news/NewsTab';
import { InitiativesTab } from './initiatives/InitiativesTab';
import { OfficialsTab } from './officials/OfficialsTab';
import { SchemesTab } from './schemes/SchemesTab';
import { ReportsTab } from './reports/ReportsTab';
import { EventsTab } from './events/EventsTab';
import { GalleryTab } from './gallery/GalleryTab';
import { HomePageTab } from './home-page/HomePageTab';
import { PagesSectionsTab } from './pages-sections/PagesSectionsTab';
import { MediaLibraryTab } from './media/MediaLibraryTab';

const AdminShellInner: React.FC = () => {
  const { lang, setLang, setCurrentRoute } = useSanstha();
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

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
    programs_schemes: 'initiatives',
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

        <main className="lg:col-span-9 space-y-6">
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
        </main>
      </div>

      <AdminToast message={toastMessage} />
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
