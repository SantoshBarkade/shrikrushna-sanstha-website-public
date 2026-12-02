import React, { useState, useEffect } from 'react';
import {
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { VolunteerRegistration, VolunteerCounts, VolunteerStatus } from '../../types';
import { ApiClient } from '../../api';
import { useConfirm } from '../shared/useConfirm';
import { getVolunteerStatusLabel } from './volunteerStatuses';
import { VolunteerHeader } from './VolunteerHeader';
import { VolunteerList } from './VolunteerList';
import { VolunteerModals } from './VolunteerModals';

interface VolunteersTabProps {
  lang: 'mr' | 'en';
  isAuthenticated: boolean;
  showToast: (msg: string) => void;
  volunteerCounts: VolunteerCounts;
  setVolunteerCounts: React.Dispatch<React.SetStateAction<VolunteerCounts>>;
}

export const VolunteersTab: React.FC<VolunteersTabProps> = ({
  lang,
  isAuthenticated,
  showToast,
  volunteerCounts,
  setVolunteerCounts,
}) => {
  const { confirm } = useConfirm();
  const [volunteers, setVolunteers] = useState<VolunteerRegistration[]>([]);
  const [isLoadingVolunteers, setIsLoadingVolunteers] = useState(false);
  const [volunteerError, setVolunteerError] = useState<string | null>(null);
  const [volunteerFilter, setVolunteerFilter] = useState<'all' | VolunteerStatus>('all');
  const [volunteerSearchQuery, setVolunteerSearchQuery] = useState('');
  const [selectedVolunteer, setSelectedVolunteer] = useState<VolunteerRegistration | null>(null);
  const [volunteerToDelete, setVolunteerToDelete] = useState<VolunteerRegistration | null>(null);
  const [isUpdatingVolunteerStatus, setIsUpdatingVolunteerStatus] = useState<number | null>(null);
  const [isDeletingVolunteer, setIsDeletingVolunteer] = useState(false);
  const [volunteerAdminNotesInput, setVolunteerAdminNotesInput] = useState('');
  const [selectedVolunteerIds, setSelectedVolunteerIds] = useState<number[]>([]);
  const [isBulkUpdatingVolunteers, setIsBulkUpdatingVolunteers] = useState(false);

  // ADM-08-CSV & Search: Visible volunteers memoized for rendering and CSV export
  const visibleVolunteers = React.useMemo(() => {
    return volunteers.filter((vol) => {
      if (!volunteerSearchQuery.trim()) return true;
      const q = volunteerSearchQuery.toLowerCase();
      return (
        vol.fullName.toLowerCase().includes(q) ||
        vol.phone.toLowerCase().includes(q) ||
        (vol.email && vol.email.toLowerCase().includes(q)) ||
        vol.village.toLowerCase().includes(q) ||
        vol.district.toLowerCase().includes(q) ||
        vol.taluka.toLowerCase().includes(q) ||
        (vol.occupation && vol.occupation.toLowerCase().includes(q)) ||
        (Array.isArray(vol.areasOfInterest) && vol.areasOfInterest.some((a) => a.toLowerCase().includes(q)))
      );
    });
  }, [volunteers, volunteerSearchQuery]);

  const loadVolunteers = async () => {
    if (!isAuthenticated) return;
    setIsLoadingVolunteers(true);
    setVolunteerError(null);
    try {
      const res = await ApiClient.getVolunteers({
        status: volunteerFilter !== 'all' ? volunteerFilter : undefined,
        q: volunteerSearchQuery.trim() || undefined,
      });
      setVolunteers(res.volunteers);
      if (res.counts) {
        setVolunteerCounts(res.counts);
      }
    } catch (err: any) {
      console.error('Failed to load volunteers:', err);
      setVolunteerError(
        err?.message ||
          (lang === 'mr' ? 'स्वयंसेवक माहिती लोड करताना त्रुटी आली.' : 'Failed to load volunteers.')
      );
    } finally {
      setIsLoadingVolunteers(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadVolunteers();
    }
  }, [isAuthenticated, volunteerFilter]);

  const handleUpdateVolunteerStatus = async (
    volunteer: VolunteerRegistration,
    nextStatus: VolunteerStatus,
    adminNotes?: string
  ) => {
    setIsUpdatingVolunteerStatus(volunteer.id);
    try {
      const updated = await ApiClient.updateVolunteerStatus(volunteer.id, nextStatus, adminNotes);
      setVolunteers((prev) =>
        prev.map((item) => (item.id === volunteer.id ? updated : item))
      );
      if (selectedVolunteer?.id === volunteer.id) {
        setSelectedVolunteer(updated);
      }
      showToast(
        lang === 'mr'
          ? `स्थिती यशस्वीरित्या "${nextStatus}" मध्ये बदलली.`
          : `Volunteer status updated to "${nextStatus}".`
      );
      loadVolunteers();
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'स्थिती बदलण्यात अयशस्वी.' : 'Failed to update status.'));
    } finally {
      setIsUpdatingVolunteerStatus(null);
    }
  };

  const handleConfirmDeleteVolunteer = async () => {
    if (!volunteerToDelete) return;
    setIsDeletingVolunteer(true);
    try {
      await ApiClient.deleteVolunteer(volunteerToDelete.id);
      setVolunteers((prev) => prev.filter((item) => item.id !== volunteerToDelete.id));
      if (selectedVolunteer?.id === volunteerToDelete.id) {
        setSelectedVolunteer(null);
      }
      setVolunteerCounts((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        new: volunteerToDelete.status === 'new' ? Math.max(0, prev.new - 1) : prev.new,
      }));
      showToast(lang === 'mr' ? 'स्वयंसेवक नोंदणी यशस्वीरित्या हटवली गेली.' : 'Volunteer registration deleted successfully.');
      setVolunteerToDelete(null);
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'नोंदणी हटवण्यात अयशस्वी.' : 'Failed to delete volunteer.'));
    } finally {
      setIsDeletingVolunteer(false);
    }
  };

  const handleToggleSelectVolunteer = (id: number) => {
    setSelectedVolunteerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllVisibleVolunteers = (visibleIds: number[]) => {
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedVolunteerIds.includes(id));
    if (allSelected) {
      setSelectedVolunteerIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedVolunteerIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkUpdateVolunteerStatus = async (targetStatus: VolunteerStatus) => {
    if (selectedVolunteerIds.length === 0 || isBulkUpdatingVolunteers) return;

    const count = selectedVolunteerIds.length;
    const targetLabel = getVolunteerStatusLabel(targetStatus, lang);
    const confirmMessage = lang === 'mr'
      ? `आपण निवडलेल्या ${count} स्वयंसेवकांची स्थिती "${targetLabel}" मध्ये बदलू इच्छिता का?`
      : `Are you sure you want to update the status of ${count} selected volunteers to "${targetLabel}"?`;

    const ok = await confirm({
      title: lang === 'mr' ? 'स्थिती बदलायची आहे का?' : 'Update Status?',
      message: confirmMessage,
      confirmLabel: lang === 'mr' ? 'होय, बदला' : 'Yes, Update',
      cancelLabel: lang === 'mr' ? 'रद्द करा' : 'Cancel',
    });
    if (!ok) return;

    setIsBulkUpdatingVolunteers(true);
    const idsToUpdate = [...selectedVolunteerIds];

    try {
      const results = await Promise.allSettled(
        idsToUpdate.map((id) => ApiClient.updateVolunteerStatus(id, targetStatus))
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
            ? `सर्व ${successCount} स्वयंसेवकांची स्थिती "${targetLabel}" मध्ये यशस्वीरित्या बदलली.`
            : `Successfully updated ${successCount} volunteers to "${targetLabel}".`
        );
      } else {
        showToast(
          lang === 'mr'
            ? `${successCount} स्वयंसेवक अपडेट झाले, ${failCount} नोंदींमध्ये त्रुटी आली. अयशस्वी नोंदी निवडलेल्या ठेवल्या आहेत.`
            : `Updated ${successCount} volunteers, ${failCount} failed. Failed items remain selected for retry.`
        );
      }

      setSelectedVolunteerIds((prev) => prev.filter((id) => !successfulIds.includes(id)));

      if (successCount > 0) {
        await loadVolunteers();
      }
    } catch (err: any) {
      console.error('Volunteer bulk update error:', err);
      showToast(err?.message || (lang === 'mr' ? 'स्वयंसेवक अद्ययावत करताना त्रुटी आली.' : 'Failed to update volunteers.'));
    } finally {
      setIsBulkUpdatingVolunteers(false);
    }
  };

  return (
    <div className="space-y-6">
      <VolunteerHeader
        lang={lang}
        volunteerCounts={volunteerCounts}
        volunteerFilter={volunteerFilter}
        setVolunteerFilter={setVolunteerFilter}
        volunteerSearchQuery={volunteerSearchQuery}
        setVolunteerSearchQuery={setVolunteerSearchQuery}
        visibleVolunteers={visibleVolunteers}
        isLoadingVolunteers={isLoadingVolunteers}
        loadVolunteers={loadVolunteers}
      />

      {/* Volunteers List Area */}
      {isLoadingVolunteers && volunteers.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-[#E2DACB] flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#B58A4A] animate-spin" />
          <span className="text-xs text-[#55635B] font-semibold">
            {lang === 'mr' ? 'स्वयंसेवक माहिती लोड होत आहे...' : 'Loading volunteer registrations...'}
          </span>
        </div>
      ) : volunteerError ? (
        <div className="p-5 bg-red-50 border border-red-200 text-red-700 rounded-2xl flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
            <span>{volunteerError}</span>
          </div>
          <button
            onClick={loadVolunteers}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0"
          >
            {lang === 'mr' ? 'पुन्हा प्रयत्न करा' : 'Retry'}
          </button>
        </div>
      ) : (
        <VolunteerList
          lang={lang}
          visibleVolunteers={visibleVolunteers}
          volunteerSearchQuery={volunteerSearchQuery}
          setVolunteerSearchQuery={setVolunteerSearchQuery}
          volunteerFilter={volunteerFilter}
          setVolunteerFilter={setVolunteerFilter}
          selectedVolunteerIds={selectedVolunteerIds}
          setSelectedVolunteerIds={setSelectedVolunteerIds}
          isBulkUpdatingVolunteers={isBulkUpdatingVolunteers}
          isUpdatingVolunteerStatus={isUpdatingVolunteerStatus}
          onSelectVolunteer={(item) => {
            setSelectedVolunteer(item);
            setVolunteerAdminNotesInput(item.adminNotes || '');
          }}
          onUpdateVolunteerStatus={handleUpdateVolunteerStatus}
          onSetVolunteerToDelete={setVolunteerToDelete}
          onToggleSelectVolunteer={handleToggleSelectVolunteer}
          onToggleSelectAllVisibleVolunteers={handleToggleSelectAllVisibleVolunteers}
          onBulkUpdateVolunteerStatus={handleBulkUpdateVolunteerStatus}
        />
      )}

      {/* Volunteer Modals */}
      <VolunteerModals
        lang={lang}
        selectedVolunteer={selectedVolunteer}
        setSelectedVolunteer={setSelectedVolunteer}
        volunteerToDelete={volunteerToDelete}
        setVolunteerToDelete={setVolunteerToDelete}
        isUpdatingVolunteerStatus={isUpdatingVolunteerStatus}
        isDeletingVolunteer={isDeletingVolunteer}
        volunteerAdminNotesInput={volunteerAdminNotesInput}
        setVolunteerAdminNotesInput={setVolunteerAdminNotesInput}
        onUpdateVolunteerStatus={handleUpdateVolunteerStatus}
        onConfirmDeleteVolunteer={handleConfirmDeleteVolunteer}
      />
    </div>
  );
};
