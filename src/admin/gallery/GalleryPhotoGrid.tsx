import React from 'react';
import { ImageIcon, Eye, EyeOff, Edit3, Trash2, Loader2 } from 'lucide-react';
import { GalleryItem, GalleryAlbumItem } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { AdminFilterPills } from '../shared/AdminFilterPills';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface GalleryPhotoGridProps {
  lang: 'mr' | 'en';
  gallery: GalleryItem[];
  albumsList: GalleryAlbumItem[];
  selectedAlbumFilter: string;
  setSelectedAlbumFilter: (filter: string) => void;
  isTogglingPublishPhotoId: string | null;
  isDeletingPhotoId: string | null;
  onTogglePublishPhoto: (g: GalleryItem) => void;
  onEditPhoto: (g: GalleryItem) => void;
  onDeletePhoto: (id: string) => void;
}

export const GalleryPhotoGrid: React.FC<GalleryPhotoGridProps> = ({
  lang,
  gallery,
  albumsList,
  selectedAlbumFilter,
  setSelectedAlbumFilter,
  isTogglingPublishPhotoId,
  isDeletingPhotoId,
  onTogglePublishPhoto,
  onEditPhoto,
  onDeletePhoto,
}) => {
  const filteredPhotos =
    selectedAlbumFilter === 'all'
      ? gallery
      : gallery.filter((g) => g.albumId === selectedAlbumFilter);

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-base font-serif font-bold text-[#244A3A]">
          {lang === 'mr'
            ? `वेबसाइटवरील छायाचित्रे (${gallery.length})`
            : `Website Photos (${gallery.length})`}
        </h3>

        {/* Album Filter Pills */}
        <AdminFilterPills
          items={[
            {
              id: 'all',
              label: `${lang === 'mr' ? 'सर्व' : 'All'} (${gallery.length})`,
            },
            ...albumsList.map((alb) => ({
              id: alb.id,
              label: `${lang === 'mr' ? alb.title : alb.titleEn || alb.title} (${gallery.filter((g) => g.albumId === alb.id).length})`,
            })),
          ]}
          activeId={selectedAlbumFilter}
          onSelect={setSelectedAlbumFilter}
          className="flex flex-wrap items-center gap-1.5"
          pillClassName="px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer"
          activeClassName="bg-[#244A3A] text-white"
          inactiveClassName="bg-[#FAF8F3] text-stone-700 hover:bg-[#eae3d2]"
        />
      </div>

      {/* Photos Grid */}
      {filteredPhotos.length === 0 ? (
        <div className="text-center py-12 text-stone-500 bg-[#FAF8F3] rounded-2xl border border-dashed border-[#D8CEBE]">
          <ImageIcon className="w-10 h-10 mx-auto mb-2 text-stone-400" />
          <p className="text-sm font-semibold">
            {lang === 'mr'
              ? 'या अल्बममध्ये अजून कोणतेही छायाचित्र नाही.'
              : 'No photos in this album yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPhotos.map((g) => {
            const album = albumsList.find((a) => a.id === g.albumId);

            return (
              <div
                key={g.id}
                className="bg-[#FAF8F3] rounded-xl border border-[#E2DACB] overflow-hidden flex flex-col justify-between hover:shadow-xs transition-shadow"
              >
                <div className="relative">
                  <img src={resolveMediaUrl(g.imageUrl)} alt={g.title} className="w-full h-40 object-cover" />
                  {album && (
                    <span className="absolute top-2 left-2 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {lang === 'mr' ? album.title : album.titleEn || album.title}
                    </span>
                  )}
                  {g.published === false && (
                    <span className="absolute top-2 right-2 bg-amber-600/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {lang === 'mr' ? 'लपवलेले' : 'Hidden'}
                    </span>
                  )}
                </div>

                <div className="p-3.5 space-y-2">
                  <div>
                    <h4 className="font-serif font-bold text-xs text-[#244A3A] line-clamp-1">
                      {lang === 'mr' ? g.title : g.titleEn || g.title}
                    </h4>
                    {g.caption && (
                      <p className="text-[11px] text-stone-600 line-clamp-1 mt-0.5">
                        {lang === 'mr' ? g.caption : g.captionEn || g.caption}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-stone-500 pt-1 border-t border-[#E2DACB]/60">
                    <span className="text-[#B58A4A] font-semibold">
                      {g.featuredOnHome !== false
                        ? lang === 'mr'
                          ? '★ मुख्यपृष्ठ'
                          : '★ Home'
                        : getCategoryLabel(g.category, lang)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isTogglingPublishPhotoId === g.id}
                        onClick={() => onTogglePublishPhoto(g)}
                        className="p-1.5 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer disabled:opacity-50"
                        title={
                          g.published === false
                            ? lang === 'mr'
                              ? 'प्रकाशित करा'
                              : 'Publish'
                            : lang === 'mr'
                            ? 'ड्राफ्ट करा'
                            : 'Set to draft'
                        }
                      >
                        {isTogglingPublishPhotoId === g.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : g.published === false ? (
                          <EyeOff className="w-3.5 h-3.5 text-amber-700" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-emerald-700" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPhoto(g)}
                        className="p-1.5 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isDeletingPhotoId === g.id}
                        onClick={() => onDeletePhoto(g.id)}
                        className="p-1.5 text-[#8F3426] hover:bg-[#FBECE9] rounded-lg cursor-pointer disabled:opacity-50"
                        title="Delete"
                      >
                        {isDeletingPhotoId === g.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
