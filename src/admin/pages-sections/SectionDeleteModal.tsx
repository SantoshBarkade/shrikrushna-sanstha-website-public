import React from 'react';
import { PageSectionItem } from '../../types';
import { AlertCircle, Loader2, Trash2 } from 'lucide-react';

export interface SectionDeleteModalProps {
  lang: 'mr' | 'en';
  sectionToDelete: PageSectionItem | null;
  setSectionToDelete: (sec: PageSectionItem | null) => void;
  isDeleting: boolean;
  onDeleteConfirm: () => void;
}

export const SectionDeleteModal: React.FC<SectionDeleteModalProps> = ({
  lang,
  sectionToDelete,
  setSectionToDelete,
  isDeleting,
  onDeleteConfirm,
}) => {
  if (!sectionToDelete) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={() => {
        if (!isDeleting) setSectionToDelete(null);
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
              {sectionToDelete.titleMr} ({sectionToDelete.sectionKey})
            </span>
            {lang === 'mr'
              ? 'हा आयटम कायमचा हटवला जाईल. तो परत मिळणार नाही.'
              : 'This item will be deleted permanently and cannot be brought back.'}
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2DACB]">
          <button
            onClick={() => setSectionToDelete(null)}
            disabled={isDeleting}
            className="px-4 py-2 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#55635B] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
          </button>
          <button
            onClick={onDeleteConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? (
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
  );
};
