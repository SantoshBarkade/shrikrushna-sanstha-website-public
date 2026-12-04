import React from 'react';
import { PageHero } from '../../shared/PageHero';
import { Bell, Calendar, CheckCircle2 } from 'lucide-react';

export interface NewsHeroProps {
  onHomeClick: () => void;
  homeLabel: string;
  totalPublishedCount: number;
  upcomingCount: number;
  completedCount: number;
  lang: 'mr' | 'en';
}

export const NewsHero: React.FC<NewsHeroProps> = ({
  onHomeClick,
  homeLabel,
  totalPublishedCount,
  upcomingCount,
  completedCount,
  lang,
}) => {
  return (
    <PageHero
      breadcrumb={{
        homeLabel,
        onHomeClick,
        currentLabel: lang === 'mr' ? 'बातम्या व कार्यक्रम' : 'News & Events',
      }}
      badge={
        <div className="inline-flex items-center gap-2 max-w-full px-3.5 py-1.5 rounded-xl sm:rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold backdrop-blur-xs">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
          <span className="min-w-0 break-words leading-snug">
            {lang === 'mr'
              ? 'अधिकृत प्रसिद्धी दालन • नोंदणी क्र. एक १४६६८ (औ)'
              : 'Official Communications • Reg. No. Ek 14668 (A)'}
          </span>
        </div>
      }
      title={
        lang === 'mr'
          ? 'बातम्या व कार्यक्रम'
          : 'News & Events'
      }
      subtitle={
        lang === 'mr'
          ? 'संस्थेचे आगामी समाजकल्याण उपक्रम, आरोग्य शिबिरे, बाल विद्यालय प्रवेश मार्गदर्शन व अधिकृत प्रसिद्धी पत्रकांची सत्यप्रत माहिती.'
          : 'Official community initiatives, health camps, education workshops, and verified public announcements by Shrikrushna Sanstha.'
      }
    >
      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3.5 pt-2 max-w-3xl">
        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-2.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3.5 min-w-0">
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-300 leading-tight break-words">
              {lang === 'mr' ? 'एकूण प्रसिद्धी' : 'Total Publications'}
            </p>
            <p className="text-lg sm:text-2xl font-bold font-serif text-white">
              {totalPublishedCount}
            </p>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-2.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3.5 min-w-0">
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg bg-emerald-400/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-300 leading-tight break-words">
              {lang === 'mr' ? 'आगामी कार्यक्रम' : 'Upcoming Programs'}
            </p>
            <p className="text-lg sm:text-2xl font-bold font-serif text-white">
              {upcomingCount}
            </p>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-2.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3.5 min-w-0">
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg bg-blue-400/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-300 leading-tight break-words">
              {lang === 'mr' ? 'संपन्न समाजकार्य' : 'Completed Initiatives'}
            </p>
            <p className="text-lg sm:text-2xl font-bold font-serif text-white">
              {completedCount}
            </p>
          </div>
        </div>
      </div>
    </PageHero>
  );
};
