import React from 'react';
import { Calendar, Clock, MapPin, Building2, ShieldCheck, Share2, X } from 'lucide-react';
import { ImageSlider } from '../../components/ImageSlider';
import { CategoryKey } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { formatEventDate, formatSingleDate } from '../../utils/dateFormatter';
import { getEventPhase } from '../../utils/eventPhase';
import { getEventStatusBadge } from './EventCard';
import { ActiveItemType } from './useNewsFilters';

export interface NewsDetailModalProps {
  activeModalItem: ActiveItemType | null;
  onClose: () => void;
  onShare: (itemKind: 'event' | 'announcement', title: string) => void;
  lang: 'mr' | 'en';
}

export const NewsDetailModal: React.FC<NewsDetailModalProps> = ({
  activeModalItem,
  onClose,
  onShare,
  lang,
}) => {
  if (!activeModalItem) return null;

  const itemTitle =
    lang === 'mr'
      ? activeModalItem.data.title
      : activeModalItem.data.titleEn || activeModalItem.data.title;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="news-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm p-2.5 sm:p-6 lg:p-8 flex items-start sm:items-center justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-8 max-h-[calc(100dvh-1rem)] sm:max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#061A3C] text-white p-4 sm:p-6 flex items-start justify-between gap-4 border-b border-amber-500/20 shrink-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider bg-amber-400 text-slate-900 px-2.5 py-0.5 rounded-md">
                {activeModalItem.kind === 'event'
                  ? lang === 'mr'
                    ? 'अधिकृत कार्यक्रम'
                    : 'Official Event'
                  : lang === 'mr'
                  ? 'अधिकृत सूचना व बातमी'
                  : 'Official Notice'}
              </span>
              {activeModalItem.kind === 'event' && (() => {
                const phase = getEventPhase(activeModalItem.data);
                const badge = getEventStatusBadge(phase, lang);
                return (
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs ${badge.cls}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                    <span>{badge.label}</span>
                  </span>
                );
              })()}
              <span className="text-xs text-slate-200 bg-white/10 px-3 py-0.5 rounded-full border border-white/20">
                {getCategoryLabel(activeModalItem.data.category as CategoryKey, lang)}
              </span>
            </div>
            <h2
              id="news-modal-title"
              className="text-lg sm:text-2xl font-serif font-bold text-white leading-snug"
            >
              {itemTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label={lang === 'mr' ? 'खिडकी बंद करा' : 'Close modal'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-6">
          {/* Media Preview (Cover or Slider) */}
          {(() => {
            const photos =
              activeModalItem.kind === 'event'
                ? [
                    ...(activeModalItem.data.coverImageUrl
                      ? [activeModalItem.data.coverImageUrl]
                      : []),
                    ...(activeModalItem.data.photos?.map((p: any) =>
                      typeof p === 'string'
                        ? p
                        : p.imageUrl || p.image_url || p.photo_url || p.url || ''
                    ) || []),
                  ].filter(Boolean)
                : [
                    ...(activeModalItem.data.coverImageUrl
                      ? [activeModalItem.data.coverImageUrl]
                      : []),
                    ...(activeModalItem.data.images || []),
                  ].filter(Boolean);

            if (photos.length > 0) {
              return (
                <div className="rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                  <ImageSlider
                    images={photos}
                    alt={itemTitle}
                    heightClass="h-64 sm:h-80"
                    roundedClass="rounded-xl"
                    showThumbnails={photos.length > 1}
                  />
                </div>
              );
            }
            return null;
          })()}

          {/* Event / Notice Metadata Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <span className="text-slate-500 block text-[11px] font-medium">
                  {lang === 'mr' ? 'तारीख व कालावधी' : 'Date / Schedule'}
                </span>
                <span className="font-semibold text-slate-800">
                  {activeModalItem.kind === 'event'
                    ? formatEventDate(
                        activeModalItem.data.startDate,
                        activeModalItem.data.endDate,
                        lang,
                        lang === 'mr'
                          ? activeModalItem.data.eventDateTextMr
                          : activeModalItem.data.eventDateTextEn
                      )
                    : formatSingleDate(
                        lang === 'mr'
                          ? activeModalItem.data.date
                          : activeModalItem.data.dateEn || activeModalItem.data.date,
                        lang
                      )}
                </span>
              </div>
            </div>

            {activeModalItem.kind === 'event' && activeModalItem.data.venue && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <span className="text-slate-500 block text-[11px] font-medium">
                    {lang === 'mr' ? 'स्थान / पत्ता' : 'Venue / Location'}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {lang === 'mr'
                      ? activeModalItem.data.venue
                      : activeModalItem.data.venueEn || activeModalItem.data.venue}
                  </span>
                </div>
              </div>
            )}

            {activeModalItem.kind === 'event' && activeModalItem.data.eventTime && (
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <span className="text-slate-500 block text-[11px] font-medium">
                    {lang === 'mr' ? 'वेळ' : 'Time'}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {activeModalItem.data.eventTime}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <span className="text-slate-500 block text-[11px] font-medium">
                  {lang === 'mr' ? 'आयोजक संस्था' : 'Organizing Body'}
                </span>
                <span className="font-semibold text-slate-800">
                  {lang === 'mr'
                    ? 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था'
                    : 'Shrikrushna Sanskrutik Va Gramin Vikas Sanstha'}
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Summary */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {lang === 'mr' ? 'थोडक्यात माहिती' : 'Executive Summary'}
            </h4>
            <p className="text-sm sm:text-base text-slate-800 font-medium leading-relaxed bg-amber-50/60 p-4 rounded-xl border border-amber-200/60">
              {lang === 'mr'
                ? activeModalItem.data.summary
                : activeModalItem.data.summaryEn || activeModalItem.data.summary}
            </p>
          </div>

          {/* Full Content / Description */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {lang === 'mr' ? 'सविस्तर तपशील' : 'Full Detailed Notice'}
            </h4>
            <div className="prose prose-slate max-w-none text-xs sm:text-sm text-slate-600 leading-relaxed space-y-3">
              {activeModalItem.kind === 'event' ? (
                <p>
                  {lang === 'mr'
                    ? activeModalItem.data.description
                    : activeModalItem.data.descriptionEn || activeModalItem.data.description}
                </p>
              ) : (
                <p>
                  {lang === 'mr'
                    ? activeModalItem.data.content
                    : activeModalItem.data.contentEn || activeModalItem.data.content}
                </p>
              )}
            </div>
          </div>

          {/* Official Seal / Verification Stamp */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>
                {lang === 'mr'
                  ? 'अधिकृत प्रशासकीय प्रसिद्धी • नादरपूर कार्यालय'
                  : 'Verified Institutional Notice • Nadarpur Office'}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              ID: {activeModalItem.data.id}
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onShare(activeModalItem.kind, itemTitle)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-slate-500" />
            <span>{lang === 'mr' ? 'लिंक शेअर करा' : 'Share Link'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {lang === 'mr' ? 'बंद करा' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
