import React from 'react';
import { OfficialItem } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';
import { getOfficialInitials } from '../../utils/officialUtils';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface OfficialsListProps {
  lang: 'mr' | 'en';
  officials: OfficialItem[];
  onEdit: (off: OfficialItem) => void;
  onDelete: (off: OfficialItem) => void;
  onTogglePublish: (off: OfficialItem) => void;
  isDeletingId: string | null;
  isTogglingPublishId: string | null;
}

export const OfficialsList: React.FC<OfficialsListProps> = ({
  lang,
  officials,
  onEdit,
  onDelete,
  onTogglePublish,
  isDeletingId,
  isTogglingPublishId,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-serif font-bold text-[#244A3A]">
          {lang === 'mr'
            ? `सध्याचे पदाधिकारी (${officials.length})`
            : `Current Officials (${officials.length})`}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {officials.map((off) => {
          const isDeleting = isDeletingId === off.id;
          const isToggling = isTogglingPublishId === off.id;
          const isPub = off.published !== false;

          return (
            <div
              key={off.id}
              className={`p-3.5 sm:p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isPub
                  ? 'bg-[#FAF8F3] border-[#E2DACB]'
                  : 'bg-amber-50/40 border-amber-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {off.imageUrl ? (
                  <img
                    src={resolveMediaUrl(off.imageUrl)}
                    alt={off.name}
                    className="w-14 h-14 rounded-xl object-cover border border-[#D8CEBE] shrink-0"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-[#244A3A] text-white border border-[#D8CEBE] flex items-center justify-center shrink-0 font-serif font-bold text-sm">
                    {getOfficialInitials(off.name, off.nameEn)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-serif font-bold text-sm text-[#244A3A] truncate">
                      {lang === 'mr' ? off.name : off.nameEn || off.name}
                    </h4>
                    <StatusBadge
                      published={isPub}
                      lang={lang}
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 ${
                        isPub
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#B58A4A] block truncate">
                    {lang === 'mr' ? off.role : off.roleEn || off.role}
                  </span>
                  {off.phone && (
                    <a
                      href={`tel:${off.phone.replace(/[^\d+]/g, '')}`}
                      className="text-[11px] text-[#55635B] hover:text-[#244A3A] hover:underline inline-flex items-center gap-1 truncate font-medium"
                      title={lang === 'mr' ? 'कॉल करा' : 'Call'}
                    >
                      <span>📞</span>
                      <span>{off.phone}</span>
                    </a>
                  )}
                  {off.displayOrder !== undefined && (
                    <span className="text-[10px] text-gray-500 font-mono">
                      {lang === 'mr' ? `क्रम: ${off.displayOrder}` : `Order: ${off.displayOrder}`}
                    </span>
                  )}
                </div>
              </div>

              <AdminRowActions
                lang={lang}
                onEdit={() => onEdit(off)}
                onDelete={() => onDelete(off)}
                isDeleting={isDeleting}
                onTogglePublish={() => onTogglePublish(off)}
                isPublished={isPub}
                isTogglingPublish={isToggling}
                buttonClassName="p-2 text-[#244A3A] hover:bg-white rounded-lg border border-transparent hover:border-[#D8CEBE] cursor-pointer disabled:opacity-40"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
