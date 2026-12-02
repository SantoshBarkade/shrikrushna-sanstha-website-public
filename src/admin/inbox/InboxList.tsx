import React from 'react';
import {
  Mail,
  MailOpen,
  Phone,
  User,
  Clock,
  Trash2,
  Loader2,
  Inbox,
  Eye,
} from 'lucide-react';
import { ContactInquiry, InquiryStatus } from '../../types';

interface InboxListProps {
  lang: 'mr' | 'en';
  visibleInquiries: ContactInquiry[];
  inquirySearchQuery: string;
  setInquirySearchQuery: (q: string) => void;
  inquiryFilter: 'all' | 'new' | 'read' | 'replied' | 'archived';
  setInquiryFilter: (f: 'all' | 'new' | 'read' | 'replied' | 'archived') => void;
  selectedInquiryIds: number[];
  setSelectedInquiryIds: React.Dispatch<React.SetStateAction<number[]>>;
  isBulkUpdatingInquiries: boolean;
  isUpdatingInquiryStatus: number | null;
  onSelectInquiry: (item: ContactInquiry) => void;
  onToggleInquiryStatus: (item: ContactInquiry) => void;
  onSetInquiryToDelete: (item: ContactInquiry) => void;
  onToggleSelectInquiry: (id: number) => void;
  onToggleSelectAllVisibleInquiries: (visibleIds: number[]) => void;
  onBulkUpdateInquiryStatus: (targetStatus: InquiryStatus) => void;
}

export const InboxList: React.FC<InboxListProps> = ({
  lang,
  visibleInquiries,
  inquirySearchQuery,
  setInquirySearchQuery,
  inquiryFilter,
  setInquiryFilter,
  selectedInquiryIds,
  setSelectedInquiryIds,
  isBulkUpdatingInquiries,
  isUpdatingInquiryStatus,
  onSelectInquiry,
  onToggleInquiryStatus,
  onSetInquiryToDelete,
  onToggleSelectInquiry,
  onToggleSelectAllVisibleInquiries,
  onBulkUpdateInquiryStatus,
}) => {
  if (visibleInquiries.length === 0) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-[#E2DACB] text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#FAF8F3] border border-[#E2DACB] flex items-center justify-center mx-auto text-[#B58A4A]">
          <Inbox className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto space-y-1">
          <h3 className="font-serif font-bold text-base text-[#244A3A]">
            {inquirySearchQuery || inquiryFilter !== 'all'
              ? lang === 'mr'
                ? 'शोध निकषांशी जुळणारे संदेश आढळले नाहीत'
                : 'No matching inquiries found'
              : lang === 'mr'
              ? 'अद्याप कोणताही संपर्क संदेश प्राप्त झालेला नाही'
              : 'No contact inquiries received yet'}
          </h3>
          <p className="text-xs text-[#55635B]">
            {inquirySearchQuery || inquiryFilter !== 'all'
              ? lang === 'mr'
                ? 'कृपया वेगळा शोध शब्द वापरा किंवा फिल्टर बदला.'
                : 'Try adjusting your search query or status filter.'
              : lang === 'mr'
              ? 'वेबसाइटवरील संपर्क फॉर्मद्वारे येणारे संदेश येथे दिसतील.'
              : 'Messages submitted through the public contact form will appear here.'}
          </p>
        </div>
        {(inquirySearchQuery || inquiryFilter !== 'all') && (
          <button
            onClick={() => {
              setInquirySearchQuery('');
              setInquiryFilter('all');
            }}
            className="px-4 py-2 bg-[#244A3A] hover:bg-[#1B3A2D] text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
          >
            {lang === 'mr' ? 'निकष साफ करा' : 'Clear Filters'}
          </button>
        )}
      </div>
    );
  }

  const allVisibleSelected =
    visibleInquiries.length > 0 &&
    visibleInquiries.every((i) => selectedInquiryIds.includes(i.id));

  return (
    <div className="space-y-3">
      {/* ADM-07: Bulk Selection & Actions Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
        <div className="flex items-center gap-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#244A3A] cursor-pointer">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={() => onToggleSelectAllVisibleInquiries(visibleInquiries.map((i) => i.id))}
              className="w-4 h-4 rounded text-[#244A3A] border-[#D8CEBE] focus:ring-[#244A3A] cursor-pointer"
              aria-label={lang === 'mr' ? 'सर्व दिसणारे संदेश निवडा' : 'Select all visible inquiries'}
            />
            <span>
              {allVisibleSelected
                ? (lang === 'mr' ? 'सर्व निवड रद्द करा' : 'Deselect All')
                : (lang === 'mr' ? 'सर्व निवडा (Select All Visible)' : 'Select All Visible')}
            </span>
          </label>
          {selectedInquiryIds.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#244A3A] text-white">
              {selectedInquiryIds.length} {lang === 'mr' ? 'संदेश निवडले' : 'selected'}
            </span>
          )}
        </div>

        {selectedInquiryIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isBulkUpdatingInquiries}
              onClick={() => onBulkUpdateInquiryStatus('read')}
              className="px-2.5 py-1 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
              title={lang === 'mr' ? 'निवडलेले संदेश "वाचलेले" म्हणून चिन्हांकित करा' : 'Mark selected as read'}
            >
              {isBulkUpdatingInquiries ? <Loader2 className="w-3 h-3 animate-spin" /> : <MailOpen className="w-3 h-3" />}
              <span>{lang === 'mr' ? 'वाचलेले नोंदवा' : 'Mark Read'}</span>
            </button>

            <button
              type="button"
              disabled={isBulkUpdatingInquiries}
              onClick={() => onBulkUpdateInquiryStatus('new')}
              className="px-2.5 py-1 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
              title={lang === 'mr' ? 'निवडलेले संदेश "न वाचलेले" म्हणून चिन्हांकित करा' : 'Mark selected as unread'}
            >
              {isBulkUpdatingInquiries ? <Loader2 className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />}
              <span>{lang === 'mr' ? 'न वाचलेले नोंदवा' : 'Mark Unread'}</span>
            </button>

            <button
              type="button"
              disabled={isBulkUpdatingInquiries}
              onClick={() => onBulkUpdateInquiryStatus('archived')}
              className="px-2.5 py-1 text-xs font-semibold bg-[#55635B] hover:bg-[#3E4A43] text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
              title={lang === 'mr' ? 'निवडलेले संदेश अभिलेखात हलवा' : 'Move selected to archives'}
            >
              {isBulkUpdatingInquiries ? <Loader2 className="w-3 h-3 animate-spin" /> : <Inbox className="w-3 h-3" />}
              <span>{lang === 'mr' ? 'अभिलेखात हलवा' : 'Archive'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedInquiryIds([])}
              className="px-2.5 py-1 text-xs font-semibold bg-white hover:bg-stone-100 border border-[#D8CEBE] text-[#8F3426] rounded-lg transition-colors cursor-pointer"
            >
              {lang === 'mr' ? 'निवड रद्द' : 'Clear'}
            </button>
          </div>
        )}
      </div>

      {visibleInquiries.map((item) => {
        const isUnread = item.status === 'new';
        const isEmail = item.contactDetail.includes('@');
        const isSelected = selectedInquiryIds.includes(item.id);

        return (
          <div
            key={item.id}
            className={`p-4 sm:p-5 rounded-2xl border transition-all ${
              isSelected
                ? 'bg-[#F2F7F4] border-[#244A3A] ring-1 ring-[#244A3A]'
                : isUnread
                ? 'bg-[#FFFDF7] border-amber-300 shadow-xs'
                : 'bg-white border-[#E2DACB] hover:border-[#244A3A]/40'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              {/* Selection Checkbox & Sender Info */}
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelectInquiry(item.id)}
                  className="w-4 h-4 rounded text-[#244A3A] border-[#D8CEBE] focus:ring-[#244A3A] cursor-pointer shrink-0 mt-1"
                  aria-label={lang === 'mr' ? `${item.fullName} यांचा संदेश निवडा` : `Select inquiry from ${item.fullName}`}
                />
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="font-serif font-bold text-sm sm:text-base text-[#244A3A] flex items-center gap-1.5">
                      <User className="w-4 h-4 text-[#B58A4A] shrink-0" />
                      <span>{item.fullName}</span>
                    </span>

                    {/* Status badge */}
                    {isUnread ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
                        {lang === 'mr' ? 'नवीन / न वाचलेला' : 'New / Unread'}
                      </span>
                    ) : item.status === 'replied' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-300">
                        {lang === 'mr' ? 'उत्तर दिलेले' : 'Replied'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FAF8F3] text-[#55635B] border border-[#E2DACB]">
                        {lang === 'mr' ? 'वाचलेले' : 'Read'}
                      </span>
                    )}

                    <span className="text-[11px] text-[#55635B] flex items-center gap-1 ml-auto sm:ml-0 font-sans">
                      <Clock className="w-3 h-3 text-[#B58A4A]" />
                      <span>{item.createdAt}</span>
                    </span>
                  </div>

                  {/* Contact Detail Link */}
                  <div className="flex items-center gap-2 text-xs text-[#55635B]">
                    <span className="font-semibold text-[#244A3A]">
                      {lang === 'mr' ? 'संपर्क:' : 'Contact:'}
                    </span>
                    {isEmail ? (
                      <a
                        href={`mailto:${item.contactDetail}`}
                        className="text-[#244A3A] underline hover:text-[#B58A4A] flex items-center gap-1 truncate"
                      >
                        <Mail className="w-3 h-3 shrink-0" />
                        <span>{item.contactDetail}</span>
                      </a>
                    ) : (
                      <a
                        href={`tel:${item.contactDetail.replace(/[^\d+]/g, '')}`}
                        className="text-[#244A3A] underline hover:text-[#B58A4A] flex items-center gap-1 truncate"
                      >
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>{item.contactDetail}</span>
                      </a>
                    )}
                  </div>

                  {/* Subject */}
                  <div className="text-xs sm:text-sm font-semibold text-[#244A3A]">
                    <span className="text-[#B58A4A] font-bold mr-1.5 font-serif">
                      {lang === 'mr' ? 'विषय:' : 'Subject:'}
                    </span>
                    <span>{item.subject}</span>
                  </div>

                  {/* Message Preview */}
                  <p className="text-xs text-[#55635B] line-clamp-2 leading-relaxed bg-[#FAF8F3]/60 p-2.5 rounded-xl border border-[#E2DACB]/60">
                    {item.message}
                  </p>
                </div>
              </div>

              {/* Actions Toolbar */}
              <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2DACB]/60">
                <button
                  onClick={() => onSelectInquiry(item)}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#244A3A] hover:bg-[#1B3A2D] text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'तपशील' : 'View'}</span>
                </button>

                <button
                  onClick={() => onToggleInquiryStatus(item)}
                  disabled={isUpdatingInquiryStatus === item.id}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors border ${
                    isUnread
                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-[#FAF8F3] hover:bg-[#EAE2D2] text-[#55635B] border-[#E2DACB]'
                  }`}
                  title={isUnread ? (lang === 'mr' ? 'वाचले म्हणून चिन्हांकित करा' : 'Mark as read') : (lang === 'mr' ? 'न वाचले म्हणून चिन्हांकित करा' : 'Mark as unread')}
                >
                  {isUpdatingInquiryStatus === item.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isUnread ? (
                    <MailOpen className="w-3.5 h-3.5" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isUnread
                      ? lang === 'mr'
                        ? 'वाचले'
                        : 'Mark Read'
                      : lang === 'mr'
                      ? 'न वाचले'
                      : 'Mark Unread'}
                  </span>
                </button>

                <button
                  onClick={() => onSetInquiryToDelete(item)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-red-200"
                  title={lang === 'mr' ? 'हा संदेश हटवा' : 'Delete message'}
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
