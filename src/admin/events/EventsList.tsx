import React from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { EventItem, EventStatus } from '../../types';
import { formatEventDate } from '../../utils/dateFormatter';
import { getEventPhase } from '../../utils/eventPhase';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';
import { AdminSearchBar } from '../shared/AdminSearchBar';
import { AdminFilterPills } from '../shared/AdminFilterPills';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface EventsListProps {
  lang: 'mr' | 'en';
  events: EventItem[];
  eventSearchQuery: string;
  setEventSearchQuery: (query: string) => void;
  eventStatusFilter: 'all' | EventStatus;
  setEventStatusFilter: (status: 'all' | EventStatus) => void;
  isTogglingPublishEventId: string | null;
  isDeletingEventId: string | null;
  onTogglePublish: (evt: EventItem) => void;
  onEdit: (evt: EventItem) => void;
  onDelete: (id: string, title: string) => void;
}

export const EventsList: React.FC<EventsListProps> = ({
  lang,
  events,
  eventSearchQuery,
  setEventSearchQuery,
  eventStatusFilter,
  setEventStatusFilter,
  isTogglingPublishEventId,
  isDeletingEventId,
  onTogglePublish,
  onEdit,
  onDelete,
}) => {
  const filtered = events.filter((evt) => {
    const phase = getEventPhase(evt);
    if (eventStatusFilter !== 'all' && phase !== eventStatusFilter) return false;
    if (eventSearchQuery.trim()) {
      const q = eventSearchQuery.trim().toLowerCase();
      const matchTitleMr = evt.title.toLowerCase().includes(q);
      const matchTitleEn = (evt.titleEn || '').toLowerCase().includes(q);
      const matchVenue =
        (evt.venue || '').toLowerCase().includes(q) ||
        (evt.venueEn || '').toLowerCase().includes(q);
      const matchDate =
        (evt.startDate || '').includes(q) || (evt.eventDateTextMr || '').includes(q);
      if (!matchTitleMr && !matchTitleEn && !matchVenue && !matchDate) return false;
    }
    return true;
  });

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-serif font-bold text-[#244A3A]">
            {lang === 'mr'
              ? `कार्यक्रमांची यादी (${events.length})`
              : `Events List (${events.length})`}
          </h3>
          <p className="text-xs text-[#55635B]">
            {lang === 'mr'
              ? 'स्थानिक डेटाबेस (events) मध्ये जतन केलेले सर्व कार्यक्रम'
              : 'All events stored directly in database events table'}
          </p>
        </div>

        {/* Search Bar */}
        <AdminSearchBar
          value={eventSearchQuery}
          onChange={setEventSearchQuery}
          lang={lang}
          placeholder={lang === 'mr' ? 'कार्यक्रम / ठिकाण शोधा...' : 'Search events...'}
          className="relative w-full sm:w-64"
          inputClassName="w-full pl-9 pr-8 py-1.5 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
          searchIconClassName="w-4 h-4 text-[#55635B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
      </div>

      {/* Status Filter Tabs */}
      <AdminFilterPills
        items={(['all', 'upcoming', 'ongoing', 'completed', 'cancelled'] as const).map((st) => {
          const count =
            st === 'all'
              ? events.length
              : events.filter((e) => getEventPhase(e) === st).length;
          const labelMap: Record<string, { mr: string; en: string }> = {
            all: { mr: 'सर्व', en: 'All' },
            upcoming: { mr: 'आगामी', en: 'Upcoming' },
            ongoing: { mr: 'सुरू असलेले', en: 'Ongoing' },
            completed: { mr: 'संपन्न', en: 'Completed' },
            cancelled: { mr: 'रद्द', en: 'Cancelled' },
          };
          return {
            id: st,
            label: `${lang === 'mr' ? labelMap[st].mr : labelMap[st].en} (${count})`,
          };
        })}
        activeId={eventStatusFilter}
        onSelect={setEventStatusFilter}
        className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F0ECE2]"
        pillClassName="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
        activeClassName="bg-[#244A3A] text-white shadow-xs"
        inactiveClassName="bg-[#FAF8F3] text-[#55635B] hover:bg-[#EAE4D7] border border-[#E2DACB]"
      />

      {/* List Items */}
      {filtered.length === 0 ? (
        <div className="text-center py-8 bg-[#FAF8F3] rounded-xl border border-dashed border-[#D8CEBE]">
          <Calendar className="w-8 h-8 text-[#B58A4A] mx-auto mb-2 opacity-60" />
          <p className="text-xs font-semibold text-[#55635B]">
            {lang === 'mr'
              ? 'कोणताही कार्यक्रम आढळला नाही.'
              : 'No events found matching your criteria.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((evt) => {
            const isPublished = evt.published !== false;
            const isToggling = isTogglingPublishEventId === evt.id;
            const isDeleting = isDeletingEventId === evt.id;
            const photoCount =
              (evt.coverImageUrl ? 1 : 0) + (evt.photos ? evt.photos.length : 0);

            const statusBadgeStyles: Record<EventStatus, string> = {
              upcoming: 'bg-amber-100 text-amber-800 border-amber-300',
              ongoing: 'bg-emerald-100 text-emerald-800 border-emerald-300',
              completed: 'bg-blue-100 text-blue-800 border-blue-300',
              cancelled: 'bg-red-100 text-red-800 border-red-300',
            };

            const statusLabels: Record<EventStatus, { mr: string; en: string }> = {
              upcoming: { mr: 'आगामी', en: 'Upcoming' },
              ongoing: { mr: 'सुरू असलेले', en: 'Ongoing' },
              completed: { mr: 'संपन्न', en: 'Completed' },
              cancelled: { mr: 'रद्द', en: 'Cancelled' },
            };

            return (
              <div
                key={evt.id}
                className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] hover:border-[#244A3A] transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {evt.coverImageUrl ? (
                    <img
                      src={resolveMediaUrl(evt.coverImageUrl)}
                      alt={evt.title}
                      className="w-20 h-16 object-cover rounded-lg border border-[#D8CEBE] shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-16 bg-[#EAE4D7] rounded-lg border border-[#D8CEBE] flex items-center justify-center shrink-0">
                      <Calendar className="w-6 h-6 text-[#8C7A6B]" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-serif font-bold text-sm sm:text-base text-[#244A3A] truncate">
                        {lang === 'mr' ? evt.title : evt.titleEn || evt.title}
                      </h4>
                      {(() => {
                        const phase = getEventPhase(evt);
                        return (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              statusBadgeStyles[phase] || statusBadgeStyles.upcoming
                            }`}
                          >
                            {lang === 'mr'
                              ? statusLabels[phase]?.mr
                              : statusLabels[phase]?.en}
                          </span>
                        );
                      })()}
                      <StatusBadge published={isPublished} lang={lang} />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#55635B]">
                      <span className="flex items-center gap-1 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-[#B58A4A]" />
                        <span>
                          {formatEventDate(
                            evt.startDate,
                            evt.endDate,
                            lang,
                            lang === 'mr' ? evt.eventDateTextMr : evt.eventDateTextEn
                          )}
                        </span>
                      </span>

                      {evt.eventTime && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#55635B]" />
                          <span>{evt.eventTime}</span>
                        </span>
                      )}

                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#55635B]" />
                        <span className="truncate max-w-[200px]">
                          {lang === 'mr' ? evt.venue : evt.venueEn || evt.venue}
                        </span>
                      </span>

                      {photoCount > 0 && (
                        <span className="text-[11px] bg-white px-2 py-0.5 rounded-md border border-[#D8CEBE]">
                          📷 {photoCount} {lang === 'mr' ? 'छायाचित्रे' : 'Photos'}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#55635B] line-clamp-2 pt-0.5">
                      {lang === 'mr' ? evt.summary : evt.summaryEn || evt.summary}
                    </p>
                  </div>
                </div>

                <AdminRowActions
                  lang={lang}
                  onEdit={() => onEdit(evt)}
                  onDelete={() => onDelete(evt.id, evt.title)}
                  isDeleting={isDeleting}
                  onTogglePublish={() => onTogglePublish(evt)}
                  isPublished={isPublished}
                  isTogglingPublish={isToggling}
                  className="flex items-center gap-1.5 self-end md:self-center shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-[#EAE4D7]"
                  publishButtonClassName={`p-2 rounded-lg cursor-pointer transition-colors ${
                    isPublished
                      ? 'bg-[#EAF2EC] hover:bg-[#D5E7DB]'
                      : 'bg-[#FBECE9] hover:bg-[#F5D8D3]'
                  }`}
                  buttonClassName="p-2 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer border border-transparent hover:border-[#D8CEBE]"
                  deleteButtonClassName="p-2 text-[#8F3426] hover:bg-[#FBECE9] rounded-lg cursor-pointer disabled:opacity-40"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
