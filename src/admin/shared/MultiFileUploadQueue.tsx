import React from 'react';
import { Loader2, CheckCircle2, AlertCircle, Clock, RotateCw, X } from 'lucide-react';

export interface FileQueueItem {
  id: string;
  file: File;
  name: string;
  size: number;
  status: 'waiting' | 'uploading' | 'done' | 'failed';
  progress: number;
  error?: string;
  url?: string;
}

export interface MultiFileUploadQueueProps {
  lang: 'mr' | 'en';
  items: FileQueueItem[];
  isUploading: boolean;
  onRetryItem: (id: string) => void;
  onRetryAllFailed: () => void;
  onCancel: () => void;
  onClearDone?: () => void;
}

export const MultiFileUploadQueue: React.FC<MultiFileUploadQueueProps> = ({
  lang,
  items,
  isUploading,
  onRetryItem,
  onRetryAllFailed,
  onCancel,
  onClearDone,
}) => {
  if (items.length === 0) return null;

  const totalCount = items.length;
  const doneCount = items.filter((i) => i.status === 'done').length;
  const failedCount = items.filter((i) => i.status === 'failed').length;

  const counterText =
    lang === 'mr'
      ? `${totalCount} पैकी ${doneCount} पूर्ण`
      : `${doneCount} of ${totalCount} done`;

  return (
    <div className="p-4 bg-white border border-[#D8CEBE] rounded-xl space-y-3 shadow-2xs">
      {/* Header bar: Counter + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE9DF] pb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-serif font-bold text-[#244A3A]">
            {lang === 'mr' ? 'अपलोड प्रगती:' : 'Upload Progress:'}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-[#EAF2EC] text-[#244A3A] border border-[#C5DDD0]">
            {counterText}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {failedCount > 0 && (
            <button
              type="button"
              disabled={isUploading}
              onClick={onRetryAllFailed}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-300 rounded-lg transition-colors ${
                isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-amber-100 cursor-pointer'
              }`}
            >
              <RotateCw className="w-3 h-3" />
              <span>{lang === 'mr' ? 'सर्व अयशस्वी पुन्हा करा' : 'Retry all failed'}</span>
            </button>
          )}

          {isUploading && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer transition-colors"
            >
              <X className="w-3 h-3" />
              <span>{lang === 'mr' ? 'रद्द करा' : 'Cancel'}</span>
            </button>
          )}

          {doneCount > 0 && !isUploading && onClearDone && (
            <button
              type="button"
              onClick={onClearDone}
              className="text-xs text-[#55635B] hover:text-[#244A3A] hover:underline cursor-pointer"
            >
              {lang === 'mr' ? 'पूर्ण झालेले हटवा' : 'Clear completed'}
            </button>
          )}
        </div>
      </div>

      {/* Per-file item list */}
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {items.map((item) => (
          <div
            key={item.id}
            className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
              item.status === 'done'
                ? 'bg-[#F4F8F5] border-[#D1E6D8]'
                : item.status === 'failed'
                ? 'bg-[#FFF5F5] border-[#FED7D7]'
                : item.status === 'uploading'
                ? 'bg-[#F0F7FF] border-[#BAE3FF]'
                : 'bg-[#FAF8F3] border-[#E8E1D5]'
            }`}
          >
            {/* Left: filename & status details */}
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-800 truncate" title={item.name}>
                {item.name}
              </p>
              {item.status === 'failed' && (
                <p className="text-[11px] text-red-700 mt-0.5 truncate" title={item.error}>
                  {item.error}
                </p>
              )}
            </div>

            {/* Right: Badge & Individual Retry */}
            <div className="flex items-center gap-2 shrink-0">
              {item.status === 'waiting' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  <Clock className="w-3 h-3" />
                  <span>{lang === 'mr' ? 'प्रतीक्षेत...' : 'Waiting...'}</span>
                </span>
              )}

              {item.status === 'uploading' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0868C9] bg-blue-50 px-2 py-0.5 rounded-full">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>{lang === 'mr' ? `अपलोड ${item.progress}%` : `${item.progress}%`}</span>
                </span>
              )}

              {item.status === 'done' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{lang === 'mr' ? 'पूर्ण' : 'Done'}</span>
                </span>
              )}

              {item.status === 'failed' && (
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                    <AlertCircle className="w-3 h-3" />
                    <span>{lang === 'mr' ? 'अयशस्वी' : 'Failed'}</span>
                  </span>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => onRetryItem(item.id)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-amber-900 bg-amber-100 border border-amber-300 rounded transition-colors ${
                      isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-amber-200 cursor-pointer'
                    }`}
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>{lang === 'mr' ? 'पुन्हा प्रयत्न करा' : 'Retry'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
