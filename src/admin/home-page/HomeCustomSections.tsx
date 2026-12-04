import React, { useState, useMemo } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { PageSectionItem } from '../../types';
import { HomeCustomSectionModal } from './HomeCustomSectionModal';
import { ChevronUp, ChevronDown, Plus, Edit3, Trash2 } from 'lucide-react';
import { useConfirm } from '../shared/useConfirm';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validateRequiredText,
} from '../../utils/adminValidation';

export interface HomeCustomSectionsProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const HomeCustomSections: React.FC<HomeCustomSectionsProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
}) => {
  const { confirmDelete } = useConfirm();
  const { state, addPageSection, updatePageSection, deletePageSection } = useSanstha();

  const customSections = useMemo(
    () =>
      (state.pageSections || [])
        .filter(
          (s) =>
            s.pageSlug === 'home' &&
            !['hero', 'identity', 'about_sanstha', 'mission', 'join_cta', 'cta'].includes(
              s.sectionKey
            )
        )
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.pageSections]
  );

  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [editingCustomSection, setEditingCustomSection] = useState<PageSectionItem | null>(null);
  const [customKey, setCustomKey] = useState('');
  const [customTitleMr, setCustomTitleMr] = useState('');
  const [customTitleEn, setCustomTitleEn] = useState('');
  const [customSubtitleMr, setCustomSubtitleMr] = useState('');
  const [customSubtitleEn, setCustomSubtitleEn] = useState('');
  const [customContentMr, setCustomContentMr] = useState('');
  const [customContentEn, setCustomContentEn] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [customOrder, setCustomOrder] = useState(40);
  const [customPublished, setCustomPublished] = useState(true);
  const [isSavingCustom, setIsSavingCustom] = useState(false);
  const [isDeletingCustomId, setIsDeletingCustomId] = useState<number | null>(null);
  const [customErrors, setCustomErrors] = useState<
    FieldErrorMap<'titleMr' | 'contentMr' | 'imageUrl' | 'order'>
  >({});

  const handleOpenAddCustomModal = () => {
    setEditingCustomSection(null);
    setCustomKey(`section_${Date.now().toString(36)}`);
    setCustomTitleMr('');
    setCustomTitleEn('');
    setCustomSubtitleMr('');
    setCustomSubtitleEn('');
    setCustomContentMr('');
    setCustomContentEn('');
    setCustomImageUrl('');
    setCustomOrder(40);
    setCustomPublished(true);
    setCustomErrors({});
    setIsCustomModalOpen(true);
  };

  const handleOpenEditCustomModal = (sec: PageSectionItem) => {
    setEditingCustomSection(sec);
    setCustomKey(sec.sectionKey);
    setCustomTitleMr(sec.titleMr || '');
    setCustomTitleEn(sec.titleEn || '');
    setCustomSubtitleMr(sec.subtitleMr || '');
    setCustomSubtitleEn(sec.subtitleEn || '');
    setCustomContentMr(sec.contentMr || '');
    setCustomContentEn(sec.contentEn || '');
    setCustomImageUrl(sec.imageUrl || '');
    setCustomOrder(sec.displayOrder || 0);
    setCustomPublished(sec.isPublished);
    setCustomErrors({});
    setIsCustomModalOpen(true);
  };

  const handleSaveCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrorMap<'titleMr' | 'contentMr' | 'imageUrl' | 'order'> = {
      titleMr: validateRequiredText(customTitleMr, lang, 'शीर्षक (मराठी)', 'Title (Marathi)', 255) || undefined,
      contentMr: validateRequiredText(customContentMr, lang, 'मजकूर (मराठी)', 'Content (Marathi)') || undefined,
      imageUrl: validateImageSourceUrl(customImageUrl, lang, { required: false, maxLength: 500 }) || undefined,
      order: validateNonNegativeInt(customOrder, lang, 'क्रमवारी क्रमांक', 'Display Order') || undefined,
    };
    setCustomErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr);
      return;
    }

    setIsSavingCustom(true);
    try {
      if (editingCustomSection) {
        const res = await updatePageSection(editingCustomSection.id, {
          titleMr: customTitleMr.trim(),
          titleEn: customTitleEn.trim(),
          subtitleMr: customSubtitleMr.trim(),
          subtitleEn: customSubtitleEn.trim(),
          contentMr: customContentMr.trim(),
          contentEn: customContentEn.trim(),
          imageUrl: customImageUrl.trim(),
          displayOrder: customOrder,
          isPublished: customPublished,
        });
        if (!res.success) {
          showToast(res.error || (lang === 'mr' ? 'त्रुटी आली.' : 'Failed to update section.'));
          return;
        }
        showToast(lang === 'mr' ? 'विभाग अद्ययावत केला!' : 'Custom section updated!');
      } else {
        const res = await addPageSection({
          pageSlug: 'home',
          sectionKey: customKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
          titleMr: customTitleMr.trim(),
          titleEn: customTitleEn.trim(),
          subtitleMr: customSubtitleMr.trim(),
          subtitleEn: customSubtitleEn.trim(),
          contentMr: customContentMr.trim(),
          contentEn: customContentEn.trim(),
          imageUrl: customImageUrl.trim() || undefined,
          displayOrder: customOrder,
          isPublished: customPublished,
        });
        if (!res.success) {
          showToast(res.error || (lang === 'mr' ? 'त्रुटी आली.' : 'Failed to save section.'));
          return;
        }
        showToast(lang === 'mr' ? 'नवीन विभाग जोडला!' : 'New section added to homepage!');
      }
      setIsCustomModalOpen(false);
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'त्रुटी आली.' : 'Failed to save section.'));
    } finally {
      setIsSavingCustom(false);
    }
  };

  const handleDeleteCustomSection = async (id: number) => {
    const section = (state.pageSections || []).find((s) => s.id === id);
    const itemTitle = section ? (lang === 'mr' ? section.titleMr : (section.titleEn || section.titleMr)) : undefined;
    const ok = await confirmDelete(itemTitle, lang);
    if (!ok) return;
    setIsDeletingCustomId(id);
    try {
      const res = await deletePageSection(id);
      if (res.success) {
        showToast(lang === 'mr' ? 'विभाग काढून टाकला.' : 'Section deleted.');
      } else {
        showToast(res.error || (lang === 'mr' ? 'त्रुटी आली.' : 'Failed to delete section.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error.'));
    } finally {
      setIsDeletingCustomId(null);
    }
  };

  useRegisterWorkspaceDirty('homepage', 'customSectionsModal', () => isCustomModalOpen);

  return (
    <>
      <div
        id="home-section-custom"
        className="bg-white rounded-2xl border border-[#E2DACB] shadow-sm overflow-hidden"
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="w-full text-left p-5 sm:p-6 bg-[#FAF8F3] border-b border-[#E2DACB] flex items-center justify-between cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#244A3A]"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#244A3A] text-white flex items-center justify-center font-bold">
              ८
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-serif font-bold text-[#244A3A]">
                  {lang === 'mr' ? 'अतिरिक्त मुख्यपृष्ठ विभाग (Custom Sections)' : 'Additional Custom Sections'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#244A3A]/10 text-[#244A3A]">
                  {customSections.length}
                </span>
              </div>
              <p className="text-xs text-[#55635B] mt-0.5">
                {lang === 'mr'
                  ? 'मुख्यपृष्ठावर आवश्यकतेनुसार नवीन सानुकूल विभाग तयार करा व क्रमवारी लावा.'
                  : 'Create custom content blocks and display them in specified order on the homepage.'}
              </p>
            </div>
          </div>
          <div className="text-slate-400">
            {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </div>
        </button>

        {isOpen && (
          <div className="p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {lang === 'mr' ? 'उपलब्ध अतिरिक्त विभाग' : 'Configured Custom Sections'}
              </span>
              <button
                type="button"
                onClick={handleOpenAddCustomModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5 text-[#B58A4A]" />
                <span>{lang === 'mr' ? 'नवीन विभाग जोडा' : 'Add Section'}</span>
              </button>
            </div>

            {customSections.length === 0 ? (
              <div className="p-8 text-center bg-[#FAF8F3] rounded-xl border border-dashed border-[#D8CEBE] text-slate-500 text-xs">
                {lang === 'mr'
                  ? 'सध्या कोणतेही अतिरिक्त सानुकूल विभाग नाहीत. मुख्यपृष्ठावर विशेष संदेश किंवा ब्लॉक जोडण्यासाठी वरील बटण दाबा.'
                  : 'No additional custom sections yet. Click "Add Section" to create one.'}
              </div>
            ) : (
              <div className="space-y-3">
                {customSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DACB] flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#244A3A]">{sec.titleMr}</span>
                        <span className="text-xs text-slate-400">({sec.titleEn})</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-slate-500 border border-slate-200">
                          {sec.sectionKey}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-1 mt-1">{sec.contentMr}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditCustomModal(sec)}
                        className="p-2 text-slate-600 hover:text-[#244A3A] hover:bg-white rounded-lg transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isDeletingCustomId === sec.id}
                        onClick={() => handleDeleteCustomSection(sec.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <HomeCustomSectionModal
        lang={lang}
        isCustomModalOpen={isCustomModalOpen}
        setIsCustomModalOpen={setIsCustomModalOpen}
        editingCustomSection={editingCustomSection}
        customTitleMr={customTitleMr}
        setCustomTitleMr={setCustomTitleMr}
        customTitleEn={customTitleEn}
        setCustomTitleEn={setCustomTitleEn}
        customSubtitleMr={customSubtitleMr}
        setCustomSubtitleMr={setCustomSubtitleMr}
        customSubtitleEn={customSubtitleEn}
        setCustomSubtitleEn={setCustomSubtitleEn}
        customContentMr={customContentMr}
        setCustomContentMr={setCustomContentMr}
        customContentEn={customContentEn}
        setCustomContentEn={setCustomContentEn}
        customOrder={customOrder}
        setCustomOrder={setCustomOrder}
        customPublished={customPublished}
        setCustomPublished={setCustomPublished}
        isSavingCustom={isSavingCustom}
        handleSaveCustomSection={handleSaveCustomSection}
        fieldErrors={customErrors}
      />
    </>
  );
};
