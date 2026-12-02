import React, { useState, useEffect } from 'react';
import {
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { ContactInquiry, InquiryCounts, InquiryStatus } from '../../types';
import { ApiClient } from '../../api';
import { InboxHeader } from './InboxHeader';
import { InboxList } from './InboxList';
import { InboxModals } from './InboxModals';
import { useConfirm } from '../shared/useConfirm';

interface InboxTabProps {
  lang: 'mr' | 'en';
  isAuthenticated: boolean;
  showToast: (msg: string) => void;
  inquiryCounts: InquiryCounts;
  setInquiryCounts: React.Dispatch<React.SetStateAction<InquiryCounts>>;
}

export const InboxTab: React.FC<InboxTabProps> = ({
  lang,
  isAuthenticated,
  showToast,
  inquiryCounts,
  setInquiryCounts,
}) => {
  const { confirm } = useConfirm();
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [isLoadingInquiries, setIsLoadingInquiries] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'new' | 'read' | 'replied' | 'archived'>('all');
  const [inquirySearchQuery, setInquirySearchQuery] = useState('');
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiry | null>(null);
  const [inquiryToDelete, setInquiryToDelete] = useState<ContactInquiry | null>(null);
  const [isUpdatingInquiryStatus, setIsUpdatingInquiryStatus] = useState<number | null>(null);
  const [isDeletingInquiry, setIsDeletingInquiry] = useState(false);
  const [selectedInquiryIds, setSelectedInquiryIds] = useState<number[]>([]);
  const [isBulkUpdatingInquiries, setIsBulkUpdatingInquiries] = useState(false);

  // ADM-07-CSV & Search: Visible inquiries memoized for rendering and CSV export
  const visibleInquiries = React.useMemo(() => {
    return inquiries.filter((inq) => {
      if (!inquirySearchQuery.trim()) return true;
      const q = inquirySearchQuery.toLowerCase();
      return (
        inq.fullName.toLowerCase().includes(q) ||
        inq.contactDetail.toLowerCase().includes(q) ||
        inq.subject.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
      );
    });
  }, [inquiries, inquirySearchQuery]);

  const loadInquiries = async () => {
    if (!isAuthenticated) return;
    setIsLoadingInquiries(true);
    setInquiryError(null);
    try {
      const res = await ApiClient.getInquiries({
        status: inquiryFilter !== 'all' ? inquiryFilter : undefined,
        q: inquirySearchQuery.trim() || undefined,
      });
      setInquiries(res.inquiries);
      if (res.counts) {
        setInquiryCounts(res.counts);
      }
    } catch (err: any) {
      console.error('Failed to load inquiries:', err);
      setInquiryError(
        err?.message ||
          (lang === 'mr' ? 'संदेश लोड करताना त्रुटी आली.' : 'Failed to load inquiries.')
      );
    } finally {
      setIsLoadingInquiries(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadInquiries();
    }
  }, [isAuthenticated, inquiryFilter]);

  const handleToggleInquiryStatus = async (inquiry: ContactInquiry) => {
    const nextStatus = inquiry.status === 'new' ? 'read' : 'new';
    setIsUpdatingInquiryStatus(inquiry.id);
    try {
      const updated = await ApiClient.updateInquiryStatus(inquiry.id, nextStatus);
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiry.id ? updated : item))
      );
      if (selectedInquiry?.id === inquiry.id) {
        setSelectedInquiry(updated);
      }
      setInquiryCounts((prev) => {
        const diffUnread = nextStatus === 'new' ? 1 : -1;
        const diffRead = nextStatus === 'read' ? 1 : -1;
        return {
          ...prev,
          unread: Math.max(0, prev.unread + diffUnread),
          read: Math.max(0, prev.read + diffRead),
        };
      });
      showToast(
        nextStatus === 'read'
          ? (lang === 'mr' ? 'संदेश "वाचलेला" म्हणून चिन्हांकित केला.' : 'Marked as read.')
          : (lang === 'mr' ? 'संदेश "न वाचलेला" म्हणून चिन्हांकित केला.' : 'Marked as unread.')
      );
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'स्थिती बदलण्यात अयशस्वी.' : 'Failed to update status.'));
    } finally {
      setIsUpdatingInquiryStatus(null);
    }
  };

  const handleConfirmDeleteInquiry = async () => {
    if (!inquiryToDelete) return;
    setIsDeletingInquiry(true);
    try {
      await ApiClient.deleteInquiry(inquiryToDelete.id);
      setInquiries((prev) => prev.filter((item) => item.id !== inquiryToDelete.id));
      if (selectedInquiry?.id === inquiryToDelete.id) {
        setSelectedInquiry(null);
      }
      setInquiryCounts((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        unread: inquiryToDelete.status === 'new' ? Math.max(0, prev.unread - 1) : prev.unread,
        read: inquiryToDelete.status === 'read' ? Math.max(0, prev.read - 1) : prev.read,
      }));
      showToast(lang === 'mr' ? 'संदेश यशस्वीरित्या हटवला गेला.' : 'Message deleted successfully.');
      setInquiryToDelete(null);
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'संदेश हटवण्यात अयशस्वी.' : 'Failed to delete message.'));
    } finally {
      setIsDeletingInquiry(false);
    }
  };

  const handleToggleSelectInquiry = (id: number) => {
    setSelectedInquiryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllVisibleInquiries = (visibleIds: number[]) => {
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedInquiryIds.includes(id));
    if (allSelected) {
      setSelectedInquiryIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedInquiryIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkUpdateInquiryStatus = async (targetStatus: InquiryStatus) => {
    if (selectedInquiryIds.length === 0 || isBulkUpdatingInquiries) return;

    const count = selectedInquiryIds.length;
    const statusLabels: Record<string, { mr: string; en: string }> = {
      new: { mr: 'न वाचलेले (Unread)', en: 'Unread' },
      read: { mr: 'वाचलेले (Read)', en: 'Read' },
      replied: { mr: 'उत्तरे दिलेले (Replied)', en: 'Replied' },
      archived: { mr: 'अभिलेखात (Archived)', en: 'Archived' },
    };
    const targetLabel = lang === 'mr' ? statusLabels[targetStatus]?.mr || targetStatus : statusLabels[targetStatus]?.en || targetStatus;
    const confirmMessage = lang === 'mr'
      ? `आपण निवडलेल्या ${count} संदेशांची स्थिती "${targetLabel}" मध्ये बदलू इच्छिता का?`
      : `Are you sure you want to update the status of ${count} selected inquiries to "${targetLabel}"?`;

    const ok = await confirm({
      title: lang === 'mr' ? 'स्थिती बदलायची आहे का?' : 'Update Status?',
      message: confirmMessage,
      confirmLabel: lang === 'mr' ? 'होय, बदला' : 'Yes, Update',
      cancelLabel: lang === 'mr' ? 'रद्द करा' : 'Cancel',
    });
    if (!ok) return;

    setIsBulkUpdatingInquiries(true);
    const idsToUpdate = [...selectedInquiryIds];

    try {
      const results = await Promise.allSettled(
        idsToUpdate.map((id) => ApiClient.updateInquiryStatus(id, targetStatus))
      );

      const successfulIds: number[] = [];
      const failedIds: number[] = [];

      results.forEach((res, idx) => {
        const id = idsToUpdate[idx];
        if (res.status === 'fulfilled') {
          successfulIds.push(id);
        } else {
          failedIds.push(id);
        }
      });

      const successCount = successfulIds.length;
      const failCount = failedIds.length;

      if (failCount === 0) {
        showToast(
          lang === 'mr'
            ? `सर्व ${successCount} संदेशांची स्थिती "${targetLabel}" म्हणून यशस्वीरित्या नोंदवली.`
            : `Successfully updated ${successCount} inquiries to "${targetLabel}".`
        );
      } else {
        showToast(
          lang === 'mr'
            ? `${successCount} संदेश अपडेट झाले, ${failCount} संदेशांमध्ये त्रुटी आली. अयशस्वी संदेश निवडलेले ठेवले आहेत.`
            : `Updated ${successCount} inquiries, ${failCount} failed. Failed items remain selected for retry.`
        );
      }

      setSelectedInquiryIds((prev) => prev.filter((id) => !successfulIds.includes(id)));

      if (successCount > 0) {
        await loadInquiries();
      }
    } catch (err: any) {
      console.error('Inquiries bulk update error:', err);
      showToast(err?.message || (lang === 'mr' ? 'संदेश अद्ययावत करताना त्रुटी आली.' : 'Failed to update inquiries.'));
    } finally {
      setIsBulkUpdatingInquiries(false);
    }
  };

  return (
    <div className="space-y-6">
      <InboxHeader
        lang={lang}
        inquiryCounts={inquiryCounts}
        inquiryFilter={inquiryFilter}
        setInquiryFilter={setInquiryFilter}
        inquirySearchQuery={inquirySearchQuery}
        setInquirySearchQuery={setInquirySearchQuery}
        visibleInquiries={visibleInquiries}
        isLoadingInquiries={isLoadingInquiries}
        loadInquiries={loadInquiries}
      />

      {/* Inquiries Content / List Area */}
      {isLoadingInquiries && inquiries.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-[#E2DACB] flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#B58A4A] animate-spin" />
          <span className="text-xs text-[#55635B] font-semibold">
            {lang === 'mr' ? 'संदेश लोड होत आहेत...' : 'Loading inquiries...'}
          </span>
        </div>
      ) : inquiryError ? (
        <div className="p-5 bg-red-50 border border-red-200 text-red-700 rounded-2xl flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
            <span>{inquiryError}</span>
          </div>
          <button
            onClick={loadInquiries}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0"
          >
            {lang === 'mr' ? 'पुन्हा प्रयत्न करा' : 'Retry'}
          </button>
        </div>
      ) : (
        <InboxList
          lang={lang}
          visibleInquiries={visibleInquiries}
          inquirySearchQuery={inquirySearchQuery}
          setInquirySearchQuery={setInquirySearchQuery}
          inquiryFilter={inquiryFilter}
          setInquiryFilter={setInquiryFilter}
          selectedInquiryIds={selectedInquiryIds}
          setSelectedInquiryIds={setSelectedInquiryIds}
          isBulkUpdatingInquiries={isBulkUpdatingInquiries}
          isUpdatingInquiryStatus={isUpdatingInquiryStatus}
          onSelectInquiry={(item) => {
            setSelectedInquiry(item);
            if (item.status === 'new') {
              handleToggleInquiryStatus(item);
            }
          }}
          onToggleInquiryStatus={handleToggleInquiryStatus}
          onSetInquiryToDelete={setInquiryToDelete}
          onToggleSelectInquiry={handleToggleSelectInquiry}
          onToggleSelectAllVisibleInquiries={handleToggleSelectAllVisibleInquiries}
          onBulkUpdateInquiryStatus={handleBulkUpdateInquiryStatus}
        />
      )}

      {/* Inbox Modals */}
      <InboxModals
        lang={lang}
        selectedInquiry={selectedInquiry}
        setSelectedInquiry={setSelectedInquiry}
        inquiryToDelete={inquiryToDelete}
        setInquiryToDelete={setInquiryToDelete}
        isUpdatingInquiryStatus={isUpdatingInquiryStatus}
        isDeletingInquiry={isDeletingInquiry}
        onToggleInquiryStatus={handleToggleInquiryStatus}
        onConfirmDeleteInquiry={handleConfirmDeleteInquiry}
      />
    </div>
  );
};
