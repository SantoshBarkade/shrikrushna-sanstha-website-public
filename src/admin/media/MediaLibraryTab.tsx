import React from 'react';
import { useMediaLibrary } from './useMediaLibrary';
import { MediaHeader } from './MediaHeader';
import { MediaCard } from './MediaCard';
import { MediaModals } from './MediaModals';
import { ServerUploadLimitsCard } from './ServerUploadLimitsCard';
import { Loader2, Grid } from 'lucide-react';

export interface MediaLibraryTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const MediaLibraryTab: React.FC<MediaLibraryTabProps> = ({
  lang,
  showToast,
}) => {
  const {
    mediaFiles,
    isLoading,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    usageFilter,
    setUsageFilter,
    copiedId,
    isUploading,
    editingMedia,
    setEditingMedia,
    altTextMr,
    setAltTextMr,
    altTextEn,
    setAltTextEn,
    isSavingAlt,
    mediaToDelete,
    setMediaToDelete,
    isDeleting,
    inUseBlockedMedia,
    setInUseBlockedMedia,
    loadMedia,
    handleCopyUrl,
    handleFileUpload,
    openAltEditModal,
    handleSaveAltText,
    handleDeleteClick,
    handleConfirmDelete,
    filteredFiles,
    inUseCount,
    unreferencedCount,
  } = useMediaLibrary({ lang, showToast });

  return (
    <div className="space-y-6">
      <MediaHeader
        lang={lang}
        mediaFilesCount={mediaFiles.length}
        inUseCount={inUseCount}
        unreferencedCount={unreferencedCount}
        isLoading={isLoading}
        isUploading={isUploading}
        loadMedia={loadMedia}
        handleFileUpload={handleFileUpload}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        usageFilter={usageFilter}
        setUsageFilter={setUsageFilter}
      />

      <ServerUploadLimitsCard lang={lang} />

      {/* Media Files Grid */}
      {isLoading ? (
        <div className="bg-white p-16 rounded-2xl border border-[#E2DACB] text-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#B58A4A] animate-spin mx-auto" />
          <p className="text-xs text-[#55635B]">
            {lang === 'mr' ? 'मीडिया फाइल्स लोड होत आहेत...' : 'Loading media inventory...'}
          </p>
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="bg-white p-16 rounded-2xl border border-[#E2DACB] text-center space-y-3">
          <Grid className="w-10 h-10 text-gray-400 mx-auto" />
          <h3 className="text-base font-serif font-bold text-[#244A3A]">
            {lang === 'mr' ? 'कोणतीही मीडिया फाइल सापडली नाही.' : 'No media files match your criteria.'}
          </h3>
          <p className="text-xs text-[#55635B]">
            {lang === 'mr' ? 'कृपया शोध निकष बदला किंवा नवीन फाइल अपलोड करा.' : 'Try adjusting your filters or upload a new file.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFiles.map((file) => (
            <MediaCard
              key={file.id}
              file={file}
              lang={lang}
              isCopied={copiedId === file.id}
              onCopyUrl={handleCopyUrl}
              onEditAlt={openAltEditModal}
              onDeleteClick={handleDeleteClick}
            />
          ))}
        </div>
      )}

      <MediaModals
        lang={lang}
        editingMedia={editingMedia}
        setEditingMedia={setEditingMedia}
        altTextMr={altTextMr}
        setAltTextMr={setAltTextMr}
        altTextEn={altTextEn}
        setAltTextEn={setAltTextEn}
        isSavingAlt={isSavingAlt}
        handleSaveAltText={handleSaveAltText}
        inUseBlockedMedia={inUseBlockedMedia}
        setInUseBlockedMedia={setInUseBlockedMedia}
        mediaToDelete={mediaToDelete}
        setMediaToDelete={setMediaToDelete}
        isDeleting={isDeleting}
        handleConfirmDelete={handleConfirmDelete}
      />
    </div>
  );
};
