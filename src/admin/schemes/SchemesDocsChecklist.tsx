import React from 'react';
import { Tag } from 'lucide-react';
import {
  STANDARD_SCHEME_DOCUMENTS,
  hasDocument,
  addDocument,
  removeDocument,
} from '../../utils/schemeUtils';

interface SchemesDocsChecklistProps {
  lang: 'mr' | 'en';
  schemeDocs: string;
  setSchemeDocs: (val: string) => void;
  schemeDocsEn: string;
  setSchemeDocsEn: (val: string) => void;
}

export const SchemesDocsChecklist: React.FC<SchemesDocsChecklistProps> = ({
  lang,
  schemeDocs,
  setSchemeDocs,
  schemeDocsEn,
  setSchemeDocsEn,
}) => {
  return (
    <div className="bg-[#FAF8F3] p-3 sm:p-3.5 rounded-xl border border-[#E2DACB] space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
        <div className="flex items-center gap-2">
          <Tag className="w-3.5 h-3.5 text-[#B58A4A]" />
          <span className="font-bold text-[#244A3A]">
            {lang === 'mr'
              ? 'सामान्य कागदपत्रे त्वरित जोडा (Quick-Add Standard Documents):'
              : 'Quick-Add Standard Documents:'}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-[#E2DACB]/60 text-[#55635B]">
            ADM-17
          </span>
        </div>
        <span className="text-[11px] text-[#78827A]">
          {lang === 'mr'
            ? 'क्लिक करून जोडा किंवा काढा (मराठी व इंग्रजी दोन्हीमध्ये अपडेट होते)'
            : 'Click to add/remove (updates both Marathi & English)'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 sm:gap-2 pt-0.5">
        {STANDARD_SCHEME_DOCUMENTS.map((pill) => {
          const isSelectedMr = hasDocument(schemeDocs, pill.labelMr);
          const isSelectedEn = hasDocument(schemeDocsEn, pill.labelEn);
          const isSelected = isSelectedMr || isSelectedEn;

          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                if (isSelected) {
                  setSchemeDocs(removeDocument(schemeDocs, pill.labelMr));
                  setSchemeDocsEn(removeDocument(schemeDocsEn, pill.labelEn));
                } else {
                  setSchemeDocs(addDocument(schemeDocs, pill.labelMr));
                  setSchemeDocsEn(addDocument(schemeDocsEn, pill.labelEn));
                }
              }}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:ring-offset-1 select-none ${
                isSelected
                  ? 'bg-[#244A3A] text-white shadow-xs border border-[#244A3A]'
                  : 'bg-white hover:bg-[#F2ECE1] text-[#244A3A] border border-[#D8CEBE]'
              }`}
              title={
                isSelected
                  ? (lang === 'mr' ? `${pill.labelMr} हटवा` : `Remove ${pill.labelEn}`)
                  : (lang === 'mr' ? `${pill.labelMr} जोडा` : `Add ${pill.labelEn}`)
              }
            >
              <span className="font-bold text-[11px]">{isSelected ? '✓' : '+'}</span>
              <span>{pill.labelMr}</span>
              <span className={`text-[10px] ${isSelected ? 'text-white/80' : 'text-[#78827A]'}`}>
                ({pill.labelEn})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
