import { EventItem, EventPhoto, EventStatus } from '../../types';
import { getEventPhase } from '../../utils/eventPhase';

interface SaveEventArgs {
  lang: 'mr' | 'en';
  editingEventId: string | null;
  existingEvents: EventItem[];
  eventTitle: string;
  eventTitleEn: string;
  eventCategory: EventItem['category'];
  eventStartDate: string;
  eventEndDate: string;
  eventDateTextMr: string;
  eventDateTextEn: string;
  eventTime: string;
  eventVenue: string;
  eventVenueEn: string;
  eventStatus: EventItem['status'];
  eventSummary: string;
  eventSummaryEn: string;
  eventDescription: string;
  eventDescriptionEn: string;
  eventCoverUrl: string;
  eventExtraImages: string[];
  eventIsFeatured: boolean;
  eventPublished: boolean;
  eventDisplayOrder: number;
  addEvent: (item: Omit<EventItem, 'id'>) => Promise<{ success: boolean; error?: string }>;
  updateEvent: (id: string, item: Partial<EventItem>) => Promise<{ success: boolean; error?: string }>;
  showToast: (msg: string, variant?: 'success' | 'error') => void;
  resetEventForm: () => void;
}

export async function executeSaveEvent(args: SaveEventArgs): Promise<boolean> {
  const {
    lang,
    editingEventId,
    existingEvents,
    eventTitle,
    eventTitleEn,
    eventCategory,
    eventStartDate,
    eventEndDate,
    eventDateTextMr,
    eventDateTextEn,
    eventTime,
    eventVenue,
    eventVenueEn,
    eventStatus,
    eventSummary,
    eventSummaryEn,
    eventDescription,
    eventDescriptionEn,
    eventCoverUrl,
    eventExtraImages,
    eventIsFeatured,
    eventPublished,
    eventDisplayOrder,
    addEvent,
    updateEvent,
    showToast,
    resetEventForm,
  } = args;

  if (!eventTitle.trim()) {
    showToast(
      lang === 'mr'
        ? 'कृपया कार्यक्रमाचे नाव (मराठी) प्रविष्ट करा.'
        : 'Please enter event title (Marathi).'
    );
    return false;
  }
  if (!eventSummary.trim()) {
    showToast(
      lang === 'mr' ? 'कृपया कार्यक्रमाचा सारांश प्रविष्ट करा.' : 'Please enter event summary.'
    );
    return false;
  }
  if (!eventStartDate.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(eventStartDate.trim())) {
    showToast(
      lang === 'mr'
        ? 'कृपया वैध सुरू होण्याची तारीख निवडा (YYYY-MM-DD).'
        : 'Please select a valid start date (YYYY-MM-DD).'
    );
    return false;
  }
  if (eventEndDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(eventEndDate.trim())) {
    showToast(
      lang === 'mr'
        ? 'कृपया समाप्तीची तारीख वैध स्वरूपात द्या (YYYY-MM-DD).'
        : 'Please enter a valid end date (YYYY-MM-DD).'
    );
    return false;
  }
  const trimmedCover = eventCoverUrl.trim();
  const isValidCover =
    !trimmedCover ||
    trimmedCover.startsWith('https://') ||
    trimmedCover.startsWith('/backend-php-mysql/uploads/') ||
    trimmedCover.startsWith('/uploads/') ||
    trimmedCover.startsWith('uploads/');
  if (!isValidCover) {
    showToast(
      lang === 'mr'
        ? 'कव्हर फोटोसाठी सुरक्षित HTTPS किंवा अपलोड केलेली लिंक आवश्यक आहे.'
        : 'HTTPS URL or uploaded image is required for cover.',
      'error'
    );
    return false;
  }

  const existing = editingEventId
    ? existingEvents.find((evt) => evt.id === editingEventId)
    : null;

  const photos: EventPhoto[] = eventExtraImages
    .map((url, idx) => ({
      eventId: editingEventId || undefined,
      imageUrl: url.trim(),
      displayOrder: idx + 1,
    }))
    .filter(
      (p) =>
        p.imageUrl &&
        (p.imageUrl.startsWith('https://') ||
          p.imageUrl.startsWith('/backend-php-mysql/uploads/') ||
          p.imageUrl.startsWith('uploads/') ||
          p.imageUrl.startsWith('/'))
    );

  const payload: Omit<EventItem, 'id'> = {
    title: eventTitle.trim(),
    titleEn: eventTitleEn.trim(),
    category: eventCategory,
    startDate: eventStartDate.trim(),
    endDate: eventEndDate.trim() || undefined,
    eventDateTextMr: eventDateTextMr.trim() || undefined,
    eventDateTextEn: eventDateTextEn.trim() || undefined,
    eventTime: eventTime.trim() || undefined,
    venue: eventVenue.trim() || 'नादरपूर, ता. कन्नड',
    venueEn: eventVenueEn.trim(),
    status:
      eventStatus === 'cancelled'
        ? 'cancelled'
        : getEventPhase({
            startDate: eventStartDate.trim(),
            endDate: eventEndDate.trim() || undefined,
            status: eventStatus,
          }),
    summary: eventSummary.trim(),
    summaryEn: eventSummaryEn.trim(),
    description: eventDescription.trim() || (existing?.description ?? eventSummary.trim()),
    descriptionEn: eventDescriptionEn.trim(),
    coverImageUrl: eventCoverUrl.trim() || undefined,
    isFeatured: eventIsFeatured,
    published: eventPublished,
    displayOrder: Number(eventDisplayOrder) || 0,
    photos: photos,
  };

  try {
    if (editingEventId) {
      const res = await updateEvent(editingEventId, payload);
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'कार्यक्रम यशस्वीरित्या अद्ययावत केला!'
            : 'Event updated successfully!'
        );
        resetEventForm();
        return true;
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'कार्यक्रम अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update event.')
        );
      }
    } else {
      const res = await addEvent(payload);
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'नवीन कार्यक्रम यशस्वीरित्या जतन केला!'
            : 'Event created successfully!'
        );
        resetEventForm();
        return true;
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'कार्यक्रम जतन करण्यात त्रुटी आली.' : 'Failed to save event.')
        );
      }
    }
  } catch (err: any) {
    showToast(
      err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.')
    );
  }
  return false;
}
