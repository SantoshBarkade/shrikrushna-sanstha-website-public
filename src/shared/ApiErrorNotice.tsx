import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useSanstha } from '../context/SansthaContext';

interface ApiErrorNoticeProps {
  onRetry?: () => void;
  message?: string;
}

export const ApiErrorNotice: React.FC<ApiErrorNoticeProps> = ({ onRetry, message }) => {
  const { refreshContent, isLoading, lang } = useSanstha();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      void refreshContent();
    }
  };

  return (
    <div
      role="alert"
      className="bg-red-50 border-b border-red-200 text-red-900 px-4 py-3 text-xs sm:text-sm font-sans"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <span className="font-medium">
              माहिती लोड करता आली नाही. कृपया पुन्हा प्रयत्न करा. / Could not load content. Please try again.
            </span>
            {message && <p className="text-xs text-red-700 mt-0.5">{message}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={handleRetry}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-900 border border-red-300 rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{lang === 'mr' ? 'पुन्हा प्रयत्न करा / Retry' : 'Retry'}</span>
        </button>
      </div>
    </div>
  );
};
