import * as client from './client.ts';
import * as auth from './auth.ts';
import * as publicContent from './public-content.ts';
import * as inquiriesVolunteers from './inquiries-volunteers.ts';
import * as videos from './videos.ts';
import * as announcements from './announcements.ts';
import * as schemes from './schemes.ts';
import * as initiatives from './initiatives.ts';
import * as events from './events.ts';
import * as officials from './officials.ts';
import * as reports from './reports.ts';
import * as albumsGallery from './albums-gallery.ts';
import * as upload from './upload.ts';
import * as settingsContact from './settings-contact.ts';
import * as pagesSections from './pages-sections.ts';
import * as media from './media.ts';

export type { AdminProfile, VerifySessionResult, LoginResult } from './client.ts';
export * from './client.ts';
export * from './auth.ts';
export * from './public-content.ts';
export * from './inquiries-volunteers.ts';
export * from './videos.ts';
export * from './announcements.ts';
export * from './schemes.ts';
export * from './initiatives.ts';
export * from './events.ts';
export * from './officials.ts';
export * from './reports.ts';
export * from './albums-gallery.ts';
export * from './upload.ts';
export * from './uploadDiagnostics.ts';
export * from './settings-contact.ts';
export * from './pages-sections.ts';
export * from './media.ts';

/**
 * Backward-compatible facade preserving ApiClient static method signatures.
 */
export class ApiClient {
  public static readonly SESSION_AUTH_KEY = client.SESSION_AUTH_KEY;
  public static readonly SESSION_ADMIN_KEY = client.SESSION_ADMIN_KEY;
  public static readonly API_BASE = client.API_BASE;

  public static onAuthFailure = client.onAuthFailure;
  public static triggerAuthFailure = client.triggerAuthFailure;
  public static getStoredToken = client.getStoredToken;
  public static getStoredProfile = client.getStoredProfile;
  public static saveSession = client.saveSession;
  public static clearSession = client.clearSession;
  public static authFetch = client.authFetch;

  public static verifySession = auth.verifySession;
  public static login = auth.login;
  public static logout = auth.logout;

  public static getPublicContent = publicContent.getPublicContent;
  public static getMappedPublicContent = publicContent.getMappedPublicContent;
  public static getPublicResource = publicContent.getPublicResource;

  public static submitInquiry = inquiriesVolunteers.submitInquiry;
  public static submitVolunteer = inquiriesVolunteers.submitVolunteer;
  public static getInquiries = inquiriesVolunteers.getInquiries;
  public static updateInquiryStatus = inquiriesVolunteers.updateInquiryStatus;
  public static deleteInquiry = inquiriesVolunteers.deleteInquiry;
  public static getVolunteers = inquiriesVolunteers.getVolunteers;
  public static updateVolunteerStatus = inquiriesVolunteers.updateVolunteerStatus;
  public static deleteVolunteer = inquiriesVolunteers.deleteVolunteer;

  public static createVideo = videos.createVideo;
  public static updateVideo = videos.updateVideo;
  public static deleteVideo = videos.deleteVideo;

  public static createAnnouncement = announcements.createAnnouncement;
  public static updateAnnouncement = announcements.updateAnnouncement;
  public static deleteAnnouncement = announcements.deleteAnnouncement;

  public static createScheme = schemes.createScheme;
  public static updateScheme = schemes.updateScheme;
  public static deleteScheme = schemes.deleteScheme;

  public static createInitiative = initiatives.createInitiative;
  public static updateInitiative = initiatives.updateInitiative;
  public static deleteInitiative = initiatives.deleteInitiative;

  public static createEvent = events.createEvent;
  public static updateEvent = events.updateEvent;
  public static deleteEvent = events.deleteEvent;

  public static createOfficial = officials.createOfficial;
  public static updateOfficial = officials.updateOfficial;
  public static deleteOfficial = officials.deleteOfficial;

  public static createReport = reports.createReport;
  public static updateReport = reports.updateReport;
  public static deleteReport = reports.deleteReport;

  public static updateContactInfo = settingsContact.updateContactInfo;

  public static createAlbum = albumsGallery.createAlbum;
  public static updateAlbum = albumsGallery.updateAlbum;
  public static reorderAlbums = albumsGallery.reorderAlbums;
  public static deleteAlbum = albumsGallery.deleteAlbum;
  public static createGalleryPhoto = albumsGallery.createGalleryPhoto;
  public static createGalleryPhotosBatch = albumsGallery.createGalleryPhotosBatch;
  public static updateGalleryPhoto = albumsGallery.updateGalleryPhoto;
  public static deleteGalleryPhoto = albumsGallery.deleteGalleryPhoto;

  public static uploadImage = upload.uploadImage;
  public static uploadGalleryImages = upload.uploadGalleryImages;

  public static updateSiteSetting = settingsContact.updateSiteSetting;
  public static updateSitePage = settingsContact.updateSitePage;

  public static getPageSections = pagesSections.getPageSections;
  public static createPageSection = pagesSections.createPageSection;
  public static updatePageSection = pagesSections.updatePageSection;
  public static deletePageSection = pagesSections.deletePageSection;

  public static getMediaFiles = media.getMediaFiles;
  public static updateMediaFile = media.updateMediaFile;
  public static deleteMediaFile = media.deleteMediaFile;
  public static bulkDeleteUnusedMedia = media.bulkDeleteUnusedMedia;
}
