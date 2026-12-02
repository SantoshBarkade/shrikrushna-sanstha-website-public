import { CategoryKey, EventStatus } from '../../types';

export interface EventFormSnapshot {
  eventTitle: string;
  eventTitleEn: string;
  eventCategory: CategoryKey;
  eventStartDate: string;
  eventEndDate: string;
  eventDateTextMr: string;
  eventDateTextEn: string;
  eventTime: string;
  eventVenue: string;
  eventVenueEn: string;
  eventStatus: EventStatus;
  eventSummary: string;
  eventSummaryEn: string;
  eventDescription: string;
  eventDescriptionEn: string;
  eventCoverUrl: string;
  eventIsFeatured: boolean;
  eventPublished: boolean;
  eventDisplayOrder: number;
}
