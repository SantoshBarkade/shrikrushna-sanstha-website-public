import React from 'react';
import { FileText } from 'lucide-react';
import { ReportItem } from '../../types';
import { ReportCard } from './ReportCard';

export interface ReportsGridProps {
  reports: ReportItem[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onViewDetails: (report: ReportItem) => void;
  onDownload: (title: string, url?: string) => void;
  downloadLabel: string;
  lang: 'mr' | 'en';
}

export const ReportsGrid: React.FC<ReportsGridProps> = ({
  reports,
  hasActiveFilters,
  onResetFilters,
  onViewDetails,
  onDownload,
  downloadLabel,
  lang,
}) => {
  if (reports.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 font-sans space-y-3">
        <FileText className="w-12 h-12 text-slate-300 mx-auto" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-800 font-serif">
            {lang === 'mr' ? 'कोणतेही अहवाल सापडले नाहीत' : 'No Reports Found'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {hasActiveFilters
              ? lang === 'mr'
                ? 'आपण दिलेल्या शोध निकषांनुसार कोणतेही अहवाल उपलब्ध नाहीत. कृपया दुसरे शब्द वापरून पाहा.'
                : 'No documents match your active search terms or filters. Try adjusting your query.'
              : lang === 'mr'
              ? 'संस्थेचे वार्षिक अहवाल लवकरच येथे प्रकाशित केले जातील.'
              : 'Official documents and disclosures will be published here soon.'}
          </p>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#061A3C] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <span>{lang === 'mr' ? 'सर्व अहवाल पाहा' : 'View All Reports'}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
      {reports.map((report) => (
        <ReportCard
          key={report.id}
          report={report}
          lang={lang}
          downloadLabel={downloadLabel}
          onViewDetails={onViewDetails}
          onDownload={onDownload}
        />
      ))}
    </div>
  );
};
