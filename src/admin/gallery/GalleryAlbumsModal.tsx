import React from 'react';
import { FolderPlus, X, Grid, Sliders, Upload, Loader2 } from 'lucide-react';
import { CategoryKey } from '../../types';
import { CATEGORIES } from '../shared/categories';
import { getCategoryLabel } from '../../utils/i18n';
import { GalleryAlbumsHandle } from './useGalleryAlbums';
import { AdminFormActions } from '../shared/AdminFormActions';
import { BilingualTextField, EnglishOptionalHelp } from '../shared/BilingualTextField';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { InlineFieldError } from '../shared/InlineFieldError';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface GalleryAlbumsModalProps {
  albums: GalleryAlbumsHandle;
  lang: 'mr' | 'en';
}

export const GalleryAlbumsModal: React.FC<GalleryAlbumsModalProps> = ({ albums, lang }) => {
  if (!albums.showAlbumModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 border border-[#E2DACB] shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#E2DACB]">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="w-5 h-5 text-[#244A3A]" />
            <h3 className="text-lg font-serif font-bold text-[#244A3A]">
              {albums.editingAlbumId
                ? lang === 'mr'
                  ? 'अल्बम संपादित करा (Edit Album)'
                  : 'Edit Album'
                : lang === 'mr'
                ? 'नवीन अल्बम तयार करा (Create Album)'
                : 'Create New Album'}
            </h3>
          </div>
          <button
            type="button"
            onClick={albums.handleCloseAlbumModal}
            className="p-1 text-stone-500 hover:text-stone-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={albums.handleSaveAlbum} className="space-y-4">
          <BilingualTextField
            labelMr={lang === 'mr' ? 'अल्बम नाव (मराठी) *' : 'Album Title (Marathi) *'}
            labelEn={lang === 'mr' ? 'अल्बम नाव (English)' : 'Album Title (English)'}
            valueMr={albums.albumTitle}
            onChangeMr={albums.setAlbumTitle}
            valueEn={albums.albumTitleEn}
            onChangeEn={albums.setAlbumTitleEn}
            placeholderMr="उदा. शिक्षण व बाल विकास"
            placeholderEn="e.g. Education & Child Development"
            errorMr={albums.albumErrors?.title}
            requiredMr
            inputClassName="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'वर्गवारी (Category)' : 'Category'}
              </label>
              <select
                value={albums.albumCategory}
                onChange={(e) => albums.setAlbumCategory(e.target.value as CategoryKey)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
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
                {lang === 'mr' ? 'तारीख (Event Date)' : 'Event Date'}
              </label>
              <input
                type="date"
                value={albums.albumEventDate}
                aria-invalid={Boolean(albums.albumErrors?.eventDate)}
                onChange={(e) => albums.setAlbumEventDate(e.target.value)}
                className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl ${
                  albums.albumErrors?.eventDate ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
                }`}
              />
              <InlineFieldError message={albums.albumErrors?.eventDate} />
            </div>
          </div>

          {/* Display Mode Selection: Grid vs Carousel */}
          <div className="p-3.5 bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl space-y-2">
            <label className="block text-xs font-bold text-[#244A3A]">
              {lang === 'mr'
                ? 'वेबसाइटवर अल्बमचा डिस्प्ले प्रकार (Display Mode) *'
                : 'Album Display Mode on Public Website *'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                  albums.albumDisplayMode === 'grid'
                    ? 'bg-white border-[#244A3A] ring-2 ring-[#244A3A]/20'
                    : 'bg-transparent border-[#D8CEBE] hover:bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="albumDisplayMode"
                  value="grid"
                  checked={albums.albumDisplayMode === 'grid'}
                  onChange={() => albums.setAlbumDisplayMode('grid')}
                  className="text-[#244A3A]"
                />
                <div className="flex items-center gap-2 text-xs font-bold text-[#244A3A]">
                  <Grid className="w-4 h-4 text-[#B58A4A]" />
                  <span>{lang === 'mr' ? 'ग्रिड मांडणी (Grid View)' : 'Grid View (Columns)'}</span>
                </div>
              </label>

              <label
                className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                  albums.albumDisplayMode === 'carousel'
                    ? 'bg-white border-[#244A3A] ring-2 ring-[#244A3A]/20'
                    : 'bg-transparent border-[#D8CEBE] hover:bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="albumDisplayMode"
                  value="carousel"
                  checked={albums.albumDisplayMode === 'carousel'}
                  onChange={() => albums.setAlbumDisplayMode('carousel')}
                  className="text-[#244A3A]"
                />
                <div className="flex items-center gap-2 text-xs font-bold text-[#244A3A]">
                  <Sliders className="w-4 h-4 text-[#B58A4A]" />
                  <span>{lang === 'mr' ? 'कॅरोसेल स्लायडर (Carousel)' : 'Carousel Slider'}</span>
                </div>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'वर्णन (मराठी)' : 'Description (Marathi)'}
              </label>
              <textarea
                rows={2}
                value={albums.albumDesc}
                onChange={(e) => albums.setAlbumDesc(e.target.value)}
                placeholder="अल्बमविषयी थोडक्यात माहिती..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {lang === 'mr' ? 'वर्णन (English)' : 'Description (English)'}
              </label>
              <textarea
                rows={2}
                value={albums.albumDescEn}
                onChange={(e) => albums.setAlbumDescEn(e.target.value)}
                placeholder="Short description of album..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
              />
              <EnglishOptionalHelp />
            </div>
          </div>

          {/* Cover Image Upload / URL */}
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'अल्बम कव्हर फोटो (Cover Photo)' : 'Album Cover Photo'}
            </label>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#EAF2EC] text-[#244A3A] border border-[#C5DDD0] rounded-xl text-xs font-bold cursor-pointer hover:bg-[#d8e8dc] shrink-0">
                {albums.isUploadingAlbumCover ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{lang === 'mr' ? 'कव्हर फोटो निवडा' : 'Upload Cover'}</span>
                <input
                  type="file"
                  accept={IMAGE_INPUT_ACCEPT}
                  className="hidden"
                  onChange={albums.handleAlbumCoverSelect}
                  disabled={albums.isUploadingAlbumCover}
                />
              </label>
              <input
                type="text"
                value={albums.albumCoverUrl}
                onChange={(e) => albums.setAlbumCoverUrl(e.target.value)}
                placeholder={lang === 'mr' ? 'किंवा कव्हर फोटो लिंक (https://...)' : 'Or cover photo link (https://...)'}
                className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
              />
            </div>
            {albums.albumCoverUploadProgress > 0 && albums.isUploadingAlbumCover && (
              <div className="w-full bg-[#E2DACB] rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className="bg-[#244A3A] h-1.5 transition-all duration-200"
                  style={{ width: `${albums.albumCoverUploadProgress}%` }}
                />
              </div>
            )}
            {albums.albumCoverUrl && (
              <div className="mt-2 relative inline-block">
                <img
                  src={resolveMediaUrl(albums.albumCoverUrl)}
                  alt="Cover Preview"
                  className="w-24 h-16 object-cover rounded-lg border border-[#D8CEBE]"
                />
                <button
                  type="button"
                  onClick={() => albums.setAlbumCoverUrl('')}
                  className="absolute -top-1.5 -right-1.5 bg-[#8F3426] text-white rounded-full p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#244A3A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={albums.albumPublished}
                  onChange={(e) => albums.setAlbumPublished(e.target.checked)}
                  className="rounded text-[#244A3A]"
                />
                <span>{lang === 'mr' ? 'प्रकाशित (Published)' : 'Published'}</span>
              </label>
              <div className="flex items-center gap-1.5 text-xs text-stone-600">
                <span>{lang === 'mr' ? 'क्रम:' : 'Order:'}</span>
                <input
                  type="number"
                  min="0"
                  value={albums.albumDisplayOrder}
                  onChange={(e) => albums.setAlbumDisplayOrder(Number(e.target.value) || 0)}
                  className="w-16 px-2 py-1 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-lg"
                />
              </div>
            </div>

            <AdminFormActions
              isSaving={albums.isSavingAlbum}
              isEditing={Boolean(albums.editingAlbumId)}
              lang={lang}
              onCancel={albums.handleCloseAlbumModal}
              className="flex items-center gap-2"
              cancelButtonClassName="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl"
              submitButtonClassName="inline-flex items-center gap-2 px-5 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
              icon={null}
            />
          </div>
        </form>
      </div>
    </div>
  );
};
