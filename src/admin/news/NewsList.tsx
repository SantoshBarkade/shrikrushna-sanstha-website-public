import React from 'react';
import { AnnouncementItem } from '../../types';
import { isAnnouncementActive } from '../../utils/announcementUtils';
import { getCategoryLabel } from '../../utils/i18n';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';
import { AdminFilterPills } from '../shared/AdminFilterPills';
import { useConfirm } from '../shared/useConfirm';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface NewsListProps {
  lang: 'mr' | 'en';
  announcements: AnnouncementItem[];
  announcementFilter: 'all' | 'active' | 'expired';
  setAnnouncementFilter: (filter: 'all' | 'active' | 'expired') => void;
  startEditNews: (item: AnnouncementItem) => void;
  updateAnnouncement: (id: string, payload: Partial<AnnouncementItem>) => Promise<{ success: boolean; error?: string }>;
  deleteAnnouncement: (id: string) => Promise<{ success: boolean; error?: string }>;
  showToast: (msg: string) => void;
  isTogglingPublishNewsId: string | null;
  setIsTogglingPublishNewsId: (id: string | null) => void;
  isDeletingNewsId: string | null;
  setIsDeletingNewsId: (id: string | null) => void;
}

export const NewsList: React.FC<NewsListProps> = ({
  lang, announcements,
  announcementFilter, setAnnouncementFilter,
  startEditNews, updateAnnouncement, deleteAnnouncement,
  showToast,
  isTogglingPublishNewsId, setIsTogglingPublishNewsId,
  isDeletingNewsId, setIsDeletingNewsId,
}) => {
  const { confirmDelete } = useConfirm();
  const activeCount = announcements.filter((a) => isAnnouncementActive(a)).length;
  const expiredCount = announcements.length - activeCount;

  const visibleAnnouncements = announcements.filter((a) => {
    if (announcementFilter === 'active') return isAnnouncementActive(a);
    if (announcementFilter === 'expired') return !isAnnouncementActive(a);
    return true;
  });

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2DACB] pb-4">
        <div>
          <h3 className="text-base font-serif font-bold text-[#244A3A]">
            {lang === 'mr'
              ? `कार्यक्रम व सूचना यादी (${announcements.length})`
              : `Announcements List (${announcements.length})`}
          </h3>
          <p className="text-xs text-[#55635B] mt-0.5">
            {lang === 'mr'
              ? 'संस्थेचे आगामी व संपन्न कार्यक्रम, उपक्रम आणि सार्वजनिक जाहीर सूचना.'
              : 'Sanstha upcoming and completed events, initiatives, and notices.'}
          </p>
        </div>

        {/* ADM-20: Filter Tabs (सर्व / सक्रिय / मुदत संपलेल्या) */}
        <AdminFilterPills
          items={[
            {
              id: 'all',
              label: lang === 'mr' ? 'सर्व' : 'All',
              count: announcements.length,
              activeClassName: 'bg-[#244A3A] text-white shadow-xs',
              inactiveClassName: 'bg-[#FAF8F3] text-[#55635B] hover:bg-[#EAE2D2] border border-[#E2DACB]',
            },
            {
              id: 'active',
              label: lang === 'mr' ? 'सक्रिय' : 'Active',
              count: activeCount,
              activeClassName: 'bg-emerald-700 text-white shadow-xs',
              inactiveClassName: 'bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70 border border-emerald-200',
            },
            {
              id: 'expired',
              label: lang === 'mr' ? 'मुदत संपलेल्या' : 'Expired',
              count: expiredCount,
              activeClassName: 'bg-amber-700 text-white shadow-xs',
              inactiveClassName: 'bg-amber-50/70 text-amber-900 hover:bg-amber-100/70 border border-amber-200',
            },
          ]}
          activeId={announcementFilter}
          onSelect={setAnnouncementFilter}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1"
        />
      </div>

      {visibleAnnouncements.length === 0 ? (
        <div className="p-8 text-center bg-[#FAF8F3] rounded-xl border border-[#E2DACB] space-y-1">
          <p className="font-serif font-bold text-sm text-[#244A3A]">
            {announcementFilter === 'active'
              ? lang === 'mr'
                ? 'कोणतीही सक्रिय बातमी किंवा सूचना नाही.'
                : 'No active announcements found.'
              : announcementFilter === 'expired'
              ? lang === 'mr'
                ? 'कोणतीही मुदत संपलेली सूचना नाही.'
                : 'No expired announcements found.'
              : lang === 'mr'
              ? 'कोणतीही बातमी किंवा सूचना उपलब्ध नाही.'
              : 'No announcements or events found.'}
          </p>
          <p className="text-xs text-[#55635B]">
            {announcementFilter !== 'all'
              ? lang === 'mr'
                ? 'इतर सूचना पाहण्यासाठी "सर्व" टॅब निवडा.'
                : 'Switch to the "All" tab to view all announcements.'
              : lang === 'mr'
              ? 'नवीन सूचना जोडण्यासाठी वरील फॉर्म भरा.'
              : 'Use the form above to add a new announcement.'}
          </p>
        </div>
      ) : (
        visibleAnnouncements.map((a) => {
          const slideCount = (a.coverImageUrl ? 1 : 0) + (a.images ? a.images.length : 0);
          const isPublished = a.published !== false;
          const isActive = isAnnouncementActive(a);
          const isToggling = isTogglingPublishNewsId === a.id;
          const isDeleting = isDeletingNewsId === a.id;

          return (
            <div
              key={a.id}
              className="p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {a.coverImageUrl && (
                  <img
                    src={resolveMediaUrl(a.coverImageUrl)}
                    alt={a.title}
                    className="w-16 h-12 object-cover rounded-lg border border-[#D8CEBE] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-serif font-bold text-sm text-[#244A3A] truncate">
                      {lang === 'mr' ? a.title : (a.titleEn || a.title)}
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {isActive
                        ? lang === 'mr' ? 'सक्रिय' : 'Active'
                        : lang === 'mr' ? 'मुदत संपलेली' : 'Expired'}
                    </span>
                    <StatusBadge published={isPublished} lang={lang} />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#55635B] mt-0.5">
                    <span>{lang === 'mr' ? a.date : (a.dateEn || a.date)}</span>
                    <span>•</span>
                    <span>{getCategoryLabel(a.category, lang)}</span>
                    {slideCount > 0 && (
                      <span className="px-2 py-0.5 bg-[#EAF2EC] text-[#143B2A] font-bold rounded-full text-[10px]">
                        {lang === 'mr' ? `${slideCount} स्लाईड फोटो` : `${slideCount} Slide Photos`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <AdminRowActions
                lang={lang}
                onEdit={() => startEditNews(a)}
                onDelete={async () => {
                  const ok = await confirmDelete(a.title, lang);
                  if (!ok) return;

                  setIsDeletingNewsId(a.id);
                  try {
                    const res = await deleteAnnouncement(a.id);
                    if (res.success) {
                      showToast(lang === 'mr' ? 'सूचना यशस्वीरित्या हटवली.' : 'Announcement deleted successfully.');
                    } else {
                      showToast(res.error || (lang === 'mr' ? 'सूचना हटवण्यात त्रुटी आली.' : 'Failed to delete announcement.'));
                    }
                  } catch (err: any) {
                    showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
                  } finally {
                    setIsDeletingNewsId(null);
                  }
                }}
                isDeleting={isDeleting}
                onTogglePublish={async () => {
                  setIsTogglingPublishNewsId(a.id);
                  try {
                    const res = await updateAnnouncement(a.id, { published: !isPublished });
                    if (res.success) {
                      showToast(
                        isPublished
                          ? lang === 'mr' ? 'सूचना लपवली.' : 'Announcement hidden.'
                          : lang === 'mr' ? 'सूचना प्रकाशित केली!' : 'Announcement published!'
                      );
                    } else {
                      showToast(res.error || (lang === 'mr' ? 'स्थिती बदलण्यात त्रुटी आली.' : 'Failed to update status.'));
                    }
                  } catch (err: any) {
                    showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'Error occurred.'));
                  } finally {
                    setIsTogglingPublishNewsId(null);
                  }
                }}
                isPublished={isPublished}
                isTogglingPublish={isToggling}
              />
            </div>
          );
        })
      )}
    </div>
  );
};
