import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { EventItem, EventStatus, CategoryKey } from '../../types';
import { EventFormSnapshot } from './eventsFormTypes';
import { executeSaveEvent } from './saveEventAction';
import { useConfirm } from '../shared/useConfirm';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateDateRange,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validateRequiredText,
} from '../../utils/adminValidation';

interface UseEventsFormProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export function useEventsForm({ lang, showToast }: UseEventsFormProps) {
  const { confirmDiscard } = useConfirm();
  const { state, addEvent, updateEvent } = useSanstha();

  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const initialEventRef = useRef<EventFormSnapshot | null>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventTitleEn, setEventTitleEn] = useState('');
  const [eventCategory, setEventCategory] = useState<CategoryKey>('शिक्षण');
  const [eventStartDate, setEventStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [eventEndDate, setEventEndDate] = useState('');
  const [eventDateTextMr, setEventDateTextMr] = useState('');
  const [eventDateTextEn, setEventDateTextEn] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventVenue, setEventVenue] = useState('नादरपूर, ता. कन्नड');
  const [eventVenueEn, setEventVenueEn] = useState('Nadarpur, Tahsil Kannad');
  const [eventStatus, setEventStatus] = useState<EventStatus>('upcoming');
  const [eventSummary, setEventSummary] = useState('');
  const [eventSummaryEn, setEventSummaryEn] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventDescriptionEn, setEventDescriptionEn] = useState('');
  const [eventCoverUrl, setEventCoverUrl] = useState('');
  const [eventExtraImages, setEventExtraImages] = useState<string[]>([]);
  const [eventExtraUrlInput, setEventExtraUrlInput] = useState('');
  const [eventIsFeatured, setEventIsFeatured] = useState(false);
  const [eventPublished, setEventPublished] = useState(true);
  const [eventDisplayOrder, setEventDisplayOrder] = useState<number>(0);
  const [isSavingEvent, setIsSavingEvent] = useState(false);
  const [isUploadingEventCover, setIsUploadingEventCover] = useState(false);
  const [eventCoverUploadProgress, setEventCoverUploadProgress] = useState(0);
  const [eventCoverUploadError, setEventCoverUploadError] = useState<string | null>(null);
  const [isUploadingEventPhoto, setIsUploadingEventPhoto] = useState(false);
  const [eventPhotoUploadProgress, setEventPhotoUploadProgress] = useState(0);
  const [eventPhotoUploadError, setEventPhotoUploadError] = useState<string | null>(null);
  const [eventFieldErrors, setEventFieldErrors] = useState<
    FieldErrorMap<
      'title' | 'venue' | 'summary' | 'startDate' | 'endDate' | 'coverUrl' | 'extraUrls' | 'displayOrder'
    >
  >({});

  const resetEventForm = () => {
    setEditingEventId(null);
    initialEventRef.current = null;
    setEventTitle('');
    setEventTitleEn('');
    setEventCategory('शिक्षण');
    setEventStartDate(new Date().toISOString().split('T')[0]);
    setEventEndDate('');
    setEventDateTextMr('');
    setEventDateTextEn('');
    setEventTime('');
    setEventVenue('नादरपूर, ता. कन्नड');
    setEventVenueEn('Nadarpur, Tahsil Kannad');
    setEventStatus('upcoming');
    setEventSummary('');
    setEventSummaryEn('');
    setEventDescription('');
    setEventDescriptionEn('');
    setEventCoverUrl('');
    setEventCoverUploadProgress(0);
    setEventCoverUploadError(null);
    setEventExtraImages([]);
    setEventExtraUrlInput('');
    setEventPhotoUploadProgress(0);
    setEventPhotoUploadError(null);
    setEventFieldErrors({});
    setEventIsFeatured(false);
    setEventPublished(true);
    setEventDisplayOrder(0);
  };

  const isEventDirty = (): boolean => {
    if (!editingEventId || !initialEventRef.current) return false;
    const b = initialEventRef.current;
    return (
      eventTitle !== b.eventTitle ||
      eventTitleEn !== b.eventTitleEn ||
      eventCategory !== b.eventCategory ||
      eventStartDate !== b.eventStartDate ||
      eventEndDate !== b.eventEndDate ||
      eventDateTextMr !== b.eventDateTextMr ||
      eventDateTextEn !== b.eventDateTextEn ||
      eventTime !== b.eventTime ||
      eventVenue !== b.eventVenue ||
      eventVenueEn !== b.eventVenueEn ||
      eventStatus !== b.eventStatus ||
      eventSummary !== b.eventSummary ||
      eventSummaryEn !== b.eventSummaryEn ||
      eventDescription !== b.eventDescription ||
      eventDescriptionEn !== b.eventDescriptionEn ||
      eventCoverUrl !== b.eventCoverUrl ||
      eventIsFeatured !== b.eventIsFeatured ||
      eventPublished !== b.eventPublished ||
      eventDisplayOrder !== b.eventDisplayOrder
    );
  };

  const startEditEvent = async (item: EventItem) => {
    if (editingEventId && editingEventId !== item.id && isEventDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    initialEventRef.current = {
      eventTitle: item.title,
      eventTitleEn: item.titleEn || '',
      eventCategory: item.category,
      eventStartDate: item.startDate || new Date().toISOString().split('T')[0],
      eventEndDate: item.endDate || '',
      eventDateTextMr: item.eventDateTextMr || '',
      eventDateTextEn: item.eventDateTextEn || '',
      eventTime: item.eventTime || '',
      eventVenue: item.venue || 'नादरपूर, ता. कन्नड',
      eventVenueEn: item.venueEn || 'Nadarpur, Tahsil Kannad',
      eventStatus: item.status || 'upcoming',
      eventSummary: item.summary,
      eventSummaryEn: item.summaryEn || '',
      eventDescription: item.description || '',
      eventDescriptionEn: item.descriptionEn || '',
      eventCoverUrl: item.coverImageUrl || '',
      eventIsFeatured: Boolean(item.isFeatured),
      eventPublished: item.published !== false,
      eventDisplayOrder: item.displayOrder || 0,
    };
    setEditingEventId(item.id);
    setEventTitle(item.title);
    setEventTitleEn(item.titleEn || '');
    setEventCategory(item.category);
    setEventStartDate(item.startDate || new Date().toISOString().split('T')[0]);
    setEventEndDate(item.endDate || '');
    setEventDateTextMr(item.eventDateTextMr || '');
    setEventDateTextEn(item.eventDateTextEn || '');
    setEventTime(item.eventTime || '');
    setEventVenue(item.venue || 'नादरपूर, ता. कन्नड');
    setEventVenueEn(item.venueEn || 'Nadarpur, Tahsil Kannad');
    setEventStatus(item.status || 'upcoming');
    setEventSummary(item.summary);
    setEventSummaryEn(item.summaryEn || '');
    setEventDescription(item.description || '');
    setEventDescriptionEn(item.descriptionEn || '');
    setEventCoverUrl(item.coverImageUrl || '');
    setEventCoverUploadError(null);
    setEventCoverUploadProgress(0);
    const photoUrls = (item.photos || [])
      .map((p: any) =>
        typeof p === 'string' ? p : p.imageUrl || p.image_url || p.photo_url || p.url || ''
      )
      .filter(Boolean);
    setEventExtraImages(photoUrls);
    setEventExtraUrlInput('');
    setEventPhotoUploadError(null);
    setEventPhotoUploadProgress(0);
    setEventIsFeatured(Boolean(item.isFeatured));
    setEventPublished(item.published !== false);
    setEventDisplayOrder(item.displayOrder || 0);
    setEventFieldErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditEvent = async () => {
    if (isEventDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    resetEventForm();
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingEvent) return;

    const dateCheck = validateDateRange(eventStartDate, eventEndDate, lang, true);
    const invalidExtra = eventExtraImages.find((u) =>
      Boolean(validateImageSourceUrl(u, lang, { maxLength: 500, labelMr: 'फोटो लिंक', labelEn: 'Photo URL' }))
    );

    const nextErrors: FieldErrorMap<
      'title' | 'venue' | 'summary' | 'startDate' | 'endDate' | 'coverUrl' | 'extraUrls' | 'displayOrder'
    > = {
      title: validateRequiredText(eventTitle, lang, 'कार्यक्रमाचे नाव (मराठी)', 'Event Title (Marathi)', 255) || undefined,
      venue: validateRequiredText(eventVenue, lang, 'स्थळ / ठिकाण (मराठी)', 'Venue (Marathi)', 255) || undefined,
      summary: validateRequiredText(eventSummary, lang, 'संक्षिप्त सारांश (मराठी)', 'Summary (Marathi)') || undefined,
      startDate: dateCheck.startError || undefined,
      endDate: dateCheck.endError || undefined,
      coverUrl:
        validateImageSourceUrl(eventCoverUrl, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'कव्हर फोटो लिंक',
          labelEn: 'Cover Photo URL',
        }) || undefined,
      extraUrls: invalidExtra
        ? validateImageSourceUrl(invalidExtra, lang, { maxLength: 500, labelMr: 'फोटो लिंक', labelEn: 'Photo URL' }) || undefined
        : undefined,
      displayOrder: validateNonNegativeInt(eventDisplayOrder, lang, 'प्रदर्शन क्रम', 'Display Order') || undefined,
    };

    setEventFieldErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr);
      return;
    }

    setIsSavingEvent(true);
    try {
      await executeSaveEvent({
        lang,
        editingEventId,
        existingEvents: state.events,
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
      });
    } finally {
      setIsSavingEvent(false);
    }
  };

  return {
    editingEventId,
    eventTitle,
    setEventTitle,
    eventTitleEn,
    setEventTitleEn,
    eventCategory,
    setEventCategory,
    eventStatus,
    setEventStatus,
    eventStartDate,
    setEventStartDate,
    eventEndDate,
    setEventEndDate,
    eventTime,
    setEventTime,
    eventDateTextMr,
    setEventDateTextMr,
    eventDateTextEn,
    setEventDateTextEn,
    eventVenue,
    setEventVenue,
    eventVenueEn,
    setEventVenueEn,
    eventSummary,
    setEventSummary,
    eventSummaryEn,
    setEventSummaryEn,
    eventDescription,
    setEventDescription,
    eventDescriptionEn,
    setEventDescriptionEn,
    eventCoverUrl,
    setEventCoverUrl,
    isUploadingEventCover,
    setIsUploadingEventCover,
    eventCoverUploadProgress,
    setEventCoverUploadProgress,
    eventCoverUploadError,
    setEventCoverUploadError,
    eventExtraImages,
    setEventExtraImages,
    eventExtraUrlInput,
    setEventExtraUrlInput,
    isUploadingEventPhoto,
    setIsUploadingEventPhoto,
    eventPhotoUploadProgress,
    setEventPhotoUploadProgress,
    eventPhotoUploadError,
    setEventPhotoUploadError,
    eventPublished,
    setEventPublished,
    eventIsFeatured,
    setEventIsFeatured,
    eventDisplayOrder,
    setEventDisplayOrder,
    eventFieldErrors,
    setEventFieldErrors,
    isSavingEvent,
    resetEventForm,
    startEditEvent,
    isEventDirty,
    handleCancelEditEvent,
    handleSaveEvent,
  };
}

export type EventsFormHandle = ReturnType<typeof useEventsForm>;
