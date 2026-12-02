import React, { useState } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { EventItem } from '../../types';
import { useEventsForm } from './useEventsForm';
import { EventsForm } from './EventsForm';
import { EventsList } from './EventsList';
import { useConfirm } from '../shared/useConfirm';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

interface EventsTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const EventsTab: React.FC<EventsTabProps> = ({ lang, showToast }) => {
  const { confirmDelete } = useConfirm();
  const { state, updateEvent, deleteEvent } = useSanstha();
  const form = useEventsForm({ lang, showToast });

  const [isDeletingEventId, setIsDeletingEventId] = useState<string | null>(null);
  const [isTogglingPublishEventId, setIsTogglingPublishEventId] = useState<string | null>(null);
  const [eventSearchQuery, setEventSearchQuery] = useState('');
  const [eventStatusFilter, setEventStatusFilter] = useState<'all' | EventItem['status']>('all');

  const handleDeleteEvent = async (id: string, title: string) => {
    const ok = await confirmDelete(title, lang);
    if (!ok) return;

    setIsDeletingEventId(id);
    try {
      const res = await deleteEvent(id);
      if (res.success) {
        showToast(
          lang === 'mr' ? 'कार्यक्रम यशस्वीरित्या हटवला.' : 'Event deleted successfully.'
        );
        if (form.editingEventId === id) form.resetEventForm();
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'कार्यक्रम हटवण्यात त्रुटी आली.' : 'Failed to delete event.')
        );
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
    } finally {
      setIsDeletingEventId(null);
    }
  };

  const handleTogglePublishEvent = async (item: EventItem) => {
    setIsTogglingPublishEventId(item.id);
    try {
      const res = await updateEvent(item.id, { published: !item.published });
      if (res.success) {
        showToast(
          !item.published
            ? lang === 'mr'
              ? 'कार्यक्रम प्रकाशित केला गेला.'
              : 'Event published successfully.'
            : lang === 'mr'
            ? 'कार्यक्रम लपवला गेला.'
            : 'Event hidden successfully.'
        );
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'स्थिती बदलण्यात त्रुटी आली.' : 'Failed to update publish state.')
        );
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
    } finally {
      setIsTogglingPublishEventId(null);
    }
  };

  useRegisterWorkspaceDirty('events', 'form', () =>
    form.isEventDirty() ||
    (!form.editingEventId &&
      Boolean(
        form.eventTitle.trim() ||
          form.eventSummary.trim() ||
          form.eventDescription.trim() ||
          form.eventCoverUrl.trim()
      ))
  );

  return (
    <div className="space-y-6">
      {/* Form Card */}
      <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
            {form.editingEventId
              ? lang === 'mr'
                ? 'कार्यक्रम माहिती संपादित करा (Edit Event)'
                : 'Edit Event'
              : lang === 'mr'
              ? 'नवीन कार्यक्रम जोडा (Add Event)'
              : 'Add Event'}
          </h2>
          {form.editingEventId && (
            <button
              type="button"
              onClick={form.handleCancelEditEvent}
              className="text-xs font-semibold text-[#8F3426] underline cursor-pointer"
            >
              {lang === 'mr' ? 'रद्द करा' : 'Cancel Edit'}
            </button>
          )}
        </div>

        <EventsForm form={form} lang={lang} showToast={showToast} />
      </div>

      <EventsList
        lang={lang}
        events={state.events}
        eventSearchQuery={eventSearchQuery}
        setEventSearchQuery={setEventSearchQuery}
        eventStatusFilter={eventStatusFilter}
        setEventStatusFilter={setEventStatusFilter}
        isTogglingPublishEventId={isTogglingPublishEventId}
        isDeletingEventId={isDeletingEventId}
        onTogglePublish={handleTogglePublishEvent}
        onEdit={form.startEditEvent}
        onDelete={handleDeleteEvent}
      />
    </div>
  );
};
