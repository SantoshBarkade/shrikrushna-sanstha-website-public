import React from 'react';
import { EventsBasicFields } from './EventsBasicFields';
import { EventsCoverField } from './EventsCoverField';
import { EventsPhotosField } from './EventsPhotosField';
import { EventsFormHandle } from './useEventsForm';
import { AdminFormActions } from '../shared/AdminFormActions';

interface EventsFormProps {
  form: EventsFormHandle;
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const EventsForm: React.FC<EventsFormProps> = ({ form, lang, showToast }) => {
  return (
    <form onSubmit={form.handleSaveEvent} className="space-y-4">
      <EventsBasicFields
        lang={lang}
        eventTitle={form.eventTitle}
        setEventTitle={form.setEventTitle}
        eventTitleEn={form.eventTitleEn}
        setEventTitleEn={form.setEventTitleEn}
        eventCategory={form.eventCategory}
        setEventCategory={form.setEventCategory}
        eventStatus={form.eventStatus}
        setEventStatus={form.setEventStatus}
        eventStartDate={form.eventStartDate}
        setEventStartDate={form.setEventStartDate}
        eventEndDate={form.eventEndDate}
        setEventEndDate={form.setEventEndDate}
        eventTime={form.eventTime}
        setEventTime={form.setEventTime}
        eventDateTextMr={form.eventDateTextMr}
        setEventDateTextMr={form.setEventDateTextMr}
        eventDateTextEn={form.eventDateTextEn}
        setEventDateTextEn={form.setEventDateTextEn}
        eventVenue={form.eventVenue}
        setEventVenue={form.setEventVenue}
        eventVenueEn={form.eventVenueEn}
        setEventVenueEn={form.setEventVenueEn}
        eventSummary={form.eventSummary}
        setEventSummary={form.setEventSummary}
        eventSummaryEn={form.eventSummaryEn}
        setEventSummaryEn={form.setEventSummaryEn}
        eventDescription={form.eventDescription}
        setEventDescription={form.setEventDescription}
        eventDescriptionEn={form.eventDescriptionEn}
        setEventDescriptionEn={form.setEventDescriptionEn}
      />

      {/* Cover Image Field */}
      <EventsCoverField
        lang={lang}
        eventCoverUrl={form.eventCoverUrl}
        setEventCoverUrl={form.setEventCoverUrl}
        isUploadingEventCover={form.isUploadingEventCover}
        setIsUploadingEventCover={form.setIsUploadingEventCover}
        eventCoverUploadProgress={form.eventCoverUploadProgress}
        setEventCoverUploadProgress={form.setEventCoverUploadProgress}
        eventCoverUploadError={form.eventCoverUploadError}
        setEventCoverUploadError={form.setEventCoverUploadError}
        showToast={showToast}
      />

      {/* Additional Event Photos Field */}
      <EventsPhotosField
        lang={lang}
        eventExtraImages={form.eventExtraImages}
        setEventExtraImages={form.setEventExtraImages}
        eventExtraUrlInput={form.eventExtraUrlInput}
        setEventExtraUrlInput={form.setEventExtraUrlInput}
        isUploadingEventPhoto={form.isUploadingEventPhoto}
        setIsUploadingEventPhoto={form.setIsUploadingEventPhoto}
        eventPhotoUploadProgress={form.eventPhotoUploadProgress}
        setEventPhotoUploadProgress={form.setEventPhotoUploadProgress}
        eventPhotoUploadError={form.eventPhotoUploadError}
        setEventPhotoUploadError={form.setEventPhotoUploadError}
        showToast={showToast}
      />

      {/* Options & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EAE4D7]">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="eventPublishedCheck"
              checked={form.eventPublished}
              onChange={(e) => form.setEventPublished(e.target.checked)}
              className="rounded border-[#D8CEBE] text-[#244A3A] focus:ring-[#244A3A] w-4 h-4"
            />
            <label htmlFor="eventPublishedCheck" className="text-xs font-bold text-[#244A3A] cursor-pointer">
              {lang === 'mr' ? 'वेबसाइटवर प्रकाशित करा (Publish immediately)' : 'Publish immediately on website'}
            </label>
          </div>



          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-[#244A3A]">
              {lang === 'mr' ? 'क्रम:' : 'Order:'}
            </label>
            <input
              type="number"
              value={form.eventDisplayOrder}
              onChange={(e) => form.setEventDisplayOrder(Number(e.target.value) || 0)}
              className="w-16 px-2 py-1 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-lg text-center"
            />
          </div>
        </div>

        <AdminFormActions
          isSaving={form.isSavingEvent}
          isEditing={Boolean(form.editingEventId)}
          lang={lang}
          onCancel={form.editingEventId ? form.resetEventForm : undefined}
          className="flex items-center gap-2"
          cancelButtonClassName="px-4 py-2.5 text-xs font-bold text-[#55635B] hover:text-[#244A3A] border border-[#D8CEBE] rounded-xl cursor-pointer"
          submitButtonClassName="px-6 py-2.5 bg-[#244A3A] hover:bg-[#1B3A2D] text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
          icon={null}
        />
      </div>
    </form>
  );
};
