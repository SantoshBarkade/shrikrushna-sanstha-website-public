import React from 'react';
import {
  Mail,
  Download,
  RefreshCw,
} from 'lucide-react';
import { ContactInquiry, InquiryCounts } from '../../types';
import { exportInquiriesCsv } from '../../utils/csvExport';
import { AdminSearchBar } from '../shared/AdminSearchBar';
import { AdminFilterPills } from '../shared/AdminFilterPills';

interface InboxHeaderProps {
  lang: 'mr' | 'en';
  inquiryCounts: InquiryCounts;
  inquiryFilter: 'all' | 'new' | 'read' | 'replied' | 'archived';
  setInquiryFilter: (f: 'all' | 'new' | 'read' | 'replied' | 'archived') => void;
  inquirySearchQuery: string;
  setInquirySearchQuery: (q: string) => void;
  visibleInquiries: ContactInquiry[];
  isLoadingInquiries: boolean;
  loadInquiries: () => void;
}

export const InboxHeader: React.FC<InboxHeaderProps> = ({
  lang,
  inquiryCounts,
  inquiryFilter,
  setInquiryFilter,
  inquirySearchQuery,
  setInquirySearchQuery,
  visibleInquiries,
  isLoadingInquiries,
  loadInquiries,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DACB] pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#244A3A] text-white flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'संदेश / Messages' : 'Messages'}
            </h2>
            <p className="text-xs text-[#55635B]">
              {lang === 'mr'
                ? 'नागरिक, विद्यार्थी व पालकांकडून प्राप्त झालेले संपर्क संदेश, चौकशी व अभिप्राय.'
                : 'Inquiries, feedback, and messages received from website visitors.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => exportInquiriesCsv(visibleInquiries)}
            disabled={visibleInquiries.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 bg-[#FAF8F3] hover:bg-[#EAE2D2] text-[#244A3A] text-xs font-semibold rounded-xl border border-[#E2DACB] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title={
              lang === 'mr'
                ? `सध्या दिसणारे ${visibleInquiries.length} संदेश एक्सेल/CSV मध्ये डाउनलोड करा`
                : `Export ${visibleInquiries.length} visible inquiries to CSV`
            }
          >
            <Download className="w-3.5 h-3.5 text-[#B58A4A]" />
            <span>{lang === 'mr' ? 'एक्सेल/CSV डाउनलोड' : 'Export CSV'}</span>
          </button>

          <button
            onClick={loadInquiries}
            disabled={isLoadingInquiries}
            className="flex items-center gap-2 px-3.5 py-2 bg-[#FAF8F3] hover:bg-[#EAE2D2] text-[#244A3A] text-xs font-semibold rounded-xl border border-[#E2DACB] transition-colors cursor-pointer disabled:opacity-50"
            title={lang === 'mr' ? 'संदेश रिफ्रेश करा' : 'Refresh inquiries'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingInquiries ? 'animate-spin text-[#B58A4A]' : ''}`} />
            <span>{lang === 'mr' ? 'रिफ्रेश करा' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Stat Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setInquiryFilter('all')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            inquiryFilter === 'all'
              ? 'bg-[#244A3A] text-white border-[#244A3A] shadow-xs'
              : 'bg-[#FAF8F3] text-[#244A3A] border-[#E2DACB] hover:border-[#B58A4A]'
          }`}
        >
          <span className="text-xl font-serif font-bold block">{inquiryCounts.total}</span>
          <span className={`text-[11px] font-semibold ${inquiryFilter === 'all' ? 'text-white/80' : 'text-[#55635B]'}`}>
            {lang === 'mr' ? 'एकूण संदेश (All)' : 'Total Messages'}
          </span>
        </div>

        <div
          onClick={() => setInquiryFilter('new')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            inquiryFilter === 'new'
              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
              : 'bg-amber-50/60 text-amber-900 border-amber-200 hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xl font-serif font-bold block">{inquiryCounts.unread}</span>
            {inquiryCounts.unread > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            )}
          </div>
          <span className={`text-[11px] font-semibold ${inquiryFilter === 'new' ? 'text-white/80' : 'text-amber-800'}`}>
            {lang === 'mr' ? 'न वाचलेले (Unread)' : 'Unread'}
          </span>
        </div>

        <div
          onClick={() => setInquiryFilter('read')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            inquiryFilter === 'read'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
              : 'bg-emerald-50/60 text-emerald-900 border-emerald-200 hover:border-emerald-400'
          }`}
        >
          <span className="text-xl font-serif font-bold block">{inquiryCounts.read}</span>
          <span className={`text-[11px] font-semibold ${inquiryFilter === 'read' ? 'text-white/80' : 'text-emerald-800'}`}>
            {lang === 'mr' ? 'वाचलेले (Read)' : 'Read'}
          </span>
        </div>

        <div
          onClick={() => setInquiryFilter('replied')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            inquiryFilter === 'replied'
              ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
              : 'bg-blue-50/60 text-blue-900 border-blue-200 hover:border-blue-400'
          }`}
        >
          <span className="text-xl font-serif font-bold block">{inquiryCounts.replied}</span>
          <span className={`text-[11px] font-semibold ${inquiryFilter === 'replied' ? 'text-white/80' : 'text-blue-800'}`}>
            {lang === 'mr' ? 'उत्तरे दिलेले (Replied)' : 'Replied'}
          </span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <AdminSearchBar
          value={inquirySearchQuery}
          onChange={setInquirySearchQuery}
          lang={lang}
          placeholder={
            lang === 'mr'
              ? 'नाव, ईमेल, फोन किंवा विषयानुसार शोधा...'
              : 'Search by sender, contact, or subject...'
          }
        />

        {/* Status Pills */}
        <AdminFilterPills
          items={[
            { id: 'all', label: lang === 'mr' ? 'सर्व' : 'All' },
            { id: 'new', label: lang === 'mr' ? 'न वाचलेले' : 'Unread' },
            { id: 'read', label: lang === 'mr' ? 'वाचलेले' : 'Read' },
          ]}
          activeId={inquiryFilter}
          onSelect={setInquiryFilter}
        />
      </div>
    </div>
  );
};
