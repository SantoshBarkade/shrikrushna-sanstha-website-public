import React from 'react';
import { AlertCircle } from 'lucide-react';

export interface ReportsNoticeProps {
  notice: string | null;
  onDismiss: () => void;
  lang: 'mr' | 'en';
}

export const ReportsNotice: React.FC<ReportsNoticeProps> = ({ notice, onDismiss, lang }) => {
  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="p-4 sm:p-5 bg-amber-50 border border-amber-200 rounded-2xl text-slate-800 text-xs sm:text-sm font-medium flex items-start sm:items-center justify-between gap-3 shadow-md animate-in fade-in duration-200"
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
          <AlertCircle className="w-5 h-5" />
        </div>
        <span className="font-sans leading-relaxed">{notice}</span>
      </div>
      <button
        onClick={onDismiss}
        aria-label={lang === 'mr' ? 'सूचना बंद करा' : 'Close notification'}
        className="text-xs font-bold text-amber-900 hover:text-amber-700 underline cursor-pointer shrink-0"
      >
        {lang === 'mr' ? 'बंद करा' : 'Dismiss'}
      </button>
    </div>
  );
};
