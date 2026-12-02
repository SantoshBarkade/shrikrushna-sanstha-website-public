import React from 'react';
import {
  HeartHandshake, CheckCircle2, Eye, Phone, Inbox, User,
  Clock, Mail, MapPin, Tag, Trash2, Loader2,
} from 'lucide-react';
import { VolunteerRegistration, VolunteerStatus } from '../../types';
import {
  VOLUNTEER_SETTABLE_STATUSES,
  getVolunteerStatusLabel,
  normalizeVolunteerStatus,
} from './volunteerStatuses';

const VOLUNTEER_STATUS_STYLES: Record<string, string> = {
  new: 'bg-amber-100 text-amber-900 border-amber-300',
  reviewing: 'bg-purple-100 text-purple-900 border-purple-300',
  approved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  contacted: 'bg-blue-100 text-blue-900 border-blue-300',
  declined: 'bg-rose-100 text-rose-900 border-rose-300',
  archived: 'bg-gray-100 text-gray-700 border-gray-300',
};

interface VolunteerListProps {
  lang: 'mr' | 'en';
  visibleVolunteers: VolunteerRegistration[];
  volunteerSearchQuery: string;
  setVolunteerSearchQuery: (q: string) => void;
  volunteerFilter: 'all' | VolunteerStatus;
  setVolunteerFilter: (f: 'all' | VolunteerStatus) => void;
  selectedVolunteerIds: number[];
  setSelectedVolunteerIds: React.Dispatch<React.SetStateAction<number[]>>;
  isBulkUpdatingVolunteers: boolean;
  isUpdatingVolunteerStatus: number | null;
  onSelectVolunteer: (item: VolunteerRegistration) => void;
  onUpdateVolunteerStatus: (item: VolunteerRegistration, nextStatus: VolunteerStatus) => void;
  onSetVolunteerToDelete: (item: VolunteerRegistration) => void;
  onToggleSelectVolunteer: (id: number) => void;
  onToggleSelectAllVisibleVolunteers: (visibleIds: number[]) => void;
  onBulkUpdateVolunteerStatus: (targetStatus: VolunteerStatus) => void;
}

export const VolunteerList: React.FC<VolunteerListProps> = ({
  lang,
  visibleVolunteers,
  volunteerSearchQuery,
  setVolunteerSearchQuery,
  volunteerFilter,
  setVolunteerFilter,
  selectedVolunteerIds,
  setSelectedVolunteerIds,
  isBulkUpdatingVolunteers,
  isUpdatingVolunteerStatus,
  onSelectVolunteer,
  onUpdateVolunteerStatus,
  onSetVolunteerToDelete,
  onToggleSelectVolunteer,
  onToggleSelectAllVisibleVolunteers,
  onBulkUpdateVolunteerStatus,
}) => {
  if (visibleVolunteers.length === 0) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-[#E2DACB] text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#FAF8F3] border border-[#E2DACB] flex items-center justify-center mx-auto text-[#B58A4A]">
          <HeartHandshake className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto space-y-1">
          <h3 className="font-serif font-bold text-base text-[#244A3A]">
            {volunteerSearchQuery || volunteerFilter !== 'all'
              ? (lang === 'mr' ? 'शोध निकषांशी जुळणारे स्वयंसेवक आढळले नाहीत' : 'No matching volunteer registrations found')
              : (lang === 'mr' ? 'अद्याप कोणतीही स्वयंसेवक नोंदणी प्राप्त झालेली नाही' : 'No volunteer registrations received yet')}
          </h3>
          <p className="text-xs text-[#55635B]">
            {volunteerSearchQuery || volunteerFilter !== 'all'
              ? (lang === 'mr' ? 'कृपया वेगळा शोध शब्द वापरा किंवा स्थिती फिल्टर बदला.' : 'Try adjusting your search query or status filter.')
              : (lang === 'mr' ? 'वेबसाइटवरील स्वयंसेवक फॉर्मद्वारे येणारी नोंदणी येथे दिसेल.' : 'Applications submitted via the volunteer registration form will appear here.')}
          </p>
        </div>
        {(volunteerSearchQuery || volunteerFilter !== 'all') && (
          <button
            onClick={() => {
              setVolunteerSearchQuery('');
              setVolunteerFilter('all');
            }}
            className="px-4 py-2 bg-[#244A3A] hover:bg-[#1B3A2D] text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
          >
            {lang === 'mr' ? 'निकष साफ करा' : 'Clear Filters'}
          </button>
        )}
      </div>
    );
  }

  const allVisibleVolunteersSelected =
    visibleVolunteers.length > 0 &&
    visibleVolunteers.every((v) => selectedVolunteerIds.includes(v.id));

  return (
    <div className="space-y-3">
      {/* ADM-08: Volunteer Bulk Selection & Actions Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
        <div className="flex items-center gap-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#244A3A] cursor-pointer">
            <input
              type="checkbox"
              checked={allVisibleVolunteersSelected}
              onChange={() => onToggleSelectAllVisibleVolunteers(visibleVolunteers.map((v) => v.id))}
              className="w-4 h-4 rounded text-[#244A3A] border-[#D8CEBE] focus:ring-[#244A3A] cursor-pointer"
              aria-label={lang === 'mr' ? 'सर्व दिसणारे स्वयंसेवक निवडा' : 'Select all visible volunteers'}
            />
            <span>
              {allVisibleVolunteersSelected
                ? (lang === 'mr' ? 'सर्व निवड रद्द करा' : 'Deselect All')
                : (lang === 'mr' ? 'सर्व निवडा (Select All Visible)' : 'Select All Visible')}
            </span>
          </label>
          {selectedVolunteerIds.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#244A3A] text-white">
              {selectedVolunteerIds.length} {lang === 'mr' ? 'स्वयंसेवक निवडले' : 'selected'}
            </span>
          )}
        </div>

        {selectedVolunteerIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { st: 'approved', cls: 'bg-emerald-700 hover:bg-emerald-800', label: lang === 'mr' ? 'मंजूर करा' : 'Approve', icon: <CheckCircle2 className="w-3 h-3" /> },
                { st: 'contacted', cls: 'bg-blue-700 hover:bg-blue-800', label: getVolunteerStatusLabel('contacted', lang), icon: <Phone className="w-3 h-3" /> },
                { st: 'declined', cls: 'bg-rose-700 hover:bg-rose-800', label: getVolunteerStatusLabel('declined', lang), icon: <Inbox className="w-3 h-3" /> },
                { st: 'archived', cls: 'bg-[#55635B] hover:bg-[#3E4A43]', label: getVolunteerStatusLabel('archived', lang), icon: <Inbox className="w-3 h-3" /> },
              ] as const
            ).map((btn) => (
              <button
                key={btn.st}
                type="button"
                disabled={isBulkUpdatingVolunteers}
                onClick={() => onBulkUpdateVolunteerStatus(btn.st)}
                className={`px-2.5 py-1 text-xs font-semibold ${btn.cls} text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1`}
              >
                {isBulkUpdatingVolunteers ? <Loader2 className="w-3 h-3 animate-spin" /> : btn.icon}
                <span>{btn.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSelectedVolunteerIds([])}
              className="px-2.5 py-1 text-xs font-semibold bg-white hover:bg-stone-100 border border-[#D8CEBE] text-[#8F3426] rounded-lg transition-colors cursor-pointer"
            >
              {lang === 'mr' ? 'निवड रद्द' : 'Clear'}
            </button>
          </div>
        )}
      </div>

      {visibleVolunteers.map((item) => {
        const isNew = item.status === 'new';
        const isSelected = selectedVolunteerIds.includes(item.id);

        return (
          <div
            key={item.id}
            className={`p-4 sm:p-5 rounded-2xl border transition-all ${
              isSelected
                ? 'bg-[#F2F7F4] border-[#244A3A] ring-1 ring-[#244A3A]'
                : isNew
                ? 'bg-[#FFFDF7] border-amber-300 shadow-xs'
                : 'bg-white border-[#E2DACB] hover:border-[#244A3A]/40'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              {/* Selection Checkbox & Volunteer Info */}
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelectVolunteer(item.id)}
                  className="w-4 h-4 rounded text-[#244A3A] border-[#D8CEBE] focus:ring-[#244A3A] cursor-pointer shrink-0 mt-1"
                  aria-label={lang === 'mr' ? `${item.fullName} यांची नोंदणी निवडा` : `Select volunteer ${item.fullName}`}
                />
                <div className="space-y-2.5 min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="font-serif font-bold text-sm sm:text-base text-[#244A3A] flex items-center gap-1.5">
                      <User className="w-4 h-4 text-[#B58A4A] shrink-0" />
                      <span>{item.fullName}</span>
                    </span>

                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#FAF8F3] border border-[#E2DACB] text-[#55635B]">
                      #VOL-{item.id}
                    </span>

                    {/* Status badge */}
                    {(() => {
                      const norm = normalizeVolunteerStatus(item.status);
                      const style = VOLUNTEER_STATUS_STYLES[norm] || VOLUNTEER_STATUS_STYLES.new;
                      return (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${style}`}>
                          {norm === 'approved' && <CheckCircle2 className="w-3 h-3 text-emerald-700" />}
                          {norm === 'new' && <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />}
                          {getVolunteerStatusLabel(norm, lang)}
                        </span>
                      );
                    })()}

                    <span className="text-[11px] text-[#55635B] flex items-center gap-1 ml-auto sm:ml-0 font-sans">
                      <Clock className="w-3 h-3 text-[#B58A4A]" />
                      <span>{item.createdAt}</span>
                    </span>
                  </div>

                  {/* Contact & Location Line */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#55635B]">
                    <a
                      href={`tel:${item.phone.replace(/[^\d+]/g, '')}`}
                      className="text-[#244A3A] font-semibold hover:text-[#B58A4A] underline flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0 text-[#B58A4A]" />
                      <span>{item.phone}</span>
                    </a>

                    {item.email && (
                      <a
                        href={`mailto:${item.email}`}
                        className="text-[#244A3A] hover:text-[#B58A4A] underline flex items-center gap-1"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0 text-[#B58A4A]" />
                        <span>{item.email}</span>
                      </a>
                    )}

                    <span className="flex items-center gap-1 text-[#55635B]">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#B58A4A]" />
                      <span>
                        {item.village}, {item.taluka}, {item.district}
                      </span>
                    </span>

                    {item.ageBracket && (
                      <span className="px-2 py-0.5 rounded-md bg-[#FAF8F3] border border-[#E2DACB] text-[11px]">
                        {lang === 'mr' ? 'वयोगट:' : 'Age:'} {item.ageBracket}
                      </span>
                    )}

                    {item.availability && (
                      <span className="px-2 py-0.5 rounded-md bg-[#EBF3EE] text-[#143B2A] border border-[#C5DDCB] text-[11px] font-medium">
                        {lang === 'mr' ? 'वेळ:' : 'Avail:'} {item.availability}
                      </span>
                    )}
                  </div>

                  {/* Areas of Interest Badges */}
                  {item.areasOfInterest.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-semibold text-[#55635B] flex items-center gap-1 mr-1">
                        <Tag className="w-3 h-3 text-[#B58A4A]" />
                        <span>{lang === 'mr' ? 'आवडती कार्यक्षेत्रे:' : 'Interests:'}</span>
                      </span>
                      {item.areasOfInterest.map((area, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-md bg-[#FAF8F3] border border-[#E2DACB] text-[11px] font-medium text-[#244A3A]"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Motivation Message Preview */}
                  {item.message && (
                    <p className="text-xs text-[#55635B] line-clamp-2 leading-relaxed bg-[#FAF8F3]/60 p-2.5 rounded-xl border border-[#E2DACB]/60">
                      <span className="font-semibold text-[#244A3A] mr-1">
                        {lang === 'mr' ? 'संदेश:' : 'Note:'}
                      </span>
                      {item.message}
                    </p>
                  )}

                  {/* Admin Notes Preview (if already written) */}
                  {item.adminNotes && (
                    <div className="text-[11px] text-amber-900 bg-amber-50/70 border border-amber-200/80 px-2.5 py-1 rounded-lg">
                      <span className="font-bold mr-1">
                        {lang === 'mr' ? 'प्रशासकीय नोंद:' : 'Admin Note:'}
                      </span>
                      {item.adminNotes}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions Toolbar */}
              <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2DACB]/60">
                <button
                  onClick={() => onSelectVolunteer(item)}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#244A3A] hover:bg-[#1B3A2D] text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'तपशील' : 'View Details'}</span>
                </button>

                {/* Status Quick Select */}
                <select
                  value={item.status}
                  onChange={(e) => onUpdateVolunteerStatus(item, e.target.value as VolunteerStatus)}
                  disabled={isUpdatingVolunteerStatus === item.id}
                  className="px-2 py-1 text-[11px] font-semibold bg-[#FAF8F3] border border-[#E2DACB] rounded-lg text-[#244A3A] cursor-pointer focus:outline-none"
                >
                  {item.status === 'reviewing' && (
                    <option value="reviewing">{getVolunteerStatusLabel('reviewing', lang)}</option>
                  )}
                  {VOLUNTEER_SETTABLE_STATUSES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {lang === 'mr' ? st.labelMr : st.labelEn}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => onSetVolunteerToDelete(item)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-red-200"
                  title={lang === 'mr' ? 'नोंदणी हटवा' : 'Delete registration'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
