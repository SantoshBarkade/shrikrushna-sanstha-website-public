import React from 'react';
import { BUILTIN_HOME_PRESETS, BUILTIN_ABOUT_PRESETS } from './pagesPresets';

export interface SectionPresetPickerProps {
  lang: 'mr' | 'en';
  formPageSlug: string;
  editingSection: any;
  formSectionKey: string;
  onSelectPreset: (preset: {
    key: string;
    titleMr: string;
    titleEn: string;
    subtitleMr: string;
    subtitleEn: string;
    contentMr: string;
    contentEn: string;
    order: number;
  }) => void;
  onCustomSection: () => void;
}

export const SectionPresetPicker: React.FC<SectionPresetPickerProps> = ({
  lang,
  formPageSlug,
  editingSection,
  formSectionKey,
  onSelectPreset,
  onCustomSection,
}) => {
  if (editingSection) return null;

  if (formPageSlug === 'home') {
    return (
      <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] space-y-2">
        <span className="text-xs font-bold text-[#244A3A] block">
          {lang === 'mr' ? 'जलद प्रीसेट निवडा (Quick Home Presets):' : 'Select a Quick Preset:'}
        </span>
        <div className="flex flex-wrap gap-2">
          {BUILTIN_HOME_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() =>
                onSelectPreset({
                  key: p.key,
                  titleMr: p.defaultTitleMr,
                  titleEn: p.defaultTitleEn,
                  subtitleMr: p.defaultSubtitleMr,
                  subtitleEn: p.defaultSubtitleEn,
                  contentMr: p.defaultContentMr,
                  contentEn: p.defaultContentEn,
                  order: p.displayOrder,
                })
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${
                formSectionKey === p.key
                  ? 'bg-[#244A3A] text-white border-[#244A3A]'
                  : 'bg-white text-[#244A3A] border-[#D8CEBE] hover:border-[#244A3A]'
              }`}
            >
              {lang === 'mr' ? p.nameMr : p.nameEn}
            </button>
          ))}
          <button
            type="button"
            onClick={onCustomSection}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border bg-white text-[#55635B] border-[#D8CEBE] hover:border-[#244A3A]"
          >
            {lang === 'mr' ? '+ नवीन सानुकूल विभाग' : '+ New Custom Section'}
          </button>
        </div>
      </div>
    );
  }

  if (formPageSlug === 'about') {
    return (
      <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] space-y-2">
        <span className="text-xs font-bold text-[#244A3A] block">
          {lang === 'mr' ? 'जलद प्रीसेट निवडा (Quick About Presets):' : 'Select a Quick Preset:'}
        </span>
        <div className="flex flex-wrap gap-2">
          {BUILTIN_ABOUT_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() =>
                onSelectPreset({
                  key: p.key,
                  titleMr: p.defaultTitleMr,
                  titleEn: p.defaultTitleEn,
                  subtitleMr: p.defaultSubtitleMr,
                  subtitleEn: p.defaultSubtitleEn,
                  contentMr: p.defaultContentMr,
                  contentEn: p.defaultContentEn,
                  order: p.displayOrder,
                })
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${
                formSectionKey === p.key
                  ? 'bg-[#244A3A] text-white border-[#244A3A]'
                  : 'bg-white text-[#244A3A] border-[#D8CEBE] hover:border-[#244A3A]'
              }`}
            >
              {lang === 'mr' ? p.nameMr : p.nameEn}
            </button>
          ))}
          <button
            type="button"
            onClick={onCustomSection}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border border-dashed border-[#244A3A] text-[#244A3A] hover:bg-[#FAF8F3]"
          >
            + {lang === 'mr' ? 'नवीन सानुकूल विभाग' : 'New Custom Section'}
          </button>
        </div>
      </div>
    );
  }

  return null;
};
