import React, { useMemo } from 'react';
import { FileText, Download } from 'lucide-react';
import { ReportItem } from '../../types';
import { ReportsFilters } from './ReportsFilters';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface ReportsListProps {
  lang: 'mr' | 'en';
  reports: ReportItem[];
  reportYearFilter: string;
  setReportYearFilter: (val: string) => void;
  reportCategoryFilter: string;
  setReportCategoryFilter: (val: string) => void;
  isTogglingPublishReportId: string | null;
  isDeletingReportId: string | null;
  onTogglePublish: (report: ReportItem) => void;
  onEdit: (report: ReportItem) => void;
  onDelete: (id: string) => void;
}

export const ReportsList: React.FC<ReportsListProps> = ({
  lang,
  reports,
  reportYearFilter,
  setReportYearFilter,
  reportCategoryFilter,
  setReportCategoryFilter,
  isTogglingPublishReportId,
  isDeletingReportId,
  onTogglePublish,
  onEdit,
  onDelete,
}) => {
  // ADM-10: Extract available years/periods and categories from real report data
  const availableYears = useMemo(() => {
    return Array.from(
      new Set(
        (reports || [])
          .map((r) => r.period?.trim())
          .filter((p): p is string => Boolean(p))
      )
    ).sort();
  }, [reports]);

  const availableCategories = useMemo(() => {
    return Array.from(
      new Set(
        (reports || [])
          .map((r) => r.category?.trim())
          .filter((c): c is string => Boolean(c))
      )
    ).sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    return (reports || []).filter((r) => {
      const matchYear =
        reportYearFilter === 'all' ||
        r.period?.trim() === reportYearFilter ||
        (r.date && r.date.startsWith(reportYearFilter));
      const matchCategory =
        reportCategoryFilter === 'all' ||
        r.category?.trim() === reportCategoryFilter;
      return matchYear && matchCategory;
    });
  }, [reports, reportYearFilter, reportCategoryFilter]);

  const hasActiveFilter = reportYearFilter !== 'all' || reportCategoryFilter !== 'all';

  return (
    <div className="pt-6 border-t border-[#E2DACB] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-sm font-serif font-bold text-[#244A3A]">
          {lang === 'mr'
            ? `उपलब्ध अहवाल (${hasActiveFilter ? `${filteredReports.length} / ` : ''}${reports.length})`
            : `Available Reports (${hasActiveFilter ? `${filteredReports.length} of ` : ''}${reports.length})`}
        </h3>
      </div>

      {/* ADM-10: Reports Filter Toolbar */}
      {reports.length > 0 && (
        <ReportsFilters
          lang={lang}
          availableYears={availableYears}
          availableCategories={availableCategories}
          reportYearFilter={reportYearFilter}
          setReportYearFilter={setReportYearFilter}
          reportCategoryFilter={reportCategoryFilter}
          setReportCategoryFilter={setReportCategoryFilter}
          hasActiveFilter={hasActiveFilter}
          filteredCount={filteredReports.length}
        />
      )}

      {reports.length === 0 ? (
        <p className="text-xs text-[#55635B] py-3 text-center">
          {lang === 'mr' ? 'कोणताही अहवाल उपलब्ध नाही.' : 'No reports available.'}
        </p>
      ) : filteredReports.length === 0 ? (
        <div className="p-8 text-center bg-[#FAF8F3] rounded-xl border border-dashed border-[#D8CEBE] space-y-3">
          <FileText className="w-8 h-8 mx-auto text-[#B58A4A]" />
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#244A3A]">
              {lang === 'mr'
                ? 'निवडलेल्या निकषांनुसार कोणतेही अहवाल आढळले नाहीत.'
                : 'No reports found matching selected filters.'}
            </p>
            <p className="text-[11px] text-[#55635B]">
              {lang === 'mr'
                ? 'कृपया दुसरे वर्ष किंवा वर्गवारी निवडा.'
                : 'Please try selecting a different year or category.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setReportYearFilter('all');
              setReportCategoryFilter('all');
            }}
            className="px-3 py-1.5 bg-[#244A3A] hover:bg-[#1B3A2D] text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
          >
            {lang === 'mr' ? 'सर्व अहवाल दाखवा' : 'Show All Reports'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReports.map((r) => {
            const isPublished = r.published !== false;
            const isToggling = isTogglingPublishReportId === r.id;
            const isDeleting = isDeletingReportId === r.id;

            return (
              <div
                key={r.id}
                className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-[#244A3A]/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {r.coverImageUrl ? (
                    <img
                      src={resolveMediaUrl(r.coverImageUrl)}
                      alt={r.title}
                      className="w-12 h-14 object-cover rounded-lg border border-[#D8CEBE] shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-white rounded-lg border border-[#D8CEBE] flex items-center justify-center shrink-0 text-[#244A3A]">
                      <FileText className="w-5 h-5 text-[#B58A4A]" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-serif font-bold text-sm text-[#244A3A] truncate">
                        {lang === 'mr' ? r.title : (r.titleEn || r.title)}
                      </h4>
                      {r.titleEn && r.titleEn !== r.title && (
                        <span className="text-xs text-[#55635B] truncate">
                          ({r.titleEn})
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#55635B]">
                      <span className="px-2 py-0.5 rounded bg-white border border-[#D8CEBE] font-medium">
                        {r.period}
                      </span>
                      {r.category && (
                        <span className="px-2 py-0.5 rounded bg-[#EAF2EC] text-[#244A3A] font-medium">
                          {r.category}
                        </span>
                      )}
                      <span className="text-[11px] text-[#55635B]">{r.fileSize || 'PDF'}</span>
                      <StatusBadge
                        published={isPublished}
                        lang={lang}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      />
                    </div>

                    {r.summary && (
                      <p className="text-xs text-[#55635B] line-clamp-1 max-w-xl">
                        {r.summary}
                      </p>
                    )}
                  </div>
                </div>

                <AdminRowActions
                  lang={lang}
                  onEdit={() => onEdit(r)}
                  onDelete={() => onDelete(r.id)}
                  isDeleting={isDeleting}
                  onTogglePublish={() => onTogglePublish(r)}
                  isPublished={isPublished}
                  isTogglingPublish={isToggling}
                  className="flex items-center gap-1.5 self-end md:self-auto shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#E2DACB]/60 w-full md:w-auto justify-end"
                  buttonClassName="p-2 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer disabled:opacity-40"
                  deleteButtonClassName="p-2 text-[#8F3426] hover:bg-[#FBECE9] rounded-lg cursor-pointer disabled:opacity-40"
                  extraActions={
                    r.pdfPlaceholderUrl && r.pdfPlaceholderUrl !== '#' ? (
                      <a
                        href={resolveMediaUrl(r.pdfPlaceholderUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer"
                        title={lang === 'mr' ? 'PDF पाहा / डाऊनलोड करा' : 'View / Download PDF'}
                      >
                        <Download className="w-4 h-4 text-[#244A3A]" />
                      </a>
                    ) : undefined
                  }
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
