import React from 'react';
import { RefreshCw, Upload, Loader2, CheckSquare, Trash2, X, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AdminSearchBar } from '../shared/AdminSearchBar';
import { BulkDeleteUnusedResult } from '../../api';

export interface MediaHeaderProps {
  lang: 'mr' | 'en';
  mediaFilesCount: number;
  inUseCount: number;
  unreferencedCount: number;
  visibleUnusedCount: number;
  selectedUnusedCount: number;
  isLoading: boolean;
  loadError?: string | null;
  isUploading: boolean;
  isBulkDeleting: boolean;
  uploadProgress?: number;
  loadMedia: () => void;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  typeFilter: 'all' | 'image' | 'video' | 'pdf';
  setTypeFilter: (t: 'all' | 'image' | 'video' | 'pdf') => void;
  usageFilter: 'all' | 'in_use' | 'unreferenced';
  setUsageFilter: (u: 'all' | 'in_use' | 'unreferenced') => void;
  onSelectAllUnused: () => void;
  onClearSelection: () => void;
  onDeleteSelectedUnused: () => void;
  onDeleteAllUnused: () => void;
  bulkDeleteSummary: BulkDeleteUnusedResult | null;
  onDismissSummary: () => void;
}

export const MediaHeader: React.FC<MediaHeaderProps> = ({
  lang,
  mediaFilesCount,
  inUseCount,
  unreferencedCount,
  visibleUnusedCount,
  selectedUnusedCount,
  isLoading,
  loadError = null,
  isUploading,
  isBulkDeleting,
  uploadProgress = 0,
  loadMedia,
  handleFileUpload,
  searchQuery,
  setSearchQuery,
  typeFilter,
  setTypeFilter,
  usageFilter,
  setUsageFilter,
  onSelectAllUnused,
  onClearSelection,
  onDeleteSelectedUnused,
  onDeleteAllUnused,
  bulkDeleteSummary,
  onDismissSummary,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#244A3A]">
            {lang === 'mr' ? 'मीडिया ग्रंथालय (Media Library)' : 'Media Library'}
          </h2>
          <p className="text-xs sm:text-sm text-[#55635B] mt-1">
            {lang === 'mr'
              ? 'वेबसाइटवरील सर्व अपलोड केलेल्या प्रतिमा, दस्तऐवज आणि त्यांचे डेटाबेस संदर्भ सुरक्षितपणे व्यवस्थापित करा.'
              : 'Browse, upload, inspect database references, and safely clean up unreferenced website media assets.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={loadMedia}
            disabled={isLoading}
            className="p-2.5 rounded-xl border border-[#D8CEBE] hover:bg-[#FAF8F3] text-[#55635B] transition-colors cursor-pointer disabled:opacity-50"
            title="रिफ्रेश करा"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#B58A4A]' : ''}`} />
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0">
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
            ) : (
              <Upload className="w-4 h-4 text-[#B58A4A]" />
            )}
            <span>
              {isUploading
                ? lang === 'mr'
                  ? `अपलोड (${uploadProgress}%)`
                  : `Uploading (${uploadProgress}%)`
                : lang === 'mr'
                ? 'नवीन फाइल अपलोड करा'
                : 'Upload New File'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.jfif,.gif,application/pdf,.pdf,video/mp4,.mp4"
              disabled={isUploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#F2ECE1]">
        <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
          <span className="text-xs text-[#55635B] font-semibold block">
            {lang === 'mr' ? 'एकूण नोंदणीकृत फाइल्स' : 'Total Registered Files'}
          </span>
          <span className="text-2xl font-serif font-bold text-[#244A3A] mt-1 block">
            {loadError ? '—' : mediaFilesCount}
          </span>
        </div>

        <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200">
          <span className="text-xs text-emerald-800 font-semibold block">
            {lang === 'mr' ? 'वापरात असलेल्या फाइल्स' : 'In-Use / Referenced Files'}
          </span>
          <span className="text-2xl font-serif font-bold text-emerald-700 mt-1 block">
            {loadError ? '—' : inUseCount}
          </span>
        </div>

        <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200">
          <span className="text-xs text-amber-800 font-semibold block">
            {lang === 'mr' ? 'अप्रयुक्त फाइल्स (असुरक्षित डिलीटपासून संरक्षित)' : 'Unreferenced Files (Safe Cleanup Eligible)'}
          </span>
          <span className="text-2xl font-serif font-bold text-amber-700 mt-1 block">
            {loadError ? '—' : unreferencedCount}
          </span>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
        {/* Search Box */}
        <AdminSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          lang={lang}
          placeholder={lang === 'mr' ? 'फाइल नाव किंवा Alt मजकूराने शोधा...' : 'Search by filename or alt text...'}
          className="sm:col-span-6 relative"
          inputClassName="w-full pl-10 pr-9 py-2.5 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:border-[#244A3A]"
          searchIconClassName="w-4 h-4 text-[#9E9585] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          clearButtonClassName="absolute right-3 top-1/2 -translate-y-1/2 text-[#9E9585] hover:text-[#244A3A] p-0.5 cursor-pointer"
        />

        {/* Type Filter */}
        <div className="sm:col-span-3">
          <select
            aria-label={lang === 'mr' ? 'फाइल प्रकार फिल्टर' : 'Filter by file type'}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="w-full px-3 py-2.5 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:border-[#244A3A]"
          >
            <option value="all">{lang === 'mr' ? 'सर्व प्रकार (All Types)' : 'All File Types'}</option>
            <option value="image">{lang === 'mr' ? 'फक्त प्रतिमा (Images)' : 'Images Only'}</option>
            <option value="video">{lang === 'mr' ? 'फक्त व्हिडिओ (Videos)' : 'Videos Only'}</option>
            <option value="pdf">{lang === 'mr' ? 'दस्तऐवज (PDFs)' : 'PDFs Only'}</option>
          </select>
        </div>

        {/* Usage Filter */}
        <div className="sm:col-span-3">
          <select
            aria-label={lang === 'mr' ? 'वापर स्थिती फिल्टर' : 'Filter by usage status'}
            value={usageFilter}
            onChange={(e) => setUsageFilter(e.target.value as any)}
            className="w-full px-3 py-2.5 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:border-[#244A3A]"
          >
            <option value="all">{lang === 'mr' ? 'सर्व वापर (All Usage)' : 'All Usage Status'}</option>
            <option value="in_use">{lang === 'mr' ? 'वापरात आहे (In Use)' : 'In Use Only'}</option>
            <option value="unreferenced">{lang === 'mr' ? 'वापरात नाही (Unreferenced)' : 'Unreferenced Only'}</option>
          </select>
        </div>
      </div>

      {/* Safe Unused Cleanup Toolbar */}
      <div className="pt-3 border-t border-[#F2ECE1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSelectAllUnused}
            disabled={isLoading || isBulkDeleting || visibleUnusedCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D8CEBE] bg-[#FAF8F3] hover:bg-[#F2ECE1] text-xs font-semibold text-[#244A3A] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckSquare className="w-3.5 h-3.5 text-[#B58A4A]" />
            <span>
              {lang === 'mr'
                ? `सर्व अप्रयुक्त निवडा (${visibleUnusedCount})`
                : `Select All Unused (${visibleUnusedCount})`}
            </span>
          </button>

          {selectedUnusedCount > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              disabled={isBulkDeleting}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#D8CEBE] bg-white hover:bg-[#FAF8F3] text-xs font-semibold text-[#55635B] transition-colors cursor-pointer disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'निवड काढा' : 'Clear Selection'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedUnusedCount > 0 && (
            <button
              type="button"
              onClick={onDeleteSelectedUnused}
              disabled={isLoading || isBulkDeleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {lang === 'mr'
                  ? `निवडलेल्या अप्रयुक्त फाइल्स हटवा (${selectedUnusedCount})`
                  : `Delete Selected Unused (${selectedUnusedCount})`}
              </span>
            </button>
          )}

          {unreferencedCount > 0 && (
            <button
              type="button"
              onClick={onDeleteAllUnused}
              disabled={isLoading || isBulkDeleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {lang === 'mr'
                  ? `सर्व अप्रयुक्त हटवा (${unreferencedCount})`
                  : `Delete All Unused (${unreferencedCount})`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Cleanup Result Summary Banner */}
      {bulkDeleteSummary && (
        <div
          className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
            bulkDeleteSummary.failedCount > 0 || bulkDeleteSummary.skippedInUseCount > 0
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs leading-relaxed">
            {bulkDeleteSummary.failedCount > 0 || bulkDeleteSummary.skippedInUseCount > 0 ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            ) : (
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            )}
            <div className="space-y-1">
              <p className="font-bold">
                {lang === 'mr' ? 'अप्रयुक्त फाइल सफाई अहवाल (Cleanup Summary)' : 'Unused Media Cleanup Summary'}
              </p>
              <p>
                {lang === 'mr'
                  ? `हटवलेल्या फाइल्स: ${bulkDeleteSummary.deletedCount} (सर्व्हर डिस्क: ${bulkDeleteSummary.filesDeletedFromDisk}) • वापरात असल्याने सुरक्षित ठेवलेल्या: ${bulkDeleteSummary.skippedInUseCount} • अयशस्वी: ${bulkDeleteSummary.failedCount}`
                  : `Deleted: ${bulkDeleteSummary.deletedCount} (removed from disk: ${bulkDeleteSummary.filesDeletedFromDisk}) • Skipped (in-use protection): ${bulkDeleteSummary.skippedInUseCount} • Failed: ${bulkDeleteSummary.failedCount}`}
              </p>
              {bulkDeleteSummary.skippedInUseCount > 0 && bulkDeleteSummary.skippedInUse?.length > 0 && (
                <p className="text-[11px] font-mono">
                  {lang === 'mr' ? 'संरक्षित फाइल्स: ' : 'Protected in-use: '}
                  {bulkDeleteSummary.skippedInUse.map((s) => s.file_name).join(', ')}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissSummary}
            aria-label={lang === 'mr' ? 'अहवाल बंद करा' : 'Dismiss summary'}
            className="p-1 rounded-lg hover:bg-black/5 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
