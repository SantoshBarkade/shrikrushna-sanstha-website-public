import React from 'react';
import { Calendar, Clock, MapPin, Eye, ChevronRight, Share2 } from 'lucide-react';
import { Card3D } from '../../components/Card3D';
import { ImageSlider } from '../../components/ImageSlider';
import { EventItem, EventStatus } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { formatEventDate } from '../../utils/dateFormatter';
import { getEventPhase } from '../../utils/eventPhase';

export interface EventCardProps {
  event: EventItem;
  lang: 'mr' | 'en';
  onViewDetails: (event: EventItem) => void;
  onShare: (title: string) => void;
}

export function getEventStatusBadge(status: EventStatus, lang: 'mr' | 'en') {
  switch (status) {
    case 'upcoming':
      return {
        label: lang === 'mr' ? 'आगामी कार्यक्रम' : 'Upcoming Event',
        cls: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
        dot: 'bg-amber-500',
      };
    case 'ongoing':
      return {
        label: lang === 'mr' ? 'सुरू आहे' : 'Ongoing',
        cls: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-bold',
        dot: 'bg-emerald-500 animate-pulse',
      };
    case 'completed':
      return {
        label: lang === 'mr' ? 'संपन्न' : 'Completed',
        cls: 'bg-slate-100 text-slate-700 border-slate-300 font-medium',
        dot: 'bg-slate-400',
      };
    case 'cancelled':
      return {
        label: lang === 'mr' ? 'रद्द' : 'Cancelled',
        cls: 'bg-rose-100 text-rose-800 border-rose-300 font-medium',
        dot: 'bg-rose-500',
      };
    default:
      return {
        label: lang === 'mr' ? 'कार्यक्रम' : 'Event',
        cls: 'bg-slate-100 text-slate-700 border-slate-300 font-medium',
        dot: 'bg-slate-400',
      };
  }
}

export const EventCard: React.FC<EventCardProps> = ({
  event: evt,
  lang,
  onViewDetails,
  onShare,
}) => {
  const title = lang === 'mr' ? evt.title : evt.titleEn || evt.title;
  const summary = lang === 'mr' ? evt.summary : evt.summaryEn || evt.summary;
  const description = lang === 'mr' ? evt.description : evt.descriptionEn || evt.description;
  const dateText = formatEventDate(
    evt.startDate,
    evt.endDate,
    lang,
    lang === 'mr' ? evt.eventDateTextMr : evt.eventDateTextEn
  );
  const venue = lang === 'mr' ? evt.venue : evt.venueEn || evt.venue;
  const categoryLabel = getCategoryLabel(evt.category, lang);
  const phase = getEventPhase(evt);
  const statusBadge = getEventStatusBadge(phase, lang);

  const allPhotos = [
    ...(evt.coverImageUrl ? [evt.coverImageUrl] : []),
    ...(evt.photos?.map((p: any) =>
      typeof p === 'string' ? p : p.imageUrl || p.image_url || p.photo_url || p.url || ''
    ) || []),
  ].filter(Boolean);

  return (
    <Card3D
      key={`evt-${evt.id}`}
      className="bg-white border border-slate-200 hover:border-amber-400/80 rounded-2xl shadow-sm hover:shadow-xl transition-all"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Photo or Aesthetic Header Column */}
        {allPhotos.length > 0 ? (
          <div className="lg:col-span-5 p-4 sm:p-5 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-center">
            <ImageSlider
              images={allPhotos}
              alt={title}
              heightClass="h-56 sm:h-64 lg:h-72"
              roundedClass="rounded-xl shadow-xs"
              showThumbnails={allPhotos.length > 1}
            />
          </div>
        ) : (
          <div className="lg:col-span-4 p-6 sm:p-8 bg-gradient-to-br from-[#061A3C]/5 via-[#FAF8F3] to-amber-500/10 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col items-center justify-center text-center space-y-3 min-h-[220px]">
            <div className="w-16 h-16 rounded-2xl bg-white border border-amber-200 shadow-sm flex items-center justify-center text-amber-600">
              <Calendar className="w-8 h-8 text-amber-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 block">
                {categoryLabel}
              </span>
              <p className="text-xs font-semibold text-[#061A3C]">
                {lang === 'mr' ? 'श्रीकृष्ण संस्था • कार्यक्रम' : 'Shrikrushna Sanstha • Event'}
              </p>
            </div>
            <span className="inline-block px-3 py-1 bg-white/90 border border-slate-200 rounded-full text-[11px] font-medium text-slate-600">
              {dateText}
            </span>
          </div>
        )}

        {/* Text & Metadata Details Column */}
        <div
          className={`${
            allPhotos.length > 0 ? 'lg:col-span-7' : 'lg:col-span-8'
          } p-6 sm:p-8 space-y-4 flex flex-col justify-between`}
        >
          <div className="space-y-3">
            {/* Top Badges Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-[#061A3C] text-white px-2.5 py-0.5 rounded-md">
                  {lang === 'mr' ? 'कार्यक्रम' : 'Event'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs border ${statusBadge.cls}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                  <span>{statusBadge.label}</span>
                </span>
                <span className="text-xs text-[#061A3C] font-semibold bg-blue-50 border border-blue-100 px-3 py-0.5 rounded-full">
                  {categoryLabel}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  <span className="font-semibold text-slate-700">{dateText}</span>
                </div>
                {evt.eventTime && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>{evt.eventTime}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Heading */}
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 leading-snug">
              {title}
            </h2>

            {/* Venue */}
            {venue && (
              <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-medium">{venue}</span>
              </div>
            )}

            {/* Summary */}
            <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
              {summary}
            </p>

            {/* Description preview */}
            {description && (
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed pt-2 border-t border-slate-100 line-clamp-2">
                {description}
              </p>
            )}
          </div>

          {/* Bottom Actions Row */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onViewDetails(evt)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#061A3C] hover:bg-[#0A2540] text-white rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs hover:shadow-md"
              aria-label={`${lang === 'mr' ? 'सविस्तर माहिती पाहा' : 'View full details'}: ${title}`}
            >
              <Eye className="w-3.5 h-3.5 text-amber-400" />
              <span>{lang === 'mr' ? 'सविस्तर माहिती पाहा' : 'View Full Details'}</span>
              <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
            </button>

            <button
              type="button"
              onClick={() => onShare(title)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg bg-white transition-colors cursor-pointer"
              title={lang === 'mr' ? 'शेअर करा' : 'Share event'}
              aria-label={lang === 'mr' ? 'हा कार्यक्रम शेअर करा' : 'Share this event'}
            >
              <Share2 className="w-3.5 h-3.5 text-slate-500" />
              <span>{lang === 'mr' ? 'शेअर' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>
    </Card3D>
  );
};
