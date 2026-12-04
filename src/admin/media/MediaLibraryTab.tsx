import React from 'react';
import { useMediaLibrary } from './useMediaLibrary';
import { MediaHeader } from './MediaHeader';
import { MediaCard } from './MediaCard';
import { MediaModals } from './MediaModals';
import { ServerUploadLimitsCard } from './ServerUploadLimitsCard';
import { Grid, AlertTriangle, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';

export interface MediaLibraryTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export const MediaLibraryTab: React.FC<MediaLibraryTabProps> = ({
  lang,
  showToast,
}) => {
  const {
    mediaFiles,
    isLoading,
    loadError,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    usageFilter,
    setUsageFilter,
    currentPage,
    setCurrentPage,
    pageSize,
    totalPages,
    paginatedFiles,
    clearFilters,
    copiedId,
    isUploading,
    uploadProgress,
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
    selectedUnusedIds,
    bulkDeleteModal,
    setBulkDeleteModal,
    isBulkDeleting,
    bulkDeleteSummary,
    setBulkDeleteSummary,
    visibleUnusedCount,
    loadMedia,
    handleCopyUrl,
    handleFileUpload,
    openAltEditModal,
    handleSaveAltText,
    handleDeleteClick,
    handleConfirmDelete,
    toggleSelectFile,
    selectAllVisibleUnused,
    clearSelection,
    openBulkDeleteSelected,
    openBulkDeleteAllUnused,
    handleConfirmBulkDelete,
    filteredFiles,
    inUseCount,
    unreferencedCount,
  } = useMediaLibrary({ lang, showToast });

  const selectedSet = new Set(selectedUnusedIds);

  return (
    <div className="space-y-6">
      <MediaHeader
        lang={lang}
        mediaFilesCount={mediaFiles.length}
        inUseCount={inUseCount}
        unreferencedCount={unreferencedCount}
        visibleUnusedCount={visibleUnusedCount}
        selectedUnusedCount={selectedUnusedIds.length}
        isLoading={isLoading}
        loadError={loadError}
        isUploading={isUploading}
        isBulkDeleting={isBulkDeleting}
        uploadProgress={uploadProgress}
        loadMedia={loadMedia}
        handleFileUpload={handleFileUpload}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        usageFilter={usageFilter}
        setUsageFilter={setUsageFilter}
        onSelectAllUnused={selectAllVisibleUnused}
        onClearSelection={clearSelection}
        onDeleteSelectedUnused={openBulkDeleteSelected}
        onDeleteAllUnused={openBulkDeleteAllUnused}
        bulkDeleteSummary={bulkDeleteSummary}
        onDismissSummary={() => setBulkDeleteSummary(null)}
      />

      <ServerUploadLimitsCard lang={lang} />

      {/* Media Files Grid / States */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-label="Loading media files">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-[#E2DACB] overflow-hidden animate-pulse"
            >
              <div className="aspect-16/10 bg-[#EFE9DC]" />
              <div className="p-4 space-y-3">
                <div className="h-3.5 bg-[#EFE9DC] rounded w-3/4" />
                <div className="h-3 bg-[#F5F1E8] rounded w-1/2" />
                <div className="h-7 bg-[#FAF8F3] rounded-lg w-full" />
              </div>
              <div className="px-4 py-3 bg-[#FAF8F3] border-t border-[#EFE9DC] flex justify-between">
                <div className="h-7 bg-[#EFE9DC] rounded-lg w-24" />
                <div className="h-7 bg-[#EFE9DC] rounded-lg w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="bg-white p-8 sm:p-12 rounded-2xl border border-red-200 text-center space-y-4 shadow-2xs"
        >
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-lg mx-auto">
            <h3 className="text-base font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'मीडिया ग्रंथालय लोड करण्यात अडचण आली' : 'Unable to load Media Library'}
            </h3>
            <p className="text-xs sm:text-sm text-[#8F3426] break-words">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={loadMedia}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'पुन्हा प्रयत्न करा (Retry)' : 'Retry'}</span>
          </button>
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="bg-white p-12 sm:p-16 rounded-2xl border border-[#E2DACB] text-center space-y-3">
          <Grid className="w-10 h-10 text-gray-400 mx-auto" />
          <h3 className="text-base font-serif font-bold text-[#244A3A]">
            {mediaFiles.length === 0
              ? lang === 'mr'
                ? 'अद्याप कोणतीही मीडिया फाइल अपलोड केलेली नाही.'
                : 'No media files have been uploaded yet.'
              : lang === 'mr'
              ? 'शोध किंवा फिल्टरनुसार मीडिया फाइल्स आढळल्या नाहीत.'
              : 'No media files match your current search or filters.'}
          </h3>
          <p className="text-xs text-[#55635B]">
            {mediaFiles.length === 0
              ? lang === 'mr'
                ? 'वरील "नवीन फाइल अपलोड करा" बटणावर क्लिक करून प्रतिमा, PDF किंवा MP4 व्हिडिओ जोडा.'
                : 'Use the "Upload New File" button above to upload images, PDFs, or MP4 videos.'
              : lang === 'mr'
              ? 'कृपया शोध किंवा फिल्टर निकष बदलून पहा.'
              : 'Try adjusting or resetting your search and filter criteria.'}
          </p>
          {mediaFiles.length > 0 && (searchQuery || typeFilter !== 'all' || usageFilter !== 'all') && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-[#FAF8F3] hover:bg-[#F2ECE1] border border-[#D8CEBE] text-xs font-semibold text-[#244A3A] rounded-xl transition-colors cursor-pointer"
            >
              {lang === 'mr' ? 'फिल्टर साफ करा' : 'Clear Filters'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedFiles.map((file) => (
              <MediaCard
                key={file.id}
                file={file}
                lang={lang}
                isCopied={copiedId === file.id}
                isSelected={selectedSet.has(file.id)}
                onToggleSelect={toggleSelectFile}
                onCopyUrl={handleCopyUrl}
                onEditAlt={openAltEditModal}
                onDeleteClick={handleDeleteClick}
              />
            ))}
          </div>

          {filteredFiles.length > pageSize && (
            <div className="bg-white px-4 py-3 rounded-2xl border border-[#E2DACB] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#55635B]">
              <span>
                {lang === 'mr'
                  ? `एकूण ${filteredFiles.length} पैकी ${(currentPage - 1) * pageSize + 1}–${Math.min(
                      currentPage * pageSize,
                      filteredFiles.length
                    )} फाइल्स दाखवत आहे`
                  : `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(
                      currentPage * pageSize,
                      filteredFiles.length
                    )} of ${filteredFiles.length} files`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8CEBE] bg-[#FAF8F3] hover:bg-[#F2ECE1] text-[#244A3A] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'मागील' : 'Prev'}</span>
                </button>
                <span className="font-mono px-2 text-[#244A3A] font-bold">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8CEBE] bg-[#FAF8F3] hover:bg-[#F2ECE1] text-[#244A3A] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>{lang === 'mr' ? 'पुढील' : 'Next'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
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
        bulkDeleteModal={bulkDeleteModal}
        setBulkDeleteModal={setBulkDeleteModal}
        isBulkDeleting={isBulkDeleting}
        handleConfirmBulkDelete={handleConfirmBulkDelete}
      />
    </div>
  );
};
