import React from 'react';
import {
  HeartHandshake,
  User,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Trash2,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { VolunteerRegistration, VolunteerStatus } from '../../types';
import { VOLUNTEER_SETTABLE_STATUSES, getVolunteerStatusLabel } from './volunteerStatuses';

interface VolunteerModalsProps {
  lang: 'mr' | 'en';
  selectedVolunteer: VolunteerRegistration | null;
  setSelectedVolunteer: (item: VolunteerRegistration | null) => void;
  volunteerToDelete: VolunteerRegistration | null;
  setVolunteerToDelete: (item: VolunteerRegistration | null) => void;
  isUpdatingVolunteerStatus: number | null;
  isDeletingVolunteer: boolean;
  volunteerAdminNotesInput: string;
  setVolunteerAdminNotesInput: (val: string) => void;
  onUpdateVolunteerStatus: (
    volunteer: VolunteerRegistration,
    nextStatus: VolunteerStatus,
    adminNotes?: string
  ) => void;
  onConfirmDeleteVolunteer: () => void;
}

export const VolunteerModals: React.FC<VolunteerModalsProps> = ({
  lang,
  selectedVolunteer,
  setSelectedVolunteer,
  volunteerToDelete,
  setVolunteerToDelete,
  isUpdatingVolunteerStatus,
  isDeletingVolunteer,
  volunteerAdminNotesInput,
  setVolunteerAdminNotesInput,
  onUpdateVolunteerStatus,
  onConfirmDeleteVolunteer,
}) => {
  return (
    <>
      {/* ================================================================
          MODAL: VOLUNTEER REGISTRATION DETAIL & WORKFLOW
      ================================================================ */}
      {selectedVolunteer && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedVolunteer(null)}
        >
          <div
            className="bg-white border border-[#D8CEBE] rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-[#244A3A] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <HeartHandshake className="w-4 h-4 text-[#D8E6DE]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-serif font-bold text-white">
                    {lang === 'mr' ? 'स्वयंसेवक नोंदणी तपशील' : 'Volunteer Application Details'}
                  </h3>
                  <p className="text-[11px] text-[#A3B899]">
                    Ref: #VOL-{selectedVolunteer.id} • {selectedVolunteer.createdAt}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedVolunteer(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              {/* Applicant Profile Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'पूर्ण नाव' : 'Full Name'}
                  </span>
                  <span className="text-sm font-serif font-bold text-[#244A3A] flex items-center gap-1.5 mt-0.5">
                    <User className="w-4 h-4 text-[#B58A4A] shrink-0" />
                    <span>{selectedVolunteer.fullName}</span>
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'मोबाईल क्रमांक' : 'Phone Number'}
                  </span>
                  <div className="text-sm font-semibold text-[#14261C] mt-0.5">
                    <a
                      href={`tel:${selectedVolunteer.phone.replace(/[^\d+]/g, '')}`}
                      className="text-[#244A3A] hover:text-[#B58A4A] underline flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#B58A4A] shrink-0" />
                      <span>{selectedVolunteer.phone}</span>
                    </a>
                  </div>
                </div>

                {selectedVolunteer.email && (
                  <div>
                    <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                      {lang === 'mr' ? 'ईमेल पत्ता' : 'Email'}
                    </span>
                    <a
                      href={`mailto:${selectedVolunteer.email}`}
                      className="text-xs text-[#244A3A] hover:text-[#B58A4A] underline flex items-center gap-1.5 mt-0.5 truncate"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#B58A4A] shrink-0" />
                      <span>{selectedVolunteer.email}</span>
                    </a>
                  </div>
                )}

                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'पत्ता / गाव' : 'Location'}
                  </span>
                  <span className="text-xs text-[#244A3A] font-medium flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B58A4A] shrink-0" />
                    <span>
                      {selectedVolunteer.village}, {selectedVolunteer.taluka}, {selectedVolunteer.district}
                    </span>
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'वयोगट व लिंग' : 'Age & Gender'}
                  </span>
                  <span className="text-xs text-[#244A3A] font-medium block mt-0.5">
                    {selectedVolunteer.ageBracket || '—'} {selectedVolunteer.gender ? `• ${selectedVolunteer.gender}` : ''}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'उपलब्धता' : 'Availability'}
                  </span>
                  <span className="text-xs font-semibold text-[#143B2A] block mt-0.5">
                    {selectedVolunteer.availability || 'लवचिक (Flexible)'}
                  </span>
                </div>
              </div>

              {/* Areas of Interest */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#55635B] uppercase tracking-wider block">
                  {lang === 'mr' ? 'निवडलेली कार्यक्षेत्रे (Areas of Interest)' : 'Areas of Interest'}
                </span>
                <div className="flex flex-wrap gap-2 p-3 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
                  {selectedVolunteer.areasOfInterest.map((area, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-lg bg-white border border-[#C5DDCB] text-xs font-semibold text-[#143B2A] shadow-2xs"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </div>

              {/* Message / Motivation */}
              {selectedVolunteer.message && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'संक्षिप्त संदेश / अनुभव' : 'Motivation / Message'}
                  </span>
                  <div className="p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] text-xs sm:text-sm text-[#14261C] leading-relaxed whitespace-pre-wrap font-sans">
                    {selectedVolunteer.message}
                  </div>
                </div>
              )}

              {/* Status Workflow Selector */}
              <div className="space-y-2 p-4 bg-[#EBF3EE] rounded-xl border border-[#C5DDCB]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#143B2A] uppercase tracking-wider">
                    {lang === 'mr' ? 'नोंदणी स्थिती बदला (Status Workflow)' : 'Update Status Workflow'}
                  </span>
                  <span className="text-xs font-mono font-bold text-[#143B2A]">
                    {lang === 'mr' ? 'सद्यस्थिती:' : 'Current:'} {selectedVolunteer.status.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {VOLUNTEER_SETTABLE_STATUSES.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => onUpdateVolunteerStatus(selectedVolunteer, st.id, volunteerAdminNotesInput)}
                      disabled={isUpdatingVolunteerStatus === selectedVolunteer.id}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all border ${
                        selectedVolunteer.status === st.id
                          ? 'bg-[#143B2A] text-white border-[#143B2A] shadow-xs'
                          : 'bg-white text-[#244A3A] border-[#D5CFC2] hover:bg-[#FAF8F3]'
                      }`}
                    >
                      {lang === 'mr' ? st.labelMr : st.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin Notes Section */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#55635B] uppercase tracking-wider block">
                  {lang === 'mr' ? 'प्रशासकीय नोंदी (Internal Admin Notes)' : 'Internal Admin Notes'}
                </label>
                <textarea
                  rows={2}
                  value={volunteerAdminNotesInput}
                  onChange={(e) => setVolunteerAdminNotesInput(e.target.value)}
                  placeholder={
                    lang === 'mr'
                      ? 'उदा. दिनांक २२ रोजी फोनवरून चर्चा झाली; नादरपूर शिबिरात सहभागी होणार...'
                      : 'e.g. Spoke via phone; confirmed participation in upcoming camp...'
                  }
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-none focus:border-[#244A3A]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateVolunteerStatus(
                      selectedVolunteer,
                      selectedVolunteer.status,
                      volunteerAdminNotesInput
                    )
                  }
                  disabled={isUpdatingVolunteerStatus === selectedVolunteer.id}
                  className="px-3.5 py-1.5 bg-[#244A3A] hover:bg-[#1B3A2D] text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'नोंद जतन करा' : 'Save Notes'}</span>
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-4 bg-[#F5EFE6] border-t border-[#E2DACB] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                onClick={() => {
                  const item = selectedVolunteer;
                  setSelectedVolunteer(null);
                  setVolunteerToDelete(item);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-700 rounded-xl transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'mr' ? 'नोंदणी हटवा' : 'Delete Application'}</span>
              </button>

              <button
                onClick={() => setSelectedVolunteer(null)}
                className="px-5 py-2 bg-[#244A3A] hover:bg-[#1B3A2D] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {lang === 'mr' ? 'बंद करा' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL: DELETE VOLUNTEER CONFIRMATION
      ================================================================ */}
      {volunteerToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!isDeletingVolunteer) setVolunteerToDelete(null);
          }}
        >
          <div
            className="bg-white border border-red-200 rounded-2xl overflow-hidden max-w-md w-full shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="font-serif font-bold text-lg text-[#244A3A]">
                {lang === 'mr' ? 'हटवायचे आहे का?' : 'Delete?'}
              </h3>
              <p className="text-xs text-[#55635B] leading-relaxed">
                <span className="font-bold block text-sm text-[#244A3A] mb-1">
                  {volunteerToDelete.fullName} (#VOL-{volunteerToDelete.id})
                </span>
                {lang === 'mr'
                  ? 'हा आयटम कायमचा हटवला जाईल. तो परत मिळणार नाही.'
                  : 'This item will be deleted permanently and cannot be brought back.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2DACB]">
              <button
                onClick={() => setVolunteerToDelete(null)}
                disabled={isDeletingVolunteer}
                className="px-4 py-2 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#55635B] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
              </button>
              <button
                onClick={onConfirmDeleteVolunteer}
                disabled={isDeletingVolunteer}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeletingVolunteer ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{lang === 'mr' ? 'हटवत आहे...' : 'Deleting...'}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'mr' ? 'हटवा' : 'Delete'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
