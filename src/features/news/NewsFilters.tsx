import React from 'react';
import { Search, X, Filter } from 'lucide-react';
import { CategoryKey } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';

export interface NewsFiltersProps {
  filterType: 'all' | 'events' | 'announcements';
  onFilterTypeChange: (type: 'all' | 'events' | 'announcements') => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  availableCategories: string[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalPublishedCount: number;
  eventsCount: number;
  announcementsCount: number;
  lang: 'mr' | 'en';
}

export const NewsFilters: React.FC<NewsFiltersProps> = ({
  filterType,
  onFilterTypeChange,
  selectedCategory,
  onCategoryChange,
  availableCategories,
  searchQuery,
  onSearchChange,
  totalPublishedCount,
  eventsCount,
  announcementsCount,
  lang,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-4 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Primary Type Switcher Pills */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Content Type">
          <button
            role="tab"
            aria-selected={filterType === 'all'}
            onClick={() => onFilterTypeChange('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
              filterType === 'all'
                ? 'bg-[#061A3C] text-white shadow-sm ring-2 ring-[#061A3C]/20'
                : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span>{lang === 'mr' ? 'सर्व नोंदी' : 'All Updates'}</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                filterType === 'all' ? 'bg-amber-400 text-slate-900 font-bold' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {totalPublishedCount}
            </span>
          </button>

          <button
            role="tab"
            aria-selected={filterType === 'events'}
            onClick={() => onFilterTypeChange('events')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
              filterType === 'events'
                ? 'bg-[#061A3C] text-white shadow-sm ring-2 ring-[#061A3C]/20'
                : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span>{lang === 'mr' ? 'कार्यक्रम' : 'Events'}</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                filterType === 'events' ? 'bg-amber-400 text-slate-900 font-bold' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {eventsCount}
            </span>
          </button>

          <button
            role="tab"
            aria-selected={filterType === 'announcements'}
            onClick={() => onFilterTypeChange('announcements')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
              filterType === 'announcements'
                ? 'bg-[#061A3C] text-white shadow-sm ring-2 ring-[#061A3C]/20'
                : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span>{lang === 'mr' ? 'बातम्या व सूचना' : 'Announcements'}</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                filterType === 'announcements' ? 'bg-amber-400 text-slate-900 font-bold' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {announcementsCount}
            </span>
          </button>
        </div>

        {/* Real-time Search Input */}
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              lang === 'mr'
                ? 'शीर्षक, तारीख किंवा विषय शोधा...'
                : 'Search news, dates or venues...'
            }
            className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#061A3C] focus:bg-white transition-all"
            aria-label={lang === 'mr' ? 'बातम्या व कार्यक्रम शोधा' : 'Search news and events'}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      {availableCategories.length > 1 && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'विभाग:' : 'Category:'}</span>
          </span>
          {availableCategories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const label = cat === 'सर्व' ? (lang === 'mr' ? 'सर्व विभाग' : 'All Categories') : getCategoryLabel(cat as CategoryKey, lang);
            return (
              <button
                key={`cat-${cat}`}
                onClick={() => onCategoryChange(cat)}
                className={`px-3.5 py-2 min-h-[38px] rounded-full text-xs font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-100 text-amber-900 border border-amber-300 font-bold shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
