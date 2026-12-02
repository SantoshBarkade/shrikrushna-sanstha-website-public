import React from 'react';
import { Filter, X } from 'lucide-react';

interface ReportsFiltersProps {
  lang: 'mr' | 'en';
  availableYears: string[];
  availableCategories: string[];
  reportYearFilter: string;
  setReportYearFilter: (val: string) => void;
  reportCategoryFilter: string;
  setReportCategoryFilter: (val: string) => void;
  hasActiveFilter: boolean;
  filteredCount: number;
}

export const ReportsFilters: React.FC<ReportsFiltersProps> = ({
  lang,
  availableYears,
  availableCategories,
  reportYearFilter,
  setReportYearFilter,
  reportCategoryFilter,
  setReportCategoryFilter,
  hasActiveFilter,
  filteredCount,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 text-xs text-[#244A3A] font-semibold">
          <Filter className="w-3.5 h-3.5 text-[#B58A4A]" />
          <span>{lang === 'mr' ? 'अहवाल फिल्टर:' : 'Filter Reports:'}</span>
        </div>

        {/* Year Filter */}
        <select
          value={reportYearFilter}
          onChange={(e) => setReportYearFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs bg-white border border-[#D8CEBE] rounded-lg text-[#244A3A] focus:outline-hidden focus:border-[#244A3A] cursor-pointer"
          aria-label={lang === 'mr' ? 'वर्षानुसार अहवाल फिल्टर करा' : 'Filter reports by year'}
        >
          <option value="all">{lang === 'mr' ? 'सर्व वर्षे (All Years)' : 'All Years'}</option>
          {availableYears.map((yr) => (
            <option key={yr} value={yr}>{yr}</option>
          ))}
        </select>

        {/* Category Filter */}
        <select
          value={reportCategoryFilter}
          onChange={(e) => setReportCategoryFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs bg-white border border-[#D8CEBE] rounded-lg text-[#244A3A] focus:outline-hidden focus:border-[#244A3A] cursor-pointer"
          aria-label={lang === 'mr' ? 'वर्गवारीनुसार अहवाल फिल्टर करा' : 'Filter reports by category'}
        >
          <option value="all">{lang === 'mr' ? 'सर्व वर्गवारी (All Categories)' : 'All Categories'}</option>
          {availableCategories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        {/* Reset Button */}
        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setReportYearFilter('all');
              setReportCategoryFilter('all');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-stone-100 border border-[#D8CEBE] rounded-lg text-xs font-semibold text-[#8F3426] cursor-pointer transition-colors"
            title={lang === 'mr' ? 'फिल्टर साफ करा' : 'Reset filters'}
          >
            <X className="w-3 h-3" />
            <span>{lang === 'mr' ? 'साफ करा' : 'Reset'}</span>
          </button>
        )}
      </div>

      <span className="text-xs text-[#55635B]">
        {lang === 'mr'
          ? `दाखवत आहे: ${filteredCount} अहवाल`
          : `Showing: ${filteredCount} report${filteredCount === 1 ? '' : 's'}`}
      </span>
    </div>
  );
};
