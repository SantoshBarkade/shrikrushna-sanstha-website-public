import React, { useMemo } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { ChevronUp, ChevronDown, MessageSquare } from 'lucide-react';

export interface HomeNewsSectionProps {
  lang: 'mr' | 'en';
  isOpen: boolean;
  onToggle: () => void;
  setActiveTab: (tab: any) => void;
}

export const HomeNewsSection: React.FC<HomeNewsSectionProps> = ({
  lang,
  isOpen,
  onToggle,
  setActiveTab,
}) => {
  const { state } = useSanstha();

  const topNewsItems = useMemo(
    () => (state.announcements || []).filter((a) => a.published).slice(0, 3),
    [state.announcements]
  );

  return (
    <div
      id="home-section-news"
      className="bg-white rounded-2xl border border-[#E2DACB] shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full text-left p-5 sm:p-6 bg-[#FAF8F3] border-b border-[#E2DACB] flex items-center justify-between cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0868C9]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0868C9] text-white flex items-center justify-center font-bold">
            ६
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-[#071D43]">
              {lang === 'mr' ? 'ताज्या बातम्या व सूचना (News & Announcements)' : 'Recent News & Announcements'}
            </h2>
            <p className="text-xs text-[#55635B] mt-0.5">
              {lang === 'mr'
                ? 'मुख्यपृष्ठावर प्रदर्शित होणाऱ्या ताज्या ३ बातम्यांची स्थिती व व्यवस्थापन दुवा.'
                : 'Displays the 3 latest announcements currently highlighted on the homepage.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#071D43] uppercase tracking-wider">
              {lang === 'mr' ? 'मुख्यपृष्ठावर सक्रिय ३ बातम्या:' : '3 Active Announcements on Home:'}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('news')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0868C9] hover:bg-[#0652A1] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'बातम्या व्यवस्थापन उघडा' : 'Manage Announcements'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topNewsItems.map((news, idx) => (
              <div
                key={news.id}
                className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] space-y-2 relative"
              >
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF3FA] text-[#0868C9]">
                  #{idx + 1}
                </span>
                <div className="text-[11px] font-semibold text-[#0868C9]">{news.category}</div>
                <h4 className="text-xs font-bold text-[#071D43] line-clamp-2">
                  {news.title}
                </h4>
                <p className="text-[11px] text-slate-500 line-clamp-2">
                  {news.summary}
                </p>
                <div className="pt-2 text-[10px] text-slate-400 font-mono">
                  {news.date}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
