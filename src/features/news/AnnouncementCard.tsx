import React from 'react';
import { Calendar, Radio, FileText, ChevronRight, Share2 } from 'lucide-react';
import { Card3D } from '../../components/Card3D';
import { ImageSlider } from '../../components/ImageSlider';
import { AnnouncementItem } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { formatSingleDate } from '../../utils/dateFormatter';

export interface AnnouncementCardProps {
  announcement: AnnouncementItem;
  lang: 'mr' | 'en';
  upcomingBadgeLabel: string;
  completedBadgeLabel: string;
  onViewDetails: (announcement: AnnouncementItem) => void;
  onShare: (title: string) => void;
}

export const AnnouncementCard: React.FC<AnnouncementCardProps> = ({
  announcement: item,
  lang,
  upcomingBadgeLabel,
  completedBadgeLabel,
  onViewDetails,
  onShare,
}) => {
  const title = lang === 'mr' ? item.title : item.titleEn || item.title;
  const summary = lang === 'mr' ? item.summary : item.summaryEn || item.summary;
  const content = lang === 'mr' ? item.content : item.contentEn || item.content;
  const dateText = formatSingleDate(
    lang === 'mr' ? item.date : item.dateEn || item.date,
    lang
  );
  const categoryLabel = getCategoryLabel(item.category, lang);

  const allPhotos = [
    ...(item.coverImageUrl ? [item.coverImageUrl] : []),
    ...(item.images || []),
  ].filter(Boolean);

  return (
    <Card3D
      key={`ann-${item.id}`}
      className="bg-white border border-slate-200 hover:border-amber-400/80 rounded-2xl shadow-sm hover:shadow-xl transition-all"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Photo Column (if available) */}
        {allPhotos.length > 0 && (
          <div className="lg:col-span-5 p-4 sm:p-5 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-center">
            <ImageSlider
              images={allPhotos}
              alt={title}
              heightClass="h-56 sm:h-64 lg:h-72"
              roundedClass="rounded-xl shadow-xs"
              showThumbnails={allPhotos.length > 1}
            />
          </div>
        )}

        {/* Text & Metadata Details Column */}
        <div
          className={`${
            allPhotos.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
          } p-6 sm:p-8 space-y-4 flex flex-col justify-between`}
        >
          <div className="space-y-3">
            {/* Top Badges Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-slate-700 text-white px-2.5 py-0.5 rounded-md flex items-center gap-1">
                  <Radio className="w-3 h-3 text-amber-400" />
                  <span>{lang === 'mr' ? 'सूचना व बातमी' : 'Notice'}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${
                    item.isUpcoming
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      item.isUpcoming ? 'bg-amber-500 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  <span>
                    {item.isUpcoming
                      ? upcomingBadgeLabel
                      : completedBadgeLabel}
                  </span>
                </span>

                <span className="text-xs text-[#061A3C] font-semibold bg-blue-50 border border-blue-100 px-3 py-0.5 rounded-full">
                  {categoryLabel}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-semibold text-slate-700">{dateText}</span>
              </div>
            </div>

            {/* Heading */}
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 leading-snug">
              {title}
            </h2>

            {/* Summary */}
            <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
              {summary}
            </p>

            {/* Content preview */}
            {content && (
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed pt-2 border-t border-slate-100 line-clamp-2">
                {content}
              </p>
            )}
          </div>

          {/* Bottom Actions Row */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onViewDetails(item)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#061A3C] hover:bg-[#0A2540] text-white rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs hover:shadow-md"
              aria-label={`${lang === 'mr' ? 'सविस्तर सूचना वाचा' : 'Read full notice'}: ${title}`}
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>{lang === 'mr' ? 'सविस्तर सूचना वाचा' : 'Read Full Notice'}</span>
              <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
            </button>

            <button
              type="button"
              onClick={() => onShare(title)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg bg-white transition-colors cursor-pointer"
              title={lang === 'mr' ? 'शेअर करा' : 'Share announcement'}
              aria-label={lang === 'mr' ? 'ही सूचना शेअर करा' : 'Share this announcement'}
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
