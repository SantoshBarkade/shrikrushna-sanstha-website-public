import React from 'react';
import {
  FolderPlus,
  Plus,
  Sliders,
  Grid,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ImageIcon,
} from 'lucide-react';
import { GalleryAlbumItem, GalleryItem, CategoryKey } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { AdminRowActions } from '../shared/AdminRowActions';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface GalleryAlbumsShowcaseProps {
  lang: 'mr' | 'en';
  albumsList: GalleryAlbumItem[];
  gallery: GalleryItem[];
  photoAlbumId: string;
  setPhotoAlbumId: (id: string) => void;
  setSelectedAlbumFilter: (id: string) => void;
  isReorderingAlbumId: string | null;
  isDeletingAlbumId: string | null;
  onMoveAlbum: (id: string, direction: 'earlier' | 'later') => void;
  onEditAlbum: (alb: GalleryAlbumItem) => void;
  onDeleteAlbum: (id: string) => void;
  onCreateAlbum: () => void;
}

export const GalleryAlbumsShowcase: React.FC<GalleryAlbumsShowcaseProps> = ({
  lang,
  albumsList,
  gallery,
  photoAlbumId,
  setPhotoAlbumId,
  setSelectedAlbumFilter,
  isReorderingAlbumId,
  isDeletingAlbumId,
  onMoveAlbum,
  onEditAlbum,
  onDeleteAlbum,
  onCreateAlbum,
}) => {
  const sortedAlbums = [...albumsList].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
  );

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A] flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-[#B58A4A]" />
            <span>
              {lang === 'mr'
                ? `गॅलरी अल्बम्स (${albumsList.length})`
                : `Gallery Albums (${albumsList.length})`}
            </span>
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            {lang === 'mr'
              ? 'प्रत्येक अल्बमसाठी स्वतंत्र ग्रिड किंवा स्लायडर/कॅरोसेल डिस्प्ले प्रकार निवडू शकता.'
              : 'Choose independent Grid or Carousel display mode for each album.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateAlbum}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#B58A4A]" />
          <span>{lang === 'mr' ? 'नवीन अल्बम तयार करा' : 'Create New Album'}</span>
        </button>
      </div>

      {/* Albums Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
        {sortedAlbums.map((alb, index) => {
          const albumPhotoCount = gallery.filter((g) => g.albumId === alb.id).length;
          const isSelected = photoAlbumId === alb.id;
          const isFirst = index === 0;
          const isLast = index === sortedAlbums.length - 1;
          const isReorderingThis = isReorderingAlbumId === alb.id;

          return (
            <div
              key={alb.id}
              className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#F2F7F4] border-[#244A3A] shadow-xs'
                  : 'bg-[#FAF8F3] border-[#E2DACB] hover:border-[#244A3A]/40'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  {alb.coverImageUrl ? (
                    <img
                      src={resolveMediaUrl(alb.coverImageUrl)}
                      alt={alb.title}
                      width={56}
                      height={48}
                      className="w-14 h-12 object-cover rounded-lg border border-[#D8CEBE]"
                    />
                  ) : (
                    <div className="w-14 h-12 rounded-lg bg-[#EAE3D2] flex items-center justify-center text-[#244A3A]">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      alb.displayMode === 'carousel'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {alb.displayMode === 'carousel' ? (
                      <>
                        <Sliders className="w-2.5 h-2.5" />
                        <span>{lang === 'mr' ? 'स्लायडर' : 'Carousel'}</span>
                      </>
                    ) : (
                      <>
                        <Grid className="w-2.5 h-2.5" />
                        <span>{lang === 'mr' ? 'ग्रिड' : 'Grid'}</span>
                      </>
                    )}
                  </span>
                </div>

                <div>
                  <h4 className="font-serif font-bold text-xs text-[#244A3A] line-clamp-1">
                    {lang === 'mr' ? alb.title : alb.titleEn || alb.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                    <span>
                      {albumPhotoCount} {lang === 'mr' ? 'फोटो' : 'photos'}
                    </span>
                    <span>•</span>
                    <span>{getCategoryLabel(alb.category as CategoryKey, lang)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#E2DACB]/60">
                <button
                  type="button"
                  onClick={() => {
                    setPhotoAlbumId(alb.id);
                    setSelectedAlbumFilter(alb.id);
                  }}
                  className={`text-[11px] font-bold cursor-pointer ${
                    isSelected
                      ? 'text-[#244A3A] underline'
                      : 'text-stone-600 hover:text-[#244A3A]'
                  }`}
                >
                  {isSelected
                    ? lang === 'mr'
                      ? 'निवडला आहे'
                      : 'Selected'
                    : lang === 'mr'
                    ? 'निवडा'
                    : 'Select'}
                </button>

                <AdminRowActions
                  lang={lang}
                  onEdit={() => onEditAlbum(alb)}
                  onDelete={() => onDeleteAlbum(alb.id)}
                  isDeleting={isDeletingAlbumId === alb.id}
                  editTitle="Edit Album"
                  deleteTitle="Delete Album"
                  className="flex items-center gap-1"
                  buttonClassName="p-1 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer"
                  deleteButtonClassName="p-1 text-[#8F3426] hover:bg-[#FBECE9] rounded-lg cursor-pointer disabled:opacity-50"
                  extraActions={
                    <div className="flex items-center gap-0.5 border-r border-[#E2DACB] pr-1 mr-0.5">
                      <button
                        type="button"
                        disabled={isFirst || isReorderingAlbumId !== null}
                        onClick={() => onMoveAlbum(alb.id, 'earlier')}
                        className="p-1 text-[#244A3A] hover:bg-white rounded-lg disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        title={lang === 'mr' ? 'अल्बम डावीकडे / वर हलवा' : 'Move Earlier / Left'}
                        aria-label={
                          lang === 'mr'
                            ? `${alb.title} अल्बम डावीकडे हलवा`
                            : `Move ${alb.title} left`
                        }
                      >
                        {isReorderingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ArrowLeft className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isLast || isReorderingAlbumId !== null}
                        onClick={() => onMoveAlbum(alb.id, 'later')}
                        className="p-1 text-[#244A3A] hover:bg-white rounded-lg disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        title={lang === 'mr' ? 'अल्बम उजवीकडे / खाली हलवा' : 'Move Later / Right'}
                        aria-label={
                          lang === 'mr'
                            ? `${alb.title} अल्बम उजवीकडे हलवा`
                            : `Move ${alb.title} right`
                        }
                      >
                        {isReorderingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  }
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
