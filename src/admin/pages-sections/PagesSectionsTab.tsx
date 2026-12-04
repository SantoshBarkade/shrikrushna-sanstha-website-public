import React from 'react';
import { usePagesSections } from './usePagesSections';
import { PageMetaCard } from './PageMetaCard';
import { AboutHeroImageCard } from './AboutHeroImageCard';
import { AboutBuildingImageCard } from './AboutBuildingImageCard';
import { SectionCard } from './SectionCard';
import { SectionFormModal } from './SectionFormModal';
import { SectionDeleteModal } from './SectionDeleteModal';
import { BUILTIN_ABOUT_PRESETS } from './pagesPresets';
import { Plus, Layers, Edit3 } from 'lucide-react';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

export interface PagesSectionsTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const PagesSectionsTab: React.FC<PagesSectionsTabProps> = ({ lang, showToast }) => {
  const p = usePagesSections({ lang, showToast });

  const pagesList = [
    { slug: 'about', labelMr: 'संस्थेविषयी पृष्ठ (About Us)', labelEn: 'About Us Page' },
    { slug: 'privacy', labelMr: 'गोपनीयता धोरण (Privacy Policy)', labelEn: 'Privacy Policy Page' },
    { slug: 'work', labelMr: 'कार्यस्तंभ (Work Pillars)', labelEn: 'Work Pillars' },
  ];

  const uncustomizedAboutPresets =
    p.selectedPageSlug === 'about'
      ? BUILTIN_ABOUT_PRESETS.filter(
          (preset) =>
            !(p.state.pageSections || []).some(
              (s) =>
                s.pageSlug === 'about' &&
                (s.sectionKey === preset.key ||
                  (preset.key === 'intro_genesis' && s.sectionKey === 'about_intro') ||
                  (preset.key === 'core_objective' && s.sectionKey === 'about_objectives') ||
                  (preset.key === 'future_roadmap' && s.sectionKey === 'about_future_vision'))
            )
        )
      : [];

  useRegisterWorkspaceDirty('pages', 'sectionsAndMeta', () => {
    if (p.isModalOpen) return true;
    const activePageItem = (p.state.sitePages || []).find(
      (pg) => pg.slug === p.selectedPageSlug
    );
    if (!activePageItem) return false;
    return (
      p.pageTitleMr !== (activePageItem.titleMr || '') ||
      p.pageTitleEn !== (activePageItem.titleEn || '') ||
      p.pageMetaDescMr !== (activePageItem.metaDescriptionMr || '') ||
      p.pageMetaDescEn !== (activePageItem.metaDescriptionEn || '')
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'इतर पृष्ठे / Other Pages' : 'Other Pages'}
            </h2>
            <p className="text-xs sm:text-sm text-[#55635B] mt-1">
              {lang === 'mr'
                ? 'संस्थेच्या संकेतस्थळावरील प्रमुख पृष्ठे (संस्थेविषयी, गोपनीयता धोरण, कार्यस्तंभ इत्यादी) मधील विभाग संपादित करा.'
                : 'Manage and update dynamic bilingual sections for About, Privacy Policy, and Work Pillars pages.'}
            </p>
          </div>

          <button
            onClick={p.openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-[#B58A4A]" />
            <span>{lang === 'mr' ? 'नवीन विभाग जोडा' : 'Add New Section'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F2ECE1]">
          {pagesList.map((pg) => {
            const active = p.selectedPageSlug === pg.slug;
            const count = (p.state.pageSections || []).filter((s) => s.pageSlug === pg.slug).length;

            return (
              <button
                key={pg.slug}
                onClick={() => p.setSelectedPageSlug(pg.slug)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#244A3A] text-white shadow-xs'
                    : 'bg-[#FAF8F3] text-[#3B4540] border border-[#E2DACB] hover:bg-[#F2ECE1]'
                }`}
              >
                <span>{lang === 'mr' ? pg.labelMr : pg.labelEn}</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-[#B58A4A] text-white' : 'bg-[#E2DACB] text-[#244A3A]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <PageMetaCard
        lang={lang}
        isPageMetaOpen={p.isPageMetaOpen}
        setIsPageMetaOpen={p.setIsPageMetaOpen}
        pageTitleMr={p.pageTitleMr}
        setPageTitleMr={p.setPageTitleMr}
        pageTitleError={p.pageMetaTitleError}
        pageTitleEn={p.pageTitleEn}
        setPageTitleEn={p.setPageTitleEn}
        pageMetaDescMr={p.pageMetaDescMr}
        setPageMetaDescMr={p.setPageMetaDescMr}
        pageMetaDescEn={p.pageMetaDescEn}
        setPageMetaDescEn={p.setPageMetaDescEn}
        isSavingPageMeta={p.isSavingPageMeta}
        handleSavePageMeta={p.handleSavePageMeta}
      />

      {p.selectedPageSlug === 'about' && (
        <>
          <AboutHeroImageCard lang={lang} showToast={showToast} />
          <AboutBuildingImageCard lang={lang} showToast={showToast} />
        </>
      )}

      <div className="space-y-4">
        {p.selectedPageSlug === 'about' && uncustomizedAboutPresets.length > 0 && (
          <div className="bg-[#FAF8F3] p-5 sm:p-6 rounded-2xl border border-[#E2DACB] space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-serif font-bold text-[#244A3A]">
                {lang === 'mr'
                  ? 'संस्थेविषयी पृष्ठाचे मूलभूत विभाग (डीफॉल्ट मजकूर सक्रिय)'
                  : 'Built-in About Us Sections (Default Fallbacks Active)'}
              </h3>
              <p className="text-[11px] sm:text-xs text-[#55635B] mt-0.5">
                {lang === 'mr'
                  ? 'हे विभाग सध्या अधिकृत डीफॉल्ट मजकुरासह संकेतस्थळावर थेट सुरू आहेत. त्यांचा मजकूर बदलण्यासाठी "सानुकूलित करा" वर क्लिक करा.'
                  : 'These sections are currently live using canonical defaults. Click "Customize" to create a manageable override.'}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {uncustomizedAboutPresets.map((preset) => (
                <div
                  key={preset.key}
                  className="bg-white p-4 rounded-xl border border-[#D8CEBE] shadow-2xs flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-[#FAF8F3] border border-[#E2DACB] rounded text-[#7A5C32]">
                        key: {preset.key}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {lang === 'mr' ? 'डीफॉल्ट सक्रिय' : 'Default Active'}
                      </span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#244A3A]">
                      {lang === 'mr' ? preset.nameMr : preset.nameEn}
                    </h4>
                    <p className="text-[11px] text-[#55635B] line-clamp-3 leading-relaxed">
                      {lang === 'mr' ? preset.defaultContentMr : preset.defaultContentEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      p.resetForm();
                      p.setFormPageSlug('about');
                      p.setFormSectionKey(preset.key);
                      p.setFormTitleMr(preset.defaultTitleMr);
                      p.setFormTitleEn(preset.defaultTitleEn);
                      p.setFormSubtitleMr(preset.defaultSubtitleMr);
                      p.setFormSubtitleEn(preset.defaultSubtitleEn);
                      p.setFormContentMr(preset.defaultContentMr);
                      p.setFormContentEn(preset.defaultContentEn);
                      p.setFormDisplayOrder(preset.displayOrder);
                      p.setFormIsPublished(true);
                      p.setIsModalOpen(true);
                    }}
                    className="w-full py-2 px-3 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#B58A4A]" />
                    <span>{lang === 'mr' ? 'सानुकूलित करा' : 'Customize'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {p.currentSections.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-[#E2DACB] text-center space-y-3">
            <Layers className="w-10 h-10 text-gray-400 mx-auto" />
            <h3 className="text-base font-serif font-bold text-[#244A3A]">
              {p.selectedPageSlug === 'home'
                ? lang === 'mr'
                  ? 'मुख्यपृष्ठासाठी कोणतेही सानुकूल विभाग जतन केलेले नाहीत.'
                  : 'No custom section overrides saved for Home page.'
                : lang === 'mr'
                ? 'या पृष्ठावर अद्याप कोणतेही विभाग नाहीत.'
                : 'No sections found for this page.'}
            </h3>
            <p className="text-xs text-[#55635B] max-w-md mx-auto">
              {p.selectedPageSlug === 'home'
                ? lang === 'mr'
                  ? 'वरील मूलभूत विभाग डीफॉल्ट मजकुरासह कार्यरत आहेत. नवीन सानुकूल विभाग जोडण्यासाठी वर "+ नवीन विभाग जोडा" वर क्लिक करा.'
                  : 'Built-in sections above are active with defaults. Click "+ Add New Section" to add more custom sections.'
                : lang === 'mr'
                ? 'वर दिलेल्या "+ नवीन विभाग जोडा" बटणावर क्लिक करून या पृष्ठासाठी नवीन विभाग तयार करा.'
                : 'Click "+ Add New Section" above to create dynamic content for this page.'}
            </p>
          </div>
        ) : (
          p.currentSections.map((sec) => (
            <SectionCard
              key={sec.id}
              sec={sec}
              lang={lang}
              isToggling={p.isTogglingPublishId === sec.id}
              onTogglePublish={p.handleTogglePublish}
              onEdit={p.openEditModal}
              onDeleteClick={p.setSectionToDelete}
            />
          ))
        )}
      </div>

      <SectionFormModal
        lang={lang}
        isModalOpen={p.isModalOpen}
        setIsModalOpen={p.setIsModalOpen}
        editingSection={p.editingSection}
        isSaving={p.isSaving}
        handleSaveSection={p.handleSaveSection}
        fieldErrors={p.sectionErrors}
        formPageSlug={p.formPageSlug}
        setFormPageSlug={p.setFormPageSlug}
        formSectionKey={p.formSectionKey}
        setFormSectionKey={p.setFormSectionKey}
        formTitleMr={p.formTitleMr}
        setFormTitleMr={p.setFormTitleMr}
        formTitleEn={p.formTitleEn}
        setFormTitleEn={p.setFormTitleEn}
        formSubtitleMr={p.formSubtitleMr}
        setFormSubtitleMr={p.setFormSubtitleMr}
        formSubtitleEn={p.formSubtitleEn}
        setFormSubtitleEn={p.setFormSubtitleEn}
        formContentMr={p.formContentMr}
        setFormContentMr={p.setFormContentMr}
        formContentEn={p.formContentEn}
        setFormContentEn={p.setFormContentEn}
        formImageUrl={p.formImageUrl}
        setFormImageUrl={p.setFormImageUrl}
        formImageAltMr={p.formImageAltMr}
        setFormImageAltMr={p.setFormImageAltMr}
        formImageAltEn={p.formImageAltEn}
        setFormImageAltEn={p.setFormImageAltEn}
        formDisplayOrder={p.formDisplayOrder}
        setFormDisplayOrder={p.setFormDisplayOrder}
        formIsPublished={p.formIsPublished}
        setFormIsPublished={p.setFormIsPublished}
        isUploadingImage={p.isUploadingImage}
        handleImageUpload={p.handleImageUpload}
        currentSectionsLength={p.currentSections.length}
      />

      <SectionDeleteModal
        lang={lang}
        sectionToDelete={p.sectionToDelete}
        setSectionToDelete={p.setSectionToDelete}
        isDeleting={p.isDeleting}
        onDeleteConfirm={p.handleDeleteConfirm}
      />
    </div>
  );
};
