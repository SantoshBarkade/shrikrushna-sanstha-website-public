import React from 'react';
import { FileText } from 'lucide-react';
import { InitiativeItem, ReportItem } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface InitiativesListProps {
  lang: 'mr' | 'en';
  initiatives: InitiativeItem[];
  reports: ReportItem[];
  onEdit: (item: InitiativeItem) => void;
  onDelete: (item: InitiativeItem) => void;
  onTogglePublish: (item: InitiativeItem) => void;
  isDeletingId: string | null;
  isTogglingPublishId: string | null;
}

export const InitiativesList: React.FC<InitiativesListProps> = ({
  lang,
  initiatives,
  reports,
  onEdit,
  onDelete,
  onTogglePublish,
  isDeletingId,
  isTogglingPublishId,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-3">
      <h3 className="text-base font-serif font-bold text-[#244A3A]">
        {lang === 'mr'
          ? `सर्व उपक्रम (${initiatives.length})`
          : `All Initiatives (${initiatives.length})`}
      </h3>
      {initiatives.length === 0 ? (
        <p className="text-xs text-[#55635B] py-4 text-center">
          {lang === 'mr' ? 'कोणताही उपक्रम उपलब्ध नाही.' : 'No initiatives found.'}
        </p>
      ) : (
        initiatives.map((item) => {
          const slideCount = (item.imageUrl ? 1 : 0) + (item.images ? item.images.length : 0);
          const isPublished = item.published !== false;
          const isToggling = isTogglingPublishId === item.id;
          const isDeleting = isDeletingId === item.id;
          const linkedReport = item.relatedReportId
            ? reports.find((r) => r.id === item.relatedReportId)
            : null;

          return (
            <div
              key={item.id}
              className="p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.imageUrl && (
                  <img
                    src={resolveMediaUrl(item.imageUrl)}
                    alt={item.title}
                    className="w-16 h-12 object-cover rounded-lg border border-[#D8CEBE] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-serif font-bold text-sm text-[#244A3A] truncate">
                      {lang === 'mr' ? item.title : (item.titleEn || item.title)}
                    </h4>
                    <StatusBadge published={isPublished} lang={lang} />
                    {item.featured && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF2DC] text-[#7A5B15] border border-[#ECD9A8]">
                        {lang === 'mr' ? 'प्रमुख (Featured)' : 'Featured'}
                      </span>
                    )}
                    {item.displayOrder !== undefined && item.displayOrder > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {lang === 'mr' ? `क्रम: ${item.displayOrder}` : `Order: ${item.displayOrder}`}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#55635B] mt-0.5 flex-wrap">
                    <span>{item.date}</span>
                    <span>•</span>
                    <span>{getCategoryLabel(item.category, lang)}</span>
                    {item.location && (
                      <>
                        <span>•</span>
                        <span>{lang === 'mr' ? item.location : (item.locationEn || item.location)}</span>
                      </>
                    )}
                    {slideCount > 0 && (
                      <span className="px-2 py-0.5 bg-[#EAF2EC] text-[#143B2A] font-bold rounded-full text-[10px]">
                        {lang === 'mr' ? `${slideCount} फोटो` : `${slideCount} Photos`}
                      </span>
                    )}
                    {linkedReport && (
                      <span className="px-2 py-0.5 bg-[#F4EFE6] text-[#6B5A3E] font-medium rounded-full text-[10px] flex items-center gap-1 border border-[#E0D7C6]">
                        <FileText className="w-2.5 h-2.5" />
                        <span>{lang === 'mr' ? linkedReport.title : (linkedReport.titleEn || linkedReport.title)}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <AdminRowActions
                lang={lang}
                onEdit={() => onEdit(item)}
                onDelete={() => onDelete(item)}
                isDeleting={isDeleting}
                onTogglePublish={() => onTogglePublish(item)}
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
