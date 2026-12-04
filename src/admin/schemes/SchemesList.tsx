import React from 'react';
import { Landmark, ExternalLink } from 'lucide-react';
import { GovernmentSchemeItem } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface SchemesListProps {
  lang: 'mr' | 'en';
  schemes: GovernmentSchemeItem[];
  isTogglingPublishSchemeId: string | null;
  isDeletingSchemeId: string | null;
  onTogglePublish: (scheme: GovernmentSchemeItem) => void;
  onEdit: (scheme: GovernmentSchemeItem) => void;
  onDelete: (scheme: GovernmentSchemeItem) => void;
}

export const SchemesList: React.FC<SchemesListProps> = ({
  lang,
  schemes,
  isTogglingPublishSchemeId,
  isDeletingSchemeId,
  onTogglePublish,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-3">
      <h3 className="text-base font-serif font-bold text-[#244A3A] flex items-center gap-2">
        <Landmark className="w-4 h-4 text-[#B58A4A]" />
        <span>
          {lang === 'mr'
            ? `शासकीय योजना यादी (${schemes.length})`
            : `Government Schemes List (${schemes.length})`}
        </span>
      </h3>
      {schemes.length === 0 ? (
        <p className="text-xs text-[#55635B] py-4 text-center">
          {lang === 'mr' ? 'कोणतीही शासकीय योजना उपलब्ध नाही.' : 'No government schemes found.'}
        </p>
      ) : (
        schemes.map((s) => {
          const isPublished = s.published !== false;
          const isToggling = isTogglingPublishSchemeId === s.id;
          const isDeleting = isDeletingSchemeId === s.id;

          return (
            <div
              key={s.id}
              className="p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {s.coverImageUrl && (
                  <img
                    src={resolveMediaUrl(s.coverImageUrl)}
                    alt={s.title}
                    className="w-16 h-12 object-cover rounded-lg border border-[#D8CEBE] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-serif font-bold text-sm text-[#244A3A] truncate">
                      {lang === 'mr' ? s.title : (s.titleEn || s.title)}
                    </h4>
                    <StatusBadge published={isPublished} lang={lang} />
                    {s.featured && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF0E1] text-[#B58A4A] border border-[#E9D6BE]">
                        {lang === 'mr' ? 'मुख्य पृष्ठावर' : 'Featured'}
                      </span>
                    )}
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#E2DACB]/60 text-[#55635B]"
                      title={lang === 'mr' ? 'क्रम' : 'Display Order'}
                    >
                      #{s.displayOrder || 0}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#55635B] mt-0.5 flex-wrap">
                    {s.department && (
                      <span>{lang === 'mr' ? s.department : (s.departmentEn || s.department)}</span>
                    )}
                    {s.beneficiaryCategory && (
                      <>
                        <span>•</span>
                        <span>{lang === 'mr' ? s.beneficiaryCategory : (s.beneficiaryCategoryEn || s.beneficiaryCategory)}</span>
                      </>
                    )}
                    {s.officialPortalUrl && (
                      <>
                        <span>•</span>
                        <a
                          href={s.officialPortalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#244A3A] hover:underline"
                        >
                          <span>{lang === 'mr' ? 'अधिकृत पोर्टल' : 'Official Portal'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <AdminRowActions
                lang={lang}
                onEdit={() => onEdit(s)}
                onDelete={() => onDelete(s)}
                isDeleting={isDeleting}
                onTogglePublish={() => onTogglePublish(s)}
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
