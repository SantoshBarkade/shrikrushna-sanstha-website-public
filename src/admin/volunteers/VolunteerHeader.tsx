import React from 'react';
import {
  HeartHandshake,
  Download,
  RefreshCw,
} from 'lucide-react';
import { VolunteerRegistration, VolunteerCounts, VolunteerStatus } from '../../types';
import { exportVolunteersCsv } from '../../utils/csvExport';
import { AdminSearchBar } from '../shared/AdminSearchBar';
import { AdminFilterPills } from '../shared/AdminFilterPills';
import {
  VOLUNTEER_SETTABLE_STATUSES,
  getVolunteerStatusLabel,
} from './volunteerStatuses';

interface VolunteerHeaderProps {
  lang: 'mr' | 'en';
  volunteerCounts: VolunteerCounts;
  volunteerFilter: 'all' | VolunteerStatus;
  setVolunteerFilter: (f: 'all' | VolunteerStatus) => void;
  volunteerSearchQuery: string;
  setVolunteerSearchQuery: (q: string) => void;
  visibleVolunteers: VolunteerRegistration[];
  isLoadingVolunteers: boolean;
  loadVolunteers: () => void;
}

export const VolunteerHeader: React.FC<VolunteerHeaderProps> = ({
  lang,
  volunteerCounts,
  volunteerFilter,
  setVolunteerFilter,
  volunteerSearchQuery,
  setVolunteerSearchQuery,
  visibleVolunteers,
  isLoadingVolunteers,
  loadVolunteers,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DACB] pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#244A3A] text-white flex items-center justify-center shrink-0">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'स्वयंसेवक / Volunteers' : 'Volunteers'}
            </h2>
            <p className="text-xs text-[#55635B]">
              {lang === 'mr'
                ? 'नागरिक, युवक व सामाजिक कार्यकर्त्यांकडून प्राप्त झालेली स्वयंसेवक नोंदणी व कार्यक्षेत्रे.'
                : 'Volunteer registrations received from citizens, youth, and community members.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => exportVolunteersCsv(visibleVolunteers)}
            disabled={visibleVolunteers.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 bg-[#FAF8F3] hover:bg-[#EAE2D2] text-[#244A3A] text-xs font-semibold rounded-xl border border-[#E2DACB] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title={
              lang === 'mr'
                ? `सध्या दिसणारे ${visibleVolunteers.length} स्वयंसेवक एक्सेल/CSV मध्ये डाउनलोड करा`
                : `Export ${visibleVolunteers.length} visible volunteers to CSV`
            }
          >
            <Download className="w-3.5 h-3.5 text-[#B58A4A]" />
            <span>{lang === 'mr' ? 'एक्सेल/CSV डाउनलोड' : 'Export CSV'}</span>
          </button>

          <button
            onClick={loadVolunteers}
            disabled={isLoadingVolunteers}
            className="flex items-center gap-2 px-3.5 py-2 bg-[#FAF8F3] hover:bg-[#EAE2D2] text-[#244A3A] text-xs font-semibold rounded-xl border border-[#E2DACB] transition-colors cursor-pointer disabled:opacity-50"
            title={lang === 'mr' ? 'नोंदणी रिफ्रेश करा' : 'Refresh volunteers'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingVolunteers ? 'animate-spin text-[#B58A4A]' : ''}`} />
            <span>{lang === 'mr' ? 'रिफ्रेश करा' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Stat Counters Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => setVolunteerFilter('all')}
          aria-pressed={volunteerFilter === 'all'}
          className={`p-3 rounded-xl border cursor-pointer transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244A3A] ${
            volunteerFilter === 'all'
              ? 'bg-[#244A3A] text-white border-[#244A3A] shadow-xs'
              : 'bg-[#FAF8F3] text-[#244A3A] border-[#E2DACB] hover:border-[#B58A4A]'
          }`}
        >
          <span className="text-lg font-serif font-bold block">{volunteerCounts.total}</span>
          <span className={`text-[10px] font-semibold ${volunteerFilter === 'all' ? 'text-white/80' : 'text-[#55635B]'}`}>
            {lang === 'mr' ? 'एकूण (All)' : 'Total'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setVolunteerFilter('new')}
          aria-pressed={volunteerFilter === 'new'}
          className={`p-3 rounded-xl border cursor-pointer transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244A3A] ${
            volunteerFilter === 'new'
              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
              : 'bg-amber-50/60 text-amber-900 border-amber-200 hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-lg font-serif font-bold block">{volunteerCounts.new}</span>
            {volunteerCounts.new > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            )}
          </div>
          <span className={`text-[10px] font-semibold ${volunteerFilter === 'new' ? 'text-white/80' : 'text-amber-800'}`}>
            {lang === 'mr' ? 'नवीन (New)' : 'New'}
          </span>
        </button>

        {volunteerCounts.reviewing > 0 && (
          <button
            type="button"
            onClick={() => setVolunteerFilter('reviewing')}
            aria-pressed={volunteerFilter === 'reviewing'}
            className={`p-3 rounded-xl border cursor-pointer transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244A3A] ${
              volunteerFilter === 'reviewing'
                ? 'bg-purple-700 text-white border-purple-700 shadow-xs'
                : 'bg-purple-50/60 text-purple-900 border-purple-200 hover:border-purple-400'
            }`}
          >
            <span className="text-lg font-serif font-bold block">{volunteerCounts.reviewing}</span>
            <span className={`text-[10px] font-semibold ${volunteerFilter === 'reviewing' ? 'text-white/80' : 'text-purple-800'}`}>
              {getVolunteerStatusLabel('reviewing', lang)}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setVolunteerFilter('approved')}
          aria-pressed={volunteerFilter === 'approved'}
          className={`p-3 rounded-xl border cursor-pointer transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244A3A] ${
            volunteerFilter === 'approved'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
              : 'bg-emerald-50/60 text-emerald-900 border-emerald-200 hover:border-emerald-400'
          }`}
        >
          <span className="text-lg font-serif font-bold block">{volunteerCounts.approved}</span>
          <span className={`text-[10px] font-semibold ${volunteerFilter === 'approved' ? 'text-white/80' : 'text-emerald-800'}`}>
            {getVolunteerStatusLabel('approved', lang)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setVolunteerFilter('contacted')}
          aria-pressed={volunteerFilter === 'contacted'}
          className={`p-3 rounded-xl border cursor-pointer transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244A3A] ${
            volunteerFilter === 'contacted'
              ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
              : 'bg-blue-50/60 text-blue-900 border-blue-200 hover:border-blue-400'
          }`}
        >
          <span className="text-lg font-serif font-bold block">{volunteerCounts.contacted}</span>
          <span className={`text-[10px] font-semibold ${volunteerFilter === 'contacted' ? 'text-white/80' : 'text-blue-800'}`}>
            {getVolunteerStatusLabel('contacted', lang)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setVolunteerFilter('declined')}
          aria-pressed={volunteerFilter === 'declined'}
          className={`p-3 rounded-xl border cursor-pointer transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244A3A] ${
            volunteerFilter === 'declined'
              ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
              : 'bg-rose-50/60 text-rose-900 border-rose-200 hover:border-rose-400'
          }`}
        >
          <span className="text-lg font-serif font-bold block">{volunteerCounts.declined}</span>
          <span className={`text-[10px] font-semibold ${volunteerFilter === 'declined' ? 'text-white/80' : 'text-rose-800'}`}>
            {getVolunteerStatusLabel('declined', lang)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setVolunteerFilter('archived')}
          aria-pressed={volunteerFilter === 'archived'}
          className={`p-3 rounded-xl border cursor-pointer transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244A3A] ${
            volunteerFilter === 'archived'
              ? 'bg-gray-700 text-white border-gray-700 shadow-xs'
              : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-400'
          }`}
        >
          <span className="text-lg font-serif font-bold block">{volunteerCounts.archived}</span>
          <span className={`text-[10px] font-semibold ${volunteerFilter === 'archived' ? 'text-white/80' : 'text-gray-600'}`}>
            {getVolunteerStatusLabel('archived', lang)}
          </span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <AdminSearchBar
          value={volunteerSearchQuery}
          onChange={setVolunteerSearchQuery}
          lang={lang}
          placeholder={
            lang === 'mr'
              ? 'नाव, फोन, ईमेल, गाव किंवा जिल्ह्यानुसार शोधा...'
              : 'Search by name, phone, email, village, or district...'
          }
        />

        {/* Status Pills */}
        <AdminFilterPills
          items={[
            { id: 'all', label: lang === 'mr' ? 'सर्व' : 'All' },
            { id: 'new', label: getVolunteerStatusLabel('new', lang) },
            ...(volunteerCounts.reviewing > 0 || visibleVolunteers.some((v) => v.status === 'reviewing')
              ? [{ id: 'reviewing' as VolunteerStatus, label: getVolunteerStatusLabel('reviewing', lang) }]
              : []),
            { id: 'approved', label: getVolunteerStatusLabel('approved', lang) },
            { id: 'contacted', label: getVolunteerStatusLabel('contacted', lang) },
            { id: 'declined', label: getVolunteerStatusLabel('declined', lang) },
            { id: 'archived', label: getVolunteerStatusLabel('archived', lang) },
          ]}
          activeId={volunteerFilter}
          onSelect={setVolunteerFilter}
        />
      </div>
    </div>
  );
};
