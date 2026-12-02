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
import { TRANSLATIONS, LangMode } from '../utils/i18n.ts';

export interface SansthaContextType {
  state: SansthaState;
  currentRoute: PageRoute;
  setCurrentRoute: (route: PageRoute) => void;
  selectedInitiativeId: string | null;
  setSelectedInitiativeId: (id: string | null) => void;
  selectedGalleryImage: GalleryItem | null;
  setSelectedGalleryImage: (img: GalleryItem | null) => void;
  lang: LangMode;
  setLang: (lang: LangMode) => void;
  t: typeof TRANSLATIONS.mr;
  isLoading: boolean;
  error: string | null;
  refreshContent: (options?: { adminPreview?: boolean }) => Promise<void>;
  siteSettings: Record<string, { mr: string; en: string; description?: string }>;
  addOfficial: (item: Omit<OfficialItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateOfficial: (id: string, item: Partial<OfficialItem>) => Promise<{ success: boolean; error?: string }>;
  deleteOfficial: (id: string) => Promise<{ success: boolean; error?: string }>;
  updateSiteSetting: (
    key: string,
    data: { valueMr?: string; valueEn?: string; description?: string }
  ) => Promise<{ success: boolean; error?: string }>;
  addInitiative: (item: Omit<InitiativeItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateInitiative: (id: string, item: Partial<InitiativeItem>) => Promise<{ success: boolean; error?: string }>;
  deleteInitiative: (id: string) => Promise<{ success: boolean; error?: string }>;
  addAlbum: (item: Omit<GalleryAlbumItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateAlbum: (id: string, item: Partial<GalleryAlbumItem>) => Promise<{ success: boolean; error?: string }>;
  reorderAlbums: (albumId: string, targetAlbumId: string) => Promise<{ success: boolean; error?: string }>;
  deleteAlbum: (id: string) => Promise<{ success: boolean; error?: string }>;
  addGalleryItem: (item: Omit<GalleryItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  addGalleryPhotosBatch: (photos: Array<Omit<GalleryItem, 'id'>>) => Promise<{ success: boolean; error?: string }>;
  updateGalleryItem: (id: string, item: Partial<GalleryItem>) => Promise<{ success: boolean; error?: string }>;
  deleteGalleryItem: (id: string) => Promise<{ success: boolean; error?: string }>;
  addVideoItem: (item: Omit<VideoItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateVideoItem: (id: string, item: Partial<VideoItem>) => Promise<{ success: boolean; error?: string }>;
  deleteVideoItem: (id: string) => Promise<{ success: boolean; error?: string }>;
  addReportItem: (item: Omit<ReportItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateReportItem: (id: string, item: Partial<ReportItem>) => Promise<{ success: boolean; error?: string }>;
  deleteReportItem: (id: string) => Promise<{ success: boolean; error?: string }>;
  addAnnouncement: (item: Omit<AnnouncementItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateAnnouncement: (id: string, item: Partial<AnnouncementItem>) => Promise<{ success: boolean; error?: string }>;
  deleteAnnouncement: (id: string) => Promise<{ success: boolean; error?: string }>;
  addEvent: (item: Omit<EventItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateEvent: (id: string, item: Partial<EventItem>) => Promise<{ success: boolean; error?: string }>;
  deleteEvent: (id: string) => Promise<{ success: boolean; error?: string }>;
  addGovernmentScheme: (item: Omit<GovernmentSchemeItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateGovernmentScheme: (id: string, item: Partial<GovernmentSchemeItem>) => Promise<{ success: boolean; error?: string }>;
  deleteGovernmentScheme: (id: string) => Promise<{ success: boolean; error?: string }>;
  updateContactInfo: (info: Partial<ContactInfo>) => Promise<{ success: boolean; error?: string }>;
  addPageSection: (section: Omit<PageSectionItem, 'id'>) => Promise<{ success: boolean; error?: string; section?: PageSectionItem }>;
  updatePageSection: (id: number, section: Partial<PageSectionItem>) => Promise<{ success: boolean; error?: string; section?: PageSectionItem }>;
  deletePageSection: (id: number) => Promise<{ success: boolean; error?: string }>;
  updateSitePage: (slug: string, data: Partial<SitePageItem>) => Promise<{ success: boolean; error?: string }>;
  resetToDefault: () => void;
  exportDataJson: () => string;
  importDataJson: (json: string) => boolean;
}

export const VALID_PAGE_ROUTES: PageRoute[] = [
  'home',
  'about',
  'officials',
  'initiatives',
  'work',
  'gallery',
  'videos',
  'reports',
  'news',
  'events',
  'contact',
  'volunteer',
  'privacy',
  'admin',
  'schemes',
  'terms',
  'sitemap',
];
