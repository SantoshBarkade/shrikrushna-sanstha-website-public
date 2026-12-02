import React from 'react';
import {
  Mail,
  MailOpen,
  Phone,
  User,
  Clock,
  CheckCircle2,
  AlertCircle,
  Trash2,
  X,
  Loader2,
} from 'lucide-react';
import { ContactInquiry } from '../../types';

interface InboxModalsProps {
  lang: 'mr' | 'en';
  selectedInquiry: ContactInquiry | null;
  setSelectedInquiry: (item: ContactInquiry | null) => void;
  inquiryToDelete: ContactInquiry | null;
  setInquiryToDelete: (item: ContactInquiry | null) => void;
  isUpdatingInquiryStatus: number | null;
  isDeletingInquiry: boolean;
  onToggleInquiryStatus: (inquiry: ContactInquiry) => void;
  onConfirmDeleteInquiry: () => void;
}

export const InboxModals: React.FC<InboxModalsProps> = ({
  lang,
  selectedInquiry,
  setSelectedInquiry,
  inquiryToDelete,
  setInquiryToDelete,
  isUpdatingInquiryStatus,
  isDeletingInquiry,
  onToggleInquiryStatus,
  onConfirmDeleteInquiry,
}) => {
  return (
    <>
      {/* ================================================================
          MODAL: CONTACT INQUIRY DETAIL
      ================================================================ */}
      {selectedInquiry && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedInquiry(null)}
        >
          <div
            className="bg-white border border-[#D8CEBE] rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-[#244A3A] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <MailOpen className="w-4 h-4 text-[#D8E6DE]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-serif font-bold text-white">
                    {lang === 'mr' ? 'संपर्क संदेश तपशील' : 'Inquiry Details'}
                  </h3>
                  <p className="text-[11px] text-[#A3B899]">
                    ID: #{selectedInquiry.id} • {selectedInquiry.createdAt}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedInquiry(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              {/* Sender Info Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'प्रेषक / नाव' : 'Sender Name'}
                  </span>
                  <span className="text-sm font-serif font-bold text-[#244A3A] flex items-center gap-1.5 mt-0.5">
                    <User className="w-4 h-4 text-[#B58A4A] shrink-0" />
                    <span>{selectedInquiry.fullName}</span>
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'संपर्क माहिती' : 'Contact Detail'}
                  </span>
                  <div className="text-sm font-semibold text-[#14261C] mt-0.5 flex items-center gap-1.5">
                    {selectedInquiry.contactDetail.includes('@') ? (
                      <a
                        href={`mailto:${selectedInquiry.contactDetail}?subject=Re: ${encodeURIComponent(selectedInquiry.subject)}`}
                        className="text-[#244A3A] hover:text-[#B58A4A] underline flex items-center gap-1 truncate"
                        title={lang === 'mr' ? 'ईमेल पाठवा' : 'Send email'}
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{selectedInquiry.contactDetail}</span>
                      </a>
                    ) : (
                      <a
                        href={`tel:${selectedInquiry.contactDetail.replace(/[^\d+]/g, '')}`}
                        className="text-[#244A3A] hover:text-[#B58A4A] underline flex items-center gap-1"
                        title={lang === 'mr' ? 'कॉल करा' : 'Call phone'}
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{selectedInquiry.contactDetail}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'स्थिती' : 'Status'}
                  </span>
                  <div className="mt-1">
                    {selectedInquiry.status === 'new' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
                        {lang === 'mr' ? 'न वाचलेले (Unread)' : 'Unread'}
                      </span>
                    ) : selectedInquiry.status === 'read' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                        <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        {lang === 'mr' ? 'वाचलेले (Read)' : 'Read'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">
                        {selectedInquiry.status}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#55635B] uppercase tracking-wider block">
                    {lang === 'mr' ? 'नोंदणी तारीख' : 'Date & Time'}
                  </span>
                  <span className="text-xs text-[#55635B] flex items-center gap-1.5 mt-1 font-sans">
                    <Clock className="w-3.5 h-3.5 text-[#55635B] shrink-0" />
                    <span>{selectedInquiry.createdAt}</span>
                  </span>
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#55635B] uppercase tracking-wider block">
                  {lang === 'mr' ? 'विषय / Subject' : 'Subject'}
                </span>
                <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] font-serif font-bold text-sm text-[#244A3A]">
                  {selectedInquiry.subject}
                </div>
              </div>

              {/* Message Content */}
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#55635B] uppercase tracking-wider block">
                  {lang === 'mr' ? 'संदेश मजकूर / Message' : 'Message'}
                </span>
                <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] text-sm text-[#14261C] leading-relaxed whitespace-pre-wrap font-sans min-h-[120px]">
                  {selectedInquiry.message}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-4 bg-[#F5EFE6] border-t border-[#E2DACB] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleInquiryStatus(selectedInquiry)}
                  disabled={isUpdatingInquiryStatus === selectedInquiry.id}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#244A3A] rounded-xl transition-colors cursor-pointer"
                >
                  {isUpdatingInquiryStatus === selectedInquiry.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : selectedInquiry.status === 'new' ? (
                    <MailOpen className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Mail className="w-3.5 h-3.5 text-amber-700" />
                  )}
                  <span>
                    {selectedInquiry.status === 'new'
                      ? lang === 'mr'
                        ? 'वाचलेले म्हणून नोंदवा'
                        : 'Mark as Read'
                      : lang === 'mr'
                      ? 'न वाचलेले म्हणून नोंदवा'
                      : 'Mark as Unread'}
                  </span>
                </button>

                <button
                  onClick={() => {
                    const item = selectedInquiry;
                    setSelectedInquiry(null);
                    setInquiryToDelete(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-700 rounded-xl transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'हटवा' : 'Delete'}</span>
                </button>
              </div>

              <button
                onClick={() => setSelectedInquiry(null)}
                className="px-4 py-2 bg-[#244A3A] hover:bg-[#1B3A2D] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {lang === 'mr' ? 'बंद करा' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL: DELETE INQUIRY CONFIRMATION
      ================================================================ */}
      {inquiryToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!isDeletingInquiry) setInquiryToDelete(null);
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
                  {inquiryToDelete.fullName} ({inquiryToDelete.subject})
                </span>
                {lang === 'mr'
                  ? 'हा आयटम कायमचा हटवला जाईल. तो परत मिळणार नाही.'
                  : 'This item will be deleted permanently and cannot be brought back.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2DACB]">
              <button
                onClick={() => setInquiryToDelete(null)}
                disabled={isDeletingInquiry}
                className="px-4 py-2 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#55635B] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
              </button>
              <button
                onClick={onConfirmDeleteInquiry}
                disabled={isDeletingInquiry}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeletingInquiry ? (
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
