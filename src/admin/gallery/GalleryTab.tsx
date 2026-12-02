import React from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { useGalleryAlbums } from './useGalleryAlbums';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { useGalleryPhotos } from './useGalleryPhotos';
import { GalleryAlbumsModal } from './GalleryAlbumsModal';
import { GalleryAlbumsShowcase } from './GalleryAlbumsShowcase';
import { GalleryPhotoForm } from './GalleryPhotoForm';
import { GalleryPhotoGrid } from './GalleryPhotoGrid';

interface GalleryTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const GalleryTab: React.FC<GalleryTabProps> = ({ lang, showToast }) => {
  const { state } = useSanstha();

  const photos = useGalleryPhotos({ lang, showToast });
  const albums = useGalleryAlbums({
    lang,
    showToast,
    onAlbumDeleted: (deletedId) => {
      if (photos.photoAlbumId === deletedId) photos.setPhotoAlbumId('');
      if (photos.selectedAlbumFilter === deletedId) photos.setSelectedAlbumFilter('all');
    },
  });

  const albumsList = state.albums || [];

  useRegisterWorkspaceDirty('gallery', 'workspace', () => {
    if (albums.isAlbumDirty()) return true;
    if (!albums.editingAlbumId && albums.showAlbumModal) {
      if (albums.albumTitle.trim() || albums.albumDesc.trim() || albums.albumCoverUrl.trim()) {
        return true;
      }
    }
    if (photos.stagedUploads.length > 0) return true;
    if (photos.editingPhotoId) {
      const existing = state.gallery.find((g) => g.id === photos.editingPhotoId);
      if (existing) {
        return (
          photos.photoTitle !== (existing.title || '') ||
          photos.photoTitleEn !== (existing.titleEn || existing.title || '') ||
          photos.photoCaption !== (existing.caption || existing.title || '') ||
          photos.photoUrl !== (existing.imageUrl || '') ||
          photos.photoPublished !== (existing.published !== false)
        );
      }
      return true;
    }
    return Boolean(photos.photoTitle.trim() || photos.photoUrl.trim());
  });

  return (
    <div className="space-y-6">
      {/* Albums Management Modal */}
      <GalleryAlbumsModal albums={albums} lang={lang} />

      {/* Section 1: Albums Showcase & Selection */}
      <GalleryAlbumsShowcase
        lang={lang}
        albumsList={albumsList}
        gallery={state.gallery}
        photoAlbumId={photos.photoAlbumId}
        setPhotoAlbumId={photos.setPhotoAlbumId}
        setSelectedAlbumFilter={photos.setSelectedAlbumFilter}
        isReorderingAlbumId={albums.isReorderingAlbumId}
        isDeletingAlbumId={albums.isDeletingAlbumId}
        onMoveAlbum={albums.handleMoveAlbum}
        onEditAlbum={albums.startEditAlbum}
        onDeleteAlbum={albums.handleDeleteAlbum}
        onCreateAlbum={() => {
          albums.resetAlbumForm();
          albums.setShowAlbumModal(true);
        }}
      />

      {/* Section 2: Photo Upload Form */}
      <GalleryPhotoForm lang={lang} photos={photos} albumsList={albumsList} />

      {/* Section 3: Published Photos Gallery with Album Filter */}
      <GalleryPhotoGrid
        lang={lang}
        gallery={state.gallery}
        albumsList={albumsList}
        selectedAlbumFilter={photos.selectedAlbumFilter}
        setSelectedAlbumFilter={photos.setSelectedAlbumFilter}
        isTogglingPublishPhotoId={photos.isTogglingPublishPhotoId}
        isDeletingPhotoId={photos.isDeletingPhotoId}
        onTogglePublishPhoto={photos.handleTogglePublishPhoto}
        onEditPhoto={photos.startEditPhoto}
        onDeletePhoto={photos.handleDeletePhoto}
      />
    </div>
  );
};
