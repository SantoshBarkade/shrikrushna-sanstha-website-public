import React from 'react';
import { FileText, Download, Calendar, ChevronRight, Eye } from 'lucide-react';
import { Card3D } from '../../components/Card3D';
import { ReportItem } from '../../types';
import { isReportPdfAvailable } from '../../utils/validation';

export interface ReportCardProps {
  report: ReportItem;
  lang: 'mr' | 'en';
  downloadLabel: string;
  onViewDetails: (report: ReportItem) => void;
  onDownload: (title: string, url?: string) => void;
}

export const ReportCard: React.FC<ReportCardProps> = ({
  report,
  lang,
  downloadLabel,
  onViewDetails,
  onDownload,
}) => {
  const title = lang === 'mr' ? report.title : report.titleEn || report.title;
  const period = lang === 'mr' ? report.period : report.periodEn || report.period;
  const summary = lang === 'mr' ? report.summary : report.summaryEn || report.summary;
  const category = lang === 'mr' ? report.category : report.categoryEn || report.category;
  const isDownloadable = isReportPdfAvailable(report.pdfPlaceholderUrl);

  return (
    <Card3D
      aria-label={`${title} - ${period}`}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:border-blue-600 hover:shadow-xl transition-all flex flex-col justify-between group"
    >
      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          {/* Top Meta Header: Period and Format Badges */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <Calendar className="w-3 h-3 text-blue-500" />
              <span>{period}</span>
            </span>
            <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-slate-100 text-slate-700 rounded-md border border-slate-200">
              {report.fileSize || 'PDF'}
            </span>
          </div>

          {/* Document Icon & Category */}
          <div className="flex items-center gap-2 pt-1 text-xs text-slate-500 font-sans">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <span className="font-semibold text-amber-700 truncate">{category}</span>
            {report.date && (
              <>
                <span className="text-slate-300">·</span>
                <span className="truncate">{report.date}</span>
              </>
            )}
          </div>

          {/* Document Title */}
          <h3 className="text-base sm:text-lg font-serif font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug line-clamp-2">
            {title}
          </h3>

          {/* Brief Summary */}
          <p className="text-xs sm:text-sm text-slate-500 font-sans leading-relaxed line-clamp-3">
            {summary}
          </p>
        </div>

        {/* Quick Details Trigger Link */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onViewDetails(report)}
            className="inline-flex items-center gap-1.5 py-2 min-h-[36px] text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'तपशील पाहा' : 'View Summary'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Card Bottom Action */}
      <div className="p-5 pt-0 border-t border-slate-100 bg-slate-50/50">
        <button
          type="button"
          onClick={() => onDownload(title, report.pdfPlaceholderUrl)}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs ${
            isDownloadable
              ? 'bg-blue-600 hover:bg-blue-700 text-white border border-blue-600 shadow-sm'
              : 'bg-[#061A3C] hover:bg-blue-700 text-white border border-[#061A3C]'
          }`}
        >
          <Download className="w-4 h-4 text-amber-400" />
          <span>{downloadLabel}</span>
        </button>
      </div>
    </Card3D>
  );
};
