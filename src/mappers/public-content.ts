import type {
  SansthaState,
  OfficialItem,
  InitiativeItem,
  EventItem,
  GalleryAlbumItem,
  GalleryItem,
  VideoItem,
  ReportItem,
  AnnouncementItem,
  GovernmentSchemeItem,
  SitePageItem,
  PageSectionItem,
} from '../types/index.ts';
import { pickFallback } from '../utils/pickText.ts';
import { mapOfficialFromDb } from './officials.ts';
import { mapInitiativeFromDb } from './initiatives.ts';
import { mapEventFromDb } from './events.ts';
import { mapGalleryAlbumFromDb, mapGalleryPhotoFromDb } from './albums-gallery.ts';
import { mapVideoFromDb } from './videos.ts';
import { mapReportFromDb } from './reports.ts';
import { mapAnnouncementFromDb } from './announcements.ts';
import { mapContactInfoFromDb } from './settings-contact.ts';
import { mapSchemeFromDb } from './schemes.ts';
import { mapSitePageFromDb, mapPageSectionFromDb } from './pages-sections.ts';

export interface PublicContentResponse {
  sansthaState: Partial<SansthaState>;
  governmentSchemes: GovernmentSchemeItem[];
  siteSettings: Record<string, { mr: string; en: string; description?: string }>;
  sitePages?: SitePageItem[];
  pageSections?: PageSectionItem[];
  isAdminPreview: boolean;
}

export function mapPublicContentPayload(payload: any): PublicContentResponse {
  const data = payload?.data || {};
  const isAdmin = Boolean(payload?.isAdminPreview);

  const officials: OfficialItem[] = (Array.isArray(data.officials)
    ? data.officials.map(mapOfficialFromDb)
    : []
  ).map((o: OfficialItem) => (isAdmin ? o : {
    ...o,
    nameEn: pickFallback(o.nameEn, o.name),
    roleEn: pickFallback(o.roleEn, o.role),
    bioEn: pickFallback(o.bioEn, o.bio) || undefined,
  }));

  const initiatives: InitiativeItem[] = (Array.isArray(data.initiatives)
    ? data.initiatives.map((i: any) => mapInitiativeFromDb(i, i.photos))
    : []
  ).map((i: InitiativeItem) => (isAdmin ? i : {
    ...i,
    titleEn: pickFallback(i.titleEn, i.title),
    locationEn: pickFallback(i.locationEn, i.location) || undefined,
    summaryEn: pickFallback(i.summaryEn, i.summary),
    descriptionEn: pickFallback(i.descriptionEn, i.description),
  }));

  const events: EventItem[] = (Array.isArray(data.events)
    ? data.events.map((e: any) => mapEventFromDb(e, e.photos))
    : []
  ).map((e: EventItem) => (isAdmin ? e : {
    ...e,
    titleEn: pickFallback(e.titleEn, e.title),
    eventDateTextEn: pickFallback(e.eventDateTextEn, e.eventDateTextMr) || undefined,
    venueEn: pickFallback(e.venueEn, e.venue),
    summaryEn: pickFallback(e.summaryEn, e.summary),
    descriptionEn: pickFallback(e.descriptionEn, e.description),
  }));

  const albums: GalleryAlbumItem[] = (Array.isArray(data.albums)
    ? data.albums.map(mapGalleryAlbumFromDb)
    : []
  ).map((a: GalleryAlbumItem) => (isAdmin ? a : {
    ...a,
    titleEn: pickFallback(a.titleEn, a.title),
    descriptionEn: pickFallback(a.descriptionEn, a.description) || undefined,
  }));

  const gallery: GalleryItem[] = (Array.isArray(data.gallery)
    ? data.gallery.map(mapGalleryPhotoFromDb)
    : []
  ).map((g: GalleryItem) => (isAdmin ? g : {
    ...g,
    titleEn: pickFallback(g.titleEn, g.title),
    captionEn: pickFallback(g.captionEn, g.caption),
    altTextEn: pickFallback(g.altTextEn, g.altText) || undefined,
  }));

  const videos: VideoItem[] = (Array.isArray(data.videos)
    ? data.videos.map(mapVideoFromDb)
    : []
  ).map((v: VideoItem) => (isAdmin ? v : {
    ...v,
    titleEn: pickFallback(v.titleEn, v.title),
    descriptionEn: pickFallback(v.descriptionEn, v.description),
    durationFormattedEn: pickFallback(v.durationFormattedEn, v.durationFormatted) || undefined,
  }));

  const reports: ReportItem[] = (Array.isArray(data.reports)
    ? data.reports.map(mapReportFromDb)
    : []
  ).map((r: ReportItem) => (isAdmin ? r : {
    ...r,
    titleEn: pickFallback(r.titleEn, r.title),
    periodEn: pickFallback(r.periodEn, r.period),
    categoryEn: pickFallback(r.categoryEn, r.category) || undefined,
    summaryEn: pickFallback(r.summaryEn, r.summary),
  }));

  const announcements: AnnouncementItem[] = (Array.isArray(data.announcements)
    ? data.announcements.map((a: any) => mapAnnouncementFromDb(a, a.photos))
    : []
  ).map((a: AnnouncementItem) => (isAdmin ? a : {
    ...a,
    titleEn: pickFallback(a.titleEn, a.title),
    dateEn: pickFallback(a.dateEn, a.date) || undefined,
    summaryEn: pickFallback(a.summaryEn, a.summary),
    contentEn: pickFallback(a.contentEn, a.content),
  }));

  const rawContact = mapContactInfoFromDb(data.contactInfo);
  const contactInfo = isAdmin ? rawContact : {
    ...rawContact,
    addressEn: pickFallback(rawContact.addressEn, rawContact.address) || undefined,
    talukaEn: pickFallback(rawContact.talukaEn, rawContact.taluka) || undefined,
    districtEn: pickFallback(rawContact.districtEn, rawContact.district) || undefined,
    stateEn: pickFallback(rawContact.stateEn, rawContact.state) || undefined,
    visitingHoursEn: pickFallback(rawContact.visitingHoursEn, rawContact.visitingHours) || undefined,
    regNoEn: pickFallback(rawContact.regNoEn, rawContact.regNoMr) || undefined,
    secretaryNameEn: pickFallback(rawContact.secretaryNameEn, rawContact.secretaryNameMr) || undefined,
  };

  // Segregated Government Welfare Schemes
  const governmentSchemes: GovernmentSchemeItem[] = (Array.isArray(data.governmentSchemes)
    ? data.governmentSchemes.map(mapSchemeFromDb)
    : []
  ).map((s: GovernmentSchemeItem) => (isAdmin ? s : {
    ...s,
    titleEn: pickFallback(s.titleEn, s.title),
    departmentEn: pickFallback(s.departmentEn, s.department) || undefined,
    beneficiaryCategoryEn: pickFallback(s.beneficiaryCategoryEn, s.beneficiaryCategory) || undefined,
    summaryEn: pickFallback(s.summaryEn, s.summary),
    eligibilityEn: pickFallback(s.eligibilityEn, s.eligibility) || undefined,
    documentsRequiredEn: pickFallback(s.documentsRequiredEn, s.documentsRequired) || undefined,
    benefitsEn: pickFallback(s.benefitsEn, s.benefits) || undefined,
  }));

  // Site Pages & Page Sections
  const sitePages: SitePageItem[] = (Array.isArray(data.sitePages)
    ? data.sitePages.map(mapSitePageFromDb)
    : []
  ).map((p: SitePageItem) => (isAdmin ? p : {
    ...p,
    titleEn: pickFallback(p.titleEn, p.titleMr),
    metaDescriptionEn: pickFallback(p.metaDescriptionEn, p.metaDescriptionMr) || undefined,
    sections: p.sections?.map((sec: PageSectionItem) => ({
      ...sec,
      titleEn: pickFallback(sec.titleEn, sec.titleMr),
      subtitleEn: pickFallback(sec.subtitleEn, sec.subtitleMr) || undefined,
      contentEn: pickFallback(sec.contentEn, sec.contentMr),
      imageAltEn: pickFallback(sec.imageAltEn, sec.imageAltMr) || undefined,
    })),
  }));

  const pageSections: PageSectionItem[] = (Array.isArray(data.pageSections)
    ? data.pageSections.map(mapPageSectionFromDb)
    : []
  ).map((sec: PageSectionItem) => (isAdmin ? sec : {
    ...sec,
    titleEn: pickFallback(sec.titleEn, sec.titleMr),
    subtitleEn: pickFallback(sec.subtitleEn, sec.subtitleMr) || undefined,
    contentEn: pickFallback(sec.contentEn, sec.contentMr),
    imageAltEn: pickFallback(sec.imageAltEn, sec.imageAltMr) || undefined,
  }));

  // Site Settings Dictionary
  const siteSettings: Record<string, { mr: string; en: string; description?: string }> = {};
  if (Array.isArray(data.siteSettings)) {
    data.siteSettings.forEach((item: any) => {
      if (item.key_name) {
        const mrVal = item.value_mr || '';
        const enVal = item.value_en || '';
        siteSettings[item.key_name] = {
          mr: mrVal,
          en: isAdmin ? enVal : pickFallback(enVal, mrVal),
          description: item.description || undefined,
        };
      }
    });
  }

  return {
    sansthaState: {
      officials,
      initiatives,
      events,
      albums,
      gallery,
      videos,
      reports,
      announcements,
      governmentSchemes,
      contactInfo,
      sitePages,
      pageSections,
    },
    governmentSchemes,
    siteSettings,
    sitePages,
    pageSections,
    isAdminPreview: Boolean(payload?.isAdminPreview),
  };
}
