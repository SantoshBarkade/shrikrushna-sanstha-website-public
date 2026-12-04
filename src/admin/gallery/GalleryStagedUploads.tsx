import React from 'react';
import { Loader2, Upload, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { MultiFileUploadQueue, FileQueueItem } from '../shared/MultiFileUploadQueue';
import { InlineFieldError } from '../shared/InlineFieldError';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface StagedPhoto {
  url: string;
  filename: string;
  title: string;
  titleEn: string;
  caption: string;
  captionEn: string;
}

interface GalleryStagedUploadsProps {
  lang: 'mr' | 'en';
  editingPhotoId: string | null;
  photoUrl: string;
  setPhotoUrl: (url: string) => void;
  photoUrlError?: string | null;
  isUploadingGallery: boolean;
  galleryUploadProgress: number;
  galleryUploadError: string | null;
  uploadStatusText?: string;
  onCancelUpload?: () => void;
  stagedUploads: StagedPhoto[];
  setStagedUploads: React.Dispatch<React.SetStateAction<StagedPhoto[]>>;
  handleMultiPhotoFileSelect: (files: FileList | null) => Promise<void>;
  queueItems?: FileQueueItem[];
  onRetryQueueItem?: (id: string) => void;
  onRetryAllFailedQueue?: () => void;
  onClearDoneQueue?: () => void;
}

export const GalleryStagedUploads: React.FC<GalleryStagedUploadsProps> = ({
  lang,
  editingPhotoId,
  photoUrl,
  setPhotoUrl,
  photoUrlError,
  isUploadingGallery,
  galleryUploadProgress,
  galleryUploadError,
  uploadStatusText,
  onCancelUpload,
  stagedUploads,
  setStagedUploads,
  handleMultiPhotoFileSelect,
  queueItems,
  onRetryQueueItem,
  onRetryAllFailedQueue,
  onClearDoneQueue,
}) => {
  return (
    <div className="space-y-3 p-4 bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl">
      <label className="block text-xs font-bold text-[#244A3A]">
        {editingPhotoId
          ? lang === 'mr'
            ? 'छायाचित्र बदला (फाइल निवडा किंवा लिंक टाका) *'
            : 'Change Photo (Select File or Link) *'
          : lang === 'mr'
          ? 'सर्व्हरवर फोटो अपलोड करा (एकाच वेळी अनेक फोटो निवडू शकता) *'
          : 'Upload Photo(s) to Server Disk (Multiple Supported) *'}
      </label>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <label className="inline-flex items-center gap-2 px-5 py-3 bg-[#244A3A] hover:bg-[#183328] text-white rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors shadow-xs shrink-0">
          {isUploadingGallery ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
          ) : (
            <Upload className="w-4 h-4 text-[#B58A4A]" />
          )}
          <span>
            {editingPhotoId
              ? lang === 'mr'
                ? 'नवीन फोटो फाइल निवडा'
                : 'Select New Photo'
              : lang === 'mr'
              ? 'संगणकावरून फोटो निवडा (Multiple)'
              : 'Choose Photo(s) to Upload'}
          </span>
          <input
            type="file"
            accept={IMAGE_INPUT_ACCEPT}
            multiple={!editingPhotoId}
            className="hidden"
            disabled={isUploadingGallery}
            onChange={(e) => {
              handleMultiPhotoFileSelect(e.target.files);
              e.target.value = '';
            }}
          />
        </label>

        <div className="w-full">
          <input
            type="text"
            value={photoUrl}
            aria-invalid={Boolean(photoUrlError)}
            onChange={(e) => setPhotoUrl(e.target.value)}
            placeholder={lang === 'mr' ? 'किंवा थेट फोटोची लिंक टाका (https://...)' : 'Or enter direct photo link (https://...)'}
            className={`w-full px-3.5 py-2.5 text-xs bg-white border rounded-xl ${
              photoUrlError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE]'
            }`}
          />
          <InlineFieldError message={photoUrlError} />
        </div>
      </div>

      {/* Per-File Upload Queue Status List */}
      {queueItems && queueItems.length > 0 && (
        <MultiFileUploadQueue
          lang={lang}
          items={queueItems}
          isUploading={isUploadingGallery}
          onRetryItem={onRetryQueueItem || (() => {})}
          onRetryAllFailed={onRetryAllFailedQueue || (() => {})}
          onCancel={onCancelUpload || (() => {})}
          onClearDone={onClearDoneQueue}
        />
      )}

      {/* Upload Error Banner */}
      {galleryUploadError && (!queueItems || queueItems.length === 0) && (
        <div className="p-3 bg-[#FBECE9] border border-[#E8B4AC] rounded-xl text-xs text-[#8F3426] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{galleryUploadError}</span>
        </div>
      )}

      {/* Staged Uploaded Photos Preview Grid */}
      {stagedUploads.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                {lang === 'mr'
                  ? `${stagedUploads.length} फोटो सर्व्हरवर यशस्वीरित्या सेव्ह झाले (डेटाबेस नोंदणीसाठी तयार)`
                  : `${stagedUploads.length} photo(s) uploaded to server disk (Ready to save)`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setStagedUploads([])}
              className="text-xs text-[#8F3426] underline font-semibold cursor-pointer"
            >
              {lang === 'mr' ? 'सर्व काढा' : 'Clear all'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {stagedUploads.map((item, idx) => (
              <div
                key={idx}
                className="relative p-2 bg-white rounded-xl border border-[#D8CEBE] shadow-xs space-y-1.5"
              >
                <div className="relative">
                  <img
                    src={resolveMediaUrl(item.url)}
                    alt={item.title}
                    className="w-full h-24 object-cover rounded-lg border border-[#E2DACB]"
                  />
                  <button
                    type="button"
                    onClick={() => setStagedUploads((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute -top-1.5 -right-1.5 bg-[#8F3426] text-white rounded-full p-1 shadow-xs hover:bg-red-700 cursor-pointer"
                    title={lang === 'mr' ? 'हटवा' : 'Delete'}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStagedUploads((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, title: val, titleEn: val } : p))
                    );
                  }}
                  placeholder="Photo title"
                  className="w-full px-2 py-1 text-[11px] bg-[#FAF8F3] border border-[#D8CEBE] rounded-md"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Single Photo Preview when editing */}
      {editingPhotoId && photoUrl && (
        <div className="pt-2">
          <span className="text-xs font-bold text-[#244A3A] block mb-1">
            {lang === 'mr' ? 'सध्याचा फोटो पूर्वावलोकन:' : 'Current Photo Preview:'}
          </span>
          <img
            src={resolveMediaUrl(photoUrl)}
            alt="Preview"
            className="w-40 h-28 object-cover rounded-xl border border-[#D8CEBE]"
          />
        </div>
      )}
    </div>
  );
};
