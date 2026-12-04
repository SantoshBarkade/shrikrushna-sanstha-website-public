import React from 'react';
import { Search, X } from 'lucide-react';
import { ReportItem } from '../../types';

export interface ReportsFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  availableCategories: string[];
  publishedReports: ReportItem[];
  onResetFilters: () => void;
  lang: 'mr' | 'en';
}

export const ReportsFilters: React.FC<ReportsFiltersProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  availableCategories,
  publishedReports,
  onResetFilters,
  lang,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-lg">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={
              lang === 'mr'
                ? 'अहवालाचे नाव किंवा वर्ष शोधा'
                : 'Search reports by title, summary, or period'
            }
            placeholder={
              lang === 'mr'
                ? 'अहवालाचे नाव किंवा वर्ष शोधा...'
                : 'Search reports by title, summary, or period...'
            }
            className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-sans"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Clear Filters Button (Visible when filters are active) */}
        {(searchQuery || selectedCategory !== 'सर्व') && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer self-start md:self-auto shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'फिल्टर्स रीसेट करा' : 'Reset Filters'}</span>
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
        {availableCategories.map((cat) => {
          const count =
            cat === 'सर्व'
              ? publishedReports.length
              : publishedReports.filter((r) => {
                  const c = lang === 'mr' ? r.category : r.categoryEn || r.category;
                  return c.toLowerCase() === cat.toLowerCase();
                }).length;

          return (
            <button
              key={cat}
              onClick={() => onSelectCategory(cat)}
              className={`flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 border ${
                selectedCategory === cat
                  ? 'bg-[#061A3C] text-white border-[#061A3C] shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{cat}</span>
              <span
                className={`text-[11px] font-mono px-1.5 py-0.2 rounded-full ${
                  selectedCategory === cat
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
