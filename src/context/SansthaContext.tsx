import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  SansthaState,
  PageRoute,
  OfficialItem,
  InitiativeItem,
  GalleryAlbumItem,
  GalleryItem,
  VideoItem,
  ReportItem,
  AnnouncementItem,
  EventItem,
  GovernmentSchemeItem,
  ContactInfo,
  SitePageItem,
  PageSectionItem,
} from '../types/index.ts';
import { EMPTY_SANSTHA_STATE } from './emptyState.ts';
import { SansthaContextType, VALID_PAGE_ROUTES } from './types.ts';
import { TRANSLATIONS, LangMode } from '../utils/i18n.ts';
import { ApiClient } from '../api';
import { LatestContentRequestGuard } from './contentRefreshGuard.ts';

export { EMPTY_SANSTHA_STATE } from './emptyState.ts';
export type { SansthaContextType } from './types.ts';

const SansthaContext = createContext<SansthaContextType | undefined>(undefined);
const LANG_STORAGE_KEY = 'shrikrushna_sanstha_lang_v3';

const getInitialRouteFromHash = (): PageRoute => {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace('#/', '').replace('#', '');
  if (hash === 'events') return 'events';
  if (VALID_PAGE_ROUTES.includes(hash as PageRoute)) return hash as PageRoute;
  if (hash.length > 0) return hash as PageRoute;
  return 'home';
};

export const SansthaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SansthaState>(EMPTY_SANSTHA_STATE);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [currentRoute, setCurrentRoute] = useState<PageRoute>(getInitialRouteFromHash);
  const [selectedInitiativeId, setSelectedInitiativeId] = useState<string | null>(null);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState<GalleryItem | null>(null);
  const [siteSettings, setSiteSettings] = useState<Record<string, { mr: string; en: string; description?: string }>>({});

  const [lang, setLangState] = useState<LangMode>(() => {
    try {
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === 'en' || savedLang === 'mr') return savedLang;
    } catch {}
    return 'mr';
  });

  const setLang = (newLang: LangMode) => {
    setLangState(newLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, newLang);
      document.documentElement.lang = newLang;
    } catch {}
  };

  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const refreshGuardRef = useRef(new LatestContentRequestGuard());

  const notifyBroadcast = (action: string) => {
    try {
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage({ type: 'CONTENT_UPDATED', action, timestamp: Date.now() });
      } else if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('shrikrushna_sanstha_sync');
        bc.postMessage({ type: 'CONTENT_UPDATED', action, timestamp: Date.now() });
        setTimeout(() => {
          try {
            bc.close();
          } catch {}
        }, 1000);
      }
      localStorage.setItem('shrikrushna_last_sync_timestamp', `${Date.now()}_${Math.random()}`);
    } catch {}
  };

  const refreshContent = async (options: { adminPreview?: boolean } = {}) => {
    await refreshGuardRef.current.runLatest(
      () => ApiClient.getMappedPublicContent(options),
      {
        onStart: () => {
          setIsLoading(true);
          setError(null);
        },
        onSuccess: (response) => {
          if (response?.siteSettings) setSiteSettings(response.siteSettings);
          if (response?.sansthaState) {
            const s = response.sansthaState;
            setState({
              ...EMPTY_SANSTHA_STATE,
              ...s,
              officials: Array.isArray(s.officials) ? s.officials : [],
              initiatives: Array.isArray(s.initiatives) ? s.initiatives : [],
              events: Array.isArray(s.events) ? s.events : [],
              albums: Array.isArray(s.albums) ? s.albums : [],
              gallery: Array.isArray(s.gallery) ? s.gallery : [],
              videos: Array.isArray(s.videos) ? s.videos : [],
              reports: Array.isArray(s.reports) ? s.reports : [],
              announcements: Array.isArray(s.announcements) ? s.announcements : [],
              governmentSchemes: Array.isArray(s.governmentSchemes) ? s.governmentSchemes : [],
              contactInfo: { ...EMPTY_SANSTHA_STATE.contactInfo, ...(s.contactInfo || {}) },
              sitePages: Array.isArray(s.sitePages) ? s.sitePages : [],
              pageSections: Array.isArray(s.pageSections) ? s.pageSections : [],
            });
            setError(null);
          }
        },
        onError: (err) => {
          const msg = err instanceof Error ? err.message : 'Failed to fetch content from server';
          console.warn('API content fetch failed:', msg);
          setError(msg);
        },
        onFinishLatest: () => {
          setIsLoading(false);
        },
      }
    );
  };

  useEffect(() => {
    void refreshContent();
  }, []);

  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        bc = new BroadcastChannel('shrikrushna_sanstha_sync');
        broadcastChannelRef.current = bc;
        bc.onmessage = (event) => {
          if (event?.data?.type === 'CONTENT_UPDATED') {
            void refreshContent({ adminPreview: Boolean(ApiClient.getStoredToken()) });
          }
        };
      } catch {}
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'shrikrushna_last_sync_timestamp') {
        void refreshContent({ adminPreview: Boolean(ApiClient.getStoredToken()) });
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      if (bc) {
        try {
          bc.close();
        } catch {}
      }
      broadcastChannelRef.current = null;
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const handleHash = () => setCurrentRoute(getInitialRouteFromHash());
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const navigateTo = (route: PageRoute) => {
    setCurrentRoute(route);
    window.location.hash = `#/${route}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runMutation = async (
    fn: () => Promise<unknown>,
    actionName: string,
    defaultErrorMessage: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      await fn();
      await refreshContent({ adminPreview: Boolean(ApiClient.getStoredToken()) });
      notifyBroadcast(actionName);
      return { success: true };
    } catch (err: unknown) {
      console.error(`Mutation failed (${actionName}):`, err);
      return { success: false, error: err instanceof Error ? err.message : defaultErrorMessage };
    }
  };

  const addOfficial = (item: Omit<OfficialItem, 'id'>) =>
    runMutation(() => ApiClient.createOfficial(item), 'official_created', 'Failed to create official');
  const updateOfficial = (id: string, updated: Partial<OfficialItem>) =>
    runMutation(() => ApiClient.updateOfficial(id, updated), 'official_updated', 'Failed to update official');
  const deleteOfficial = (id: string) =>
    runMutation(() => ApiClient.deleteOfficial(id), 'official_deleted', 'Failed to delete official');

  const updateSiteSetting = (key: string, data: { valueMr?: string; valueEn?: string; description?: string }) =>
    runMutation(() => ApiClient.updateSiteSetting(key, data), 'setting_updated', 'Failed to update site setting');

  const addInitiative = (item: Omit<InitiativeItem, 'id'>) =>
    runMutation(() => ApiClient.createInitiative(item), 'initiative_created', 'Failed to save initiative');
  const updateInitiative = (id: string, updated: Partial<InitiativeItem>) =>
    runMutation(() => ApiClient.updateInitiative(id, updated), 'initiative_updated', 'Failed to update initiative');
  const deleteInitiative = (id: string) =>
    runMutation(() => ApiClient.deleteInitiative(id), 'initiative_deleted', 'Failed to delete initiative');

  const addAlbum = (item: Omit<GalleryAlbumItem, 'id'>) =>
    runMutation(() => ApiClient.createAlbum(item), 'album_created', 'Failed to save album');
  const updateAlbum = (id: string, updated: Partial<GalleryAlbumItem>) =>
    runMutation(() => ApiClient.updateAlbum(id, updated), 'album_updated', 'Failed to update album');
  const reorderAlbums = (albumId: string, targetAlbumId: string) =>
    runMutation(() => ApiClient.reorderAlbums(albumId, targetAlbumId), 'album_reordered', 'Failed to swap album order');
  const deleteAlbum = (id: string) =>
    runMutation(() => ApiClient.deleteAlbum(id), 'album_deleted', 'Failed to delete album');

  const addGalleryItem = (item: Omit<GalleryItem, 'id'>) =>
    runMutation(() => ApiClient.createGalleryPhoto(item), 'gallery_photo_created', 'Failed to save photo');
  const addGalleryPhotosBatch = (photos: Array<Omit<GalleryItem, 'id'>>) =>
    runMutation(() => ApiClient.createGalleryPhotosBatch(photos), 'gallery_photos_batch_created', 'Failed to save photos');
  const updateGalleryItem = (id: string, updated: Partial<GalleryItem>) =>
    runMutation(() => ApiClient.updateGalleryPhoto(id, updated), 'gallery_photo_updated', 'Failed to update photo');
  const deleteGalleryItem = (id: string) =>
    runMutation(() => ApiClient.deleteGalleryPhoto(id), 'gallery_photo_deleted', 'Failed to delete photo');

  const addVideoItem = (item: Omit<VideoItem, 'id'>) =>
    runMutation(() => ApiClient.createVideo(item), 'video_created', 'Failed to save video');
  const updateVideoItem = (id: string, updated: Partial<VideoItem>) =>
    runMutation(() => ApiClient.updateVideo(id, updated), 'video_updated', 'Failed to update video');
  const deleteVideoItem = (id: string) =>
    runMutation(() => ApiClient.deleteVideo(id), 'video_deleted', 'Failed to delete video');

  const addReportItem = (item: Omit<ReportItem, 'id'>) =>
    runMutation(() => ApiClient.createReport(item), 'report_created', 'Failed to save report');
  const updateReportItem = (id: string, updated: Partial<ReportItem>) =>
    runMutation(() => ApiClient.updateReport(id, updated), 'report_updated', 'Failed to update report');
  const deleteReportItem = (id: string) =>
    runMutation(() => ApiClient.deleteReport(id), 'report_deleted', 'Failed to delete report');

  const addAnnouncement = (item: Omit<AnnouncementItem, 'id'>) =>
    runMutation(() => ApiClient.createAnnouncement(item), 'announcement_created', 'Failed to save announcement');
  const updateAnnouncement = (id: string, updated: Partial<AnnouncementItem>) =>
    runMutation(() => ApiClient.updateAnnouncement(id, updated), 'announcement_updated', 'Failed to update announcement');
  const deleteAnnouncement = (id: string) =>
    runMutation(() => ApiClient.deleteAnnouncement(id), 'announcement_deleted', 'Failed to delete announcement');

  const addEvent = (item: Omit<EventItem, 'id'>) =>
    runMutation(() => ApiClient.createEvent(item), 'event_created', 'Failed to save event');
  const updateEvent = (id: string, updated: Partial<EventItem>) =>
    runMutation(() => ApiClient.updateEvent(id, updated), 'event_updated', 'Failed to update event');
  const deleteEvent = (id: string) =>
    runMutation(() => ApiClient.deleteEvent(id), 'event_deleted', 'Failed to delete event');

  const addGovernmentScheme = (item: Omit<GovernmentSchemeItem, 'id'>) =>
    runMutation(() => ApiClient.createScheme(item), 'scheme_created', 'Failed to save scheme');
  const updateGovernmentScheme = (id: string, updated: Partial<GovernmentSchemeItem>) =>
    runMutation(() => ApiClient.updateScheme(id, updated), 'scheme_updated', 'Failed to update scheme');
  const deleteGovernmentScheme = (id: string) =>
    runMutation(() => ApiClient.deleteScheme(id), 'scheme_deleted', 'Failed to delete scheme');

  const updateContactInfo = (info: Partial<ContactInfo>) =>
    runMutation(() => ApiClient.updateContactInfo(info), 'contact_updated', 'Failed to update contact info');

  const addPageSection = async (
    section: Omit<PageSectionItem, 'id'>
  ): Promise<{ success: boolean; error?: string; section?: PageSectionItem }> => {
    try {
      const created = await ApiClient.createPageSection(section);
      await refreshContent({ adminPreview: true });
      notifyBroadcast('ADD_PAGE_SECTION');
      return { success: true, section: created };
    } catch (err: unknown) {
      console.error('Failed to create page section:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to create page section' };
    }
  };

  const updatePageSection = async (
    id: number,
    section: Partial<PageSectionItem>
  ): Promise<{ success: boolean; error?: string; section?: PageSectionItem }> => {
    try {
      const updated = await ApiClient.updatePageSection(id, section);
      await refreshContent({ adminPreview: true });
      notifyBroadcast('UPDATE_PAGE_SECTION');
      return { success: true, section: updated };
    } catch (err: unknown) {
      console.error('Failed to update page section:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to update page section' };
    }
  };

  const deletePageSection = (id: number) =>
    runMutation(() => ApiClient.deletePageSection(id), 'DELETE_PAGE_SECTION', 'Failed to delete page section');

  const updateSitePage = (slug: string, data: Partial<SitePageItem>) =>
    runMutation(() => ApiClient.updateSitePage(slug, data), 'UPDATE_SITE_PAGE', 'Failed to update site page');

  const resetToDefault = () => {
    setState(EMPTY_SANSTHA_STATE);
  };

  const exportDataJson = () => JSON.stringify(state, null, 2);

  const importDataJson = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr) as SansthaState;
      if (parsed && Array.isArray(parsed.initiatives) && Array.isArray(parsed.gallery)) {
        setState(parsed);
        return true;
      }
    } catch (e) {
      console.error('Invalid import JSON:', e);
    }
    return false;
  };

  const t = TRANSLATIONS[lang] || TRANSLATIONS.mr;

  return (
    <SansthaContext.Provider
      value={{
        state,
        currentRoute,
        setCurrentRoute: navigateTo,
        selectedInitiativeId,
        setSelectedInitiativeId,
        selectedGalleryImage,
        setSelectedGalleryImage,
        lang,
        setLang,
        t,
        isLoading,
        error,
        refreshContent,
        siteSettings,
        updateSiteSetting,
        addOfficial,
        updateOfficial,
        deleteOfficial,
        addInitiative,
        updateInitiative,
        deleteInitiative,
        addAlbum,
        updateAlbum,
        reorderAlbums,
        deleteAlbum,
        addGalleryItem,
        addGalleryPhotosBatch,
        updateGalleryItem,
        deleteGalleryItem,
        addVideoItem,
        updateVideoItem,
        deleteVideoItem,
        addReportItem,
        updateReportItem,
        deleteReportItem,
        addAnnouncement,
        updateAnnouncement,
        deleteAnnouncement,
        addEvent,
        updateEvent,
        deleteEvent,
        addGovernmentScheme,
        updateGovernmentScheme,
        deleteGovernmentScheme,
        updateContactInfo,
        addPageSection,
        updatePageSection,
        deletePageSection,
        updateSitePage,
        resetToDefault,
        exportDataJson,
        importDataJson,
      }}
    >
      {children}
    </SansthaContext.Provider>
  );
};

export const useSanstha = () => {
  const context = useContext(SansthaContext);
  if (!context) {
    throw new Error('useSanstha must be used within a SansthaProvider');
  }
  return context;
};
