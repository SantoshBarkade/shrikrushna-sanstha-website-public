import React from 'react';
import { Loader2, Plus } from 'lucide-react';
import { GalleryAlbumItem, CategoryKey } from '../../types';
import { CATEGORIES } from '../shared/categories';
import { getCategoryLabel } from '../../utils/i18n';
import { GalleryStagedUploads } from './GalleryStagedUploads';
import { GalleryPhotosHandle } from './useGalleryPhotos';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { InlineFieldError } from '../shared/InlineFieldError';

interface GalleryPhotoFormProps {
  lang: 'mr' | 'en';
  photos: GalleryPhotosHandle;
  albumsList: GalleryAlbumItem[];
}

export const GalleryPhotoForm: React.FC<GalleryPhotoFormProps> = ({
  lang,
  photos,
  albumsList,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
            {photos.editingPhotoId
              ? lang === 'mr'
                ? 'छायाचित्र संपादित करा (Edit Photo)'
                : 'Edit Photo'
              : lang === 'mr'
              ? 'नवीन छायाचित्रे जोडा (Add Photos)'
              : 'Add Photos'}
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            {lang === 'mr'
              ? 'फोटो थेट सर्व्हर डिस्कवर अपलोड होतात आणि कायमस्वरूपी पाथ MySQL मध्ये सुरक्षित राहतात.'
              : 'Photos are stored permanently on the server disk and indexed in MySQL.'}
          </p>
        </div>
        {photos.editingPhotoId && (
          <button
            type="button"
            onClick={photos.resetPhotoForm}
            className="text-xs font-semibold text-[#8F3426] underline cursor-pointer"
          >
            {lang === 'mr' ? 'रद्द करा' : 'Cancel Edit'}
          </button>
        )}
      </div>

      <form noValidate onSubmit={photos.handleSavePhoto} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Target Album Selection */}
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'अल्बम निवडा (Target Album)' : 'Target Album'}
            </label>
            <select
              value={photos.photoAlbumId}
              onChange={(e) => photos.setPhotoAlbumId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl font-medium"
            >
              <option value="">
                {lang === 'mr'
                  ? '-- कोणताही अल्बम नाही (General) --'
                  : '-- General Gallery (No Album) --'}
              </option>
              {albumsList.map((alb) => (
                <option key={alb.id} value={alb.id}>
                  {lang === 'mr' ? alb.title : alb.titleEn || alb.title} ({alb.displayMode})
                </option>
              ))}
            </select>
          </div>

          {/* Photo Title Marathi */}
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'छायाचित्र नाव (मराठी) *' : 'Photo Title (Marathi) *'}
            </label>
            <input
              type="text"
              value={photos.photoTitle}
              aria-invalid={Boolean(photos.photoErrors?.title)}
              onChange={(e) => photos.setPhotoTitle(e.target.value)}
              placeholder={lang === 'mr' ? 'उदा. वृक्षारोपण मोहीम' : 'Enter photo title'}
              className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl ${
                photos.photoErrors?.title ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
              }`}
            />
            <InlineFieldError message={photos.photoErrors?.title} />
          </div>

          {/* Photo Title English */}
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'छायाचित्र नाव (English)' : 'Photo Title (English)'}
            </label>
            <input
              type="text"
              value={photos.photoTitleEn}
              onChange={(e) => photos.setPhotoTitleEn(e.target.value)}
              placeholder="e.g. Tree Plantation Drive"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
            />
            <EnglishOptionalHelp />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'विभाग (Category)' : 'Category'}
            </label>
            <select
              value={photos.photoCategory}
              onChange={(e) => photos.setPhotoCategory(e.target.value as CategoryKey)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getCategoryLabel(cat, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'संक्षिप्त वर्णन (Caption Marathi)' : 'Caption (Marathi)'}
            </label>
            <input
              type="text"
              value={photos.photoCaption}
              onChange={(e) => photos.setPhotoCaption(e.target.value)}
              placeholder="उदा. मान्यवरांच्या हस्ते वृक्षारोपण..."
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'वर्णन (Caption English)' : 'Caption (English)'}
            </label>
            <input
              type="text"
              value={photos.photoCaptionEn}
              onChange={(e) => photos.setPhotoCaptionEn(e.target.value)}
              placeholder="Short caption in English..."
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
            />
            <EnglishOptionalHelp />
          </div>
        </div>

        {/* Multi-Photo Server Upload Area */}
        <GalleryStagedUploads
          lang={lang}
          editingPhotoId={photos.editingPhotoId}
          photoUrl={photos.photoUrl}
          setPhotoUrl={photos.setPhotoUrl}
          photoUrlError={photos.photoErrors?.photoUrl}
          isUploadingGallery={photos.isUploadingGallery}
          galleryUploadProgress={photos.galleryUploadProgress}
          galleryUploadError={photos.galleryUploadError}
          uploadStatusText={photos.uploadStatusText}
          onCancelUpload={photos.cancelGalleryUpload}
          stagedUploads={photos.stagedUploads}
          setStagedUploads={photos.setStagedUploads}
          handleMultiPhotoFileSelect={photos.handleMultiPhotoFileSelect}
          queueItems={photos.galleryQueueItems}
          onRetryQueueItem={photos.handleRetryGalleryQueueItem}
          onRetryAllFailedQueue={photos.handleRetryAllFailedGalleryQueue}
          onClearDoneQueue={() => photos.setGalleryQueueItems((prev) => prev.filter((i) => i.status !== 'done'))}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-5">


            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#244A3A] cursor-pointer">
              <input
                type="checkbox"
                checked={photos.photoPublished}
                onChange={(e) => photos.setPhotoPublished(e.target.checked)}
                className="rounded text-[#244A3A]"
              />
              <span>{lang === 'mr' ? 'प्रकाशित (Published)' : 'Published'}</span>
            </label>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-stone-600">
                <span>{lang === 'mr' ? 'क्रम:' : 'Order:'}</span>
                <input
                  type="number"
                  min="0"
                  value={photos.photoDisplayOrder}
                  aria-invalid={Boolean(photos.photoErrors?.displayOrder)}
                  onChange={(e) => photos.setPhotoDisplayOrder(Number(e.target.value) || 0)}
                  className={`w-16 px-2 py-1 text-xs bg-[#FAF8F3] border rounded-lg ${
                    photos.photoErrors?.displayOrder ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
                  }`}
                />
              </div>
              <InlineFieldError message={photos.photoErrors?.displayOrder} />
            </div>
          </div>

          <button
            type="submit"
            disabled={photos.isSavingPhoto}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {photos.isSavingPhoto ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
            ) : (
              <Plus className="w-4 h-4 text-[#B58A4A]" />
            )}
            <span>
              {photos.editingPhotoId
                ? lang === 'mr'
                  ? 'जतन करा'
                  : 'Save'
                : photos.stagedUploads.length > 1
                ? lang === 'mr'
                  ? `${photos.stagedUploads.length} छायाचित्रे जतन करा`
                  : `Save ${photos.stagedUploads.length} Photos`
                : lang === 'mr'
                ? 'जतन करा'
                : 'Save'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
