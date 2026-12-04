import React from 'react';
import { PageSectionItem } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface SectionCardProps {
  sec: PageSectionItem;
  lang: 'mr' | 'en';
  isToggling: boolean;
  onTogglePublish: (sec: PageSectionItem) => void;
  onEdit: (sec: PageSectionItem) => void;
  onDeleteClick: (sec: PageSectionItem) => void;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  sec,
  lang,
  isToggling,
  onTogglePublish,
  onEdit,
  onDeleteClick,
}) => {
  return (
    <div
      key={sec.id}
      className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E2DACB] shadow-2xs hover:border-[#244A3A] transition-all space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#FAF8F3] border border-[#E2DACB] text-[#55635B]">
              क्रम: #{sec.displayOrder}
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#FAF8F3] border border-[#E2DACB] text-[#7A5C32]">
              key: {sec.sectionKey}
            </span>
            <StatusBadge
              published={sec.isPublished}
              lang={lang}
              withIcon
              className={
                sec.isPublished
                  ? 'inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800'
                  : 'inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gray-200 text-gray-700'
              }
            />
          </div>

          <h3 className="text-lg font-serif font-bold text-[#244A3A] pt-1">
            {sec.titleMr}
          </h3>
          {sec.titleEn && sec.titleEn !== sec.titleMr && (
            <p className="text-xs font-semibold text-[#55635B] italic">
              {sec.titleEn}
            </p>
          )}
        </div>

        <AdminRowActions
          lang={lang}
          onEdit={() => onEdit(sec)}
          onDelete={() => onDeleteClick(sec)}
          onTogglePublish={() => onTogglePublish(sec)}
          isPublished={sec.isPublished}
          isTogglingPublish={isToggling}
          publishTitle={sec.isPublished ? 'अप्रकाशित करा' : 'प्रकाशित करा'}
          editTitle="संपादित करा"
          deleteTitle="हटवा"
          className="flex items-center gap-2 shrink-0"
          publishButtonClassName="p-2 rounded-xl border border-[#D8CEBE] hover:bg-[#FAF8F3] text-[#55635B] transition-colors cursor-pointer disabled:opacity-50"
          buttonClassName="p-2 rounded-xl bg-[#244A3A] hover:bg-[#183328] text-white transition-colors cursor-pointer"
          deleteButtonClassName="p-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 transition-colors cursor-pointer"
        />
      </div>

      {/* Subtitle preview if present */}
      {(sec.subtitleMr || sec.subtitleEn) && (
        <div className="text-xs text-[#7A5C32] font-semibold">
          <span>{sec.subtitleMr || sec.subtitleEn}</span>
          {sec.subtitleEn && sec.subtitleMr && (
            <span className="text-gray-400 ml-2 font-normal">({sec.subtitleEn})</span>
          )}
        </div>
      )}

      {/* Content snippet */}
      <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#EFE9DC] text-xs text-[#3B4540] leading-relaxed line-clamp-3 whitespace-pre-line">
        {sec.contentMr || sec.contentEn}
      </div>

      {/* Image info if present */}
      {sec.imageUrl && (
        <div className="flex items-center gap-3 pt-1">
          <img
            src={resolveMediaUrl(sec.imageUrl)}
            alt={sec.imageAltMr || sec.imageAltEn || 'Section image'}
            className="w-12 h-12 object-cover rounded-lg border border-[#DED5C4]"
          />
          <div className="text-xs text-[#55635B] truncate">
            <span className="font-semibold block truncate">{sec.imageUrl}</span>
            <span className="text-[11px] text-gray-400">
              Alt: {sec.imageAltMr || sec.imageAltEn || '—'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
