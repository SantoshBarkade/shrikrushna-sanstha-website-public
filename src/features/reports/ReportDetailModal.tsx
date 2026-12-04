import React from 'react';
import { X, Calendar, Download, CheckCircle2 } from 'lucide-react';
import { ReportItem } from '../../types';

export interface ReportDetailModalProps {
  report: ReportItem | null;
  onClose: () => void;
  onDownload: (title: string, url?: string) => void;
  downloadLabel: string;
  lang: 'mr' | 'en';
}

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({
  report,
  onClose,
  onDownload,
  downloadLabel,
  lang,
}) => {
  if (!report) return null;

  const title = lang === 'mr' ? report.title : report.titleEn || report.title;
  const period = lang === 'mr' ? report.period : report.periodEn || report.period;
  const summary = lang === 'mr' ? report.summary : report.summaryEn || report.summary;
  const category = lang === 'mr' ? report.category : report.categoryEn || report.category;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'mr' ? 'अहवाल तपशील' : 'Report Details'}
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden max-w-2xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] flex flex-col shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-[#061A3C] text-white flex items-center justify-between border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 truncate pr-3">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
              {category}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-300 truncate">
              {period}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label={lang === 'mr' ? 'बंद करा' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-serif font-bold text-slate-900 leading-snug">
              {title}
            </h2>
            {report.date && (
              <p className="text-xs text-slate-500 font-sans flex items-center gap-1.5 pt-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>{lang === 'mr' ? 'प्रकाशन तारीख:' : 'Publication Date:'} {report.date}</span>
              </p>
            )}
          </div>

          {/* Meta Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans">
            <div>
              <div className="text-slate-400">{lang === 'mr' ? 'कालावधी' : 'Period'}</div>
              <div className="font-bold text-slate-800">
                {period}
              </div>
            </div>
            <div>
              <div className="text-slate-400">{lang === 'mr' ? 'प्रकार' : 'Format'}</div>
              <div className="font-bold text-slate-800 font-mono">
                {report.fileSize || 'PDF'}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-slate-400">{lang === 'mr' ? 'दर्जा' : 'Status'}</div>
              <div className="font-bold text-green-700 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>{lang === 'mr' ? 'प्रमाणित' : 'Verified'}</span>
              </div>
            </div>
          </div>

          {/* Full Summary */}
          <div className="space-y-1.5 pt-1">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-sans">
              {lang === 'mr' ? 'अहवाल सारांश व आढावा' : 'Document Summary & Scope'}
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 font-sans leading-relaxed">
              {summary}
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            {lang === 'mr' ? 'मागे जा' : 'Close'}
          </button>
          <button
            type="button"
            onClick={() => onDownload(title, report.pdfPlaceholderUrl)}
            className="px-5 py-2.5 bg-[#061A3C] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>{downloadLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
