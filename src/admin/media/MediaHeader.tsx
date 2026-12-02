import React from 'react';
import { RefreshCw, Upload, Loader2 } from 'lucide-react';
import { AdminSearchBar } from '../shared/AdminSearchBar';

export interface MediaHeaderProps {
  lang: 'mr' | 'en';
  mediaFilesCount: number;
  inUseCount: number;
  unreferencedCount: number;
  isLoading: boolean;
  isUploading: boolean;
  loadMedia: () => void;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  typeFilter: 'all' | 'image' | 'pdf';
  setTypeFilter: (t: 'all' | 'image' | 'pdf') => void;
  usageFilter: 'all' | 'in_use' | 'unreferenced';
  setUsageFilter: (u: 'all' | 'in_use' | 'unreferenced') => void;
}

export const MediaHeader: React.FC<MediaHeaderProps> = ({
  lang,
  mediaFilesCount,
  inUseCount,
  unreferencedCount,
  isLoading,
  isUploading,
  loadMedia,
  handleFileUpload,
  searchQuery,
  setSearchQuery,
  typeFilter,
  setTypeFilter,
  usageFilter,
  setUsageFilter,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#244A3A]">
            {lang === 'mr' ? 'फाइल्स (प्रगत) / Files (advanced)' : 'Files (advanced)'}
          </h2>
          <p className="text-xs sm:text-sm text-[#55635B] mt-1">
            {lang === 'mr'
              ? 'वेबसाइटवरील सर्व अपलोड केलेल्या प्रतिमा, दस्तऐवज आणि त्यांचे डेटाबेस संदर्भ व्यवस्थापित करा.'
              : 'Browse, upload, inspect references, and manage all website media assets safely.'}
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
            <span>{isUploading ? 'अपलोड होत आहे...' : lang === 'mr' ? 'नवीन फाइल अपलोड करा' : 'Upload New File'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif,application/pdf,.pdf"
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
            {mediaFilesCount}
          </span>
        </div>

        <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200">
          <span className="text-xs text-emerald-800 font-semibold block">
            {lang === 'mr' ? 'वापरात असलेल्या फाइल्स' : 'In-Use / Referenced Files'}
          </span>
          <span className="text-2xl font-serif font-bold text-emerald-700 mt-1 block">
            {inUseCount}
          </span>
        </div>

        <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200">
          <span className="text-xs text-amber-800 font-semibold block">
            {lang === 'mr' ? 'अप्रयुक्त फाइल्स (असुरक्षित डिलीटपासून संरक्षित)' : 'Unreferenced Files (Retained)'}
          </span>
          <span className="text-2xl font-serif font-bold text-amber-700 mt-1 block">
            {unreferencedCount}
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
    </div>
  );
};
