import React, { useState, useRef } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { ApiClient } from '../../api';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { MultiFileUploadQueue, FileQueueItem } from '../shared/MultiFileUploadQueue';
import { UploadQueueCoordinator, executeUploadQueue } from '../shared/uploadQueue';
import { InlineFieldError } from '../shared/InlineFieldError';
import { validateImageSourceUrl } from '../../utils/adminValidation';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface EventsPhotosFieldProps {
  lang: 'mr' | 'en';
  eventExtraImages: string[];
  setEventExtraImages: React.Dispatch<React.SetStateAction<string[]>>;
  eventExtraUrlInput: string;
  setEventExtraUrlInput: (val: string) => void;
  isUploadingEventPhoto: boolean;
  setIsUploadingEventPhoto: (val: boolean) => void;
  eventPhotoUploadProgress: number;
  setEventPhotoUploadProgress: (val: number) => void;
  eventPhotoUploadError: string | null;
  setEventPhotoUploadError: (val: string | null) => void;
  fieldError?: string | null;
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export const EventsPhotosField: React.FC<EventsPhotosFieldProps> = ({
  lang,
  eventExtraImages,
  setEventExtraImages,
  eventExtraUrlInput,
  setEventExtraUrlInput,
  isUploadingEventPhoto,
  setIsUploadingEventPhoto,
  fieldError,
  showToast,
}) => {
  const [queueItems, setQueueItems] = useState<FileQueueItem[]>([]);
  const [urlInputError, setUrlInputError] = useState<string | null>(null);
  const queueCoordinatorRef = useRef(new UploadQueueCoordinator());

  const processQueue = async (currentQueue: FileQueueItem[]) => {
    await executeUploadQueue({
      coordinator: queueCoordinatorRef.current,
      items: currentQueue,
      uploadFile: (file, onProgress, signal) =>
        ApiClient.uploadImage(file, onProgress, 'events', signal),
      formatError: (err) => formatUploadErrorMessage(err, lang),
      onRunningChange: setIsUploadingEventPhoto,
      onQueueUpdate: setQueueItems,
      onItemSuccess: (_item, res) => {
        setEventExtraImages((prev) => [...prev, res.url]);
      },
    });
  };

  const handleRetryItem = (id: string) => {
    if (queueCoordinatorRef.current.isRunning()) return;
    const updated = queueItems.map((it) =>
      it.id === id ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setQueueItems(updated);
    void processQueue(updated);
  };

  const handleRetryAllFailed = () => {
    if (queueCoordinatorRef.current.isRunning()) return;
    const updated = queueItems.map((it) =>
      it.status === 'failed' ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setQueueItems(updated);
    void processQueue(updated);
  };

  const handleCancelUpload = () => {
    queueCoordinatorRef.current.cancelRun();
    setIsUploadingEventPhoto(false);
    setQueueItems((prev) =>
      prev.map((it) =>
        it.status === 'uploading' || it.status === 'waiting'
          ? { ...it, status: 'failed', error: lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.' }
          : it
      )
    );
    showToast(lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.', 'error');
  };

  return (
    <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <label className="block text-xs font-bold text-[#244A3A]">
          {lang === 'mr'
            ? 'कार्यक्रमाची अतिरिक्त छायाचित्रे (Event Photos Slider)'
            : 'Additional Event Photos (Photo Slider)'}
        </label>
        <span className="text-[11px] text-[#55635B]">
          {lang === 'mr' ? 'एकाच वेळी अनेक फोटो निवडू शकता (कमाल २०)' : 'Multiple photos supported (Max 20)'}
        </span>
      </div>

      {/* Upload Inputs: Direct URL or File Picker */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            value={eventExtraUrlInput}
            aria-invalid={Boolean(urlInputError || fieldError)}
            onChange={(e) => {
              setEventExtraUrlInput(e.target.value);
              if (urlInputError) setUrlInputError(null);
            }}
            placeholder={
              lang === 'mr'
                ? 'छायाचित्राची वेब लिंक टाका (https://...)'
                : 'Enter photo image link (https://...)'
            }
            className={`flex-1 px-3 py-2 text-xs bg-white border rounded-xl focus:outline-hidden ${
              urlInputError || fieldError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
            }`}
          />
          <button
            type="button"
            onClick={() => {
              const trimmed = eventExtraUrlInput.trim();
              if (!trimmed) {
                setUrlInputError(
                  lang === 'mr' ? 'कृपया फोटोची वैध लिंक प्रविष्ट करा.' : 'Please enter a valid photo URL.'
                );
                return;
              }
              const err = validateImageSourceUrl(trimmed, lang, {
                maxLength: 500,
                labelMr: 'फोटो लिंक',
                labelEn: 'Photo URL',
              });
              if (err) {
                setUrlInputError(err);
                return;
              }
              setUrlInputError(null);
              setEventExtraImages((prev) => [...prev, trimmed]);
              setEventExtraUrlInput('');
              showToast(lang === 'mr' ? 'फोटो जोडला!' : 'Photo added!');
            }}
            className="px-4 py-2 bg-[#244A3A] hover:bg-[#183328] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            {lang === 'mr' ? 'जोडा' : 'Add'}
          </button>
        </div>

        <label
          className={`px-4 py-2 bg-white hover:bg-[#FAF8F3] text-[#244A3A] border border-[#D8CEBE] rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shrink-0 ${
            isUploadingEventPhoto ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {isUploadingEventPhoto ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" />
          ) : (
            <Upload className="w-3.5 h-3.5 text-[#B58A4A]" />
          )}
          <span>
            {isUploadingEventPhoto
              ? lang === 'mr' ? 'अपलोड सुरू आहे...' : 'Uploading...'
              : lang === 'mr' ? 'फोटो निवडा (Multiple)' : 'Upload Photos'}
          </span>
          <input
            type="file"
            accept={IMAGE_INPUT_ACCEPT}
            multiple
            className="hidden"
            disabled={isUploadingEventPhoto}
            onChange={(e) => {
              if (queueCoordinatorRef.current.isRunning()) return;
              const files = e.target.files;
              if (!files || files.length === 0) return;
              const allFiles = Array.from(files);
              if (allFiles.length > 20) {
                showToast(
                  lang === 'mr'
                    ? 'एका वेळी कमाल २० फोटो निवडता येतील.'
                    : 'Maximum 20 photos can be selected at a time.',
                  'error'
                );
                e.target.value = '';
                return;
              }
              queueCoordinatorRef.current.clearCompleted();
              const newItems: FileQueueItem[] = allFiles.map((f, i) => ({
                id: `${Date.now()}-${i}-${f.name}`,
                file: f,
                name: f.name,
                size: f.size,
                status: 'waiting',
                progress: 0,
              }));
              setQueueItems(newItems);
              void processQueue(newItems);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {/* Events Photos Error / Input Help */}
      <InlineFieldError message={urlInputError || fieldError} />

      {/* Per-File Upload Queue Status List */}
      <MultiFileUploadQueue
        lang={lang}
        items={queueItems}
        isUploading={isUploadingEventPhoto}
        onRetryItem={handleRetryItem}
        onRetryAllFailed={handleRetryAllFailed}
        onCancel={handleCancelUpload}
        onClearDone={() => setQueueItems((prev) => prev.filter((i) => i.status !== 'done'))}
      />

      {/* Photos List Grid */}
      {eventExtraImages.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 pt-2">
          {eventExtraImages.map((imgUrl, idx) => (
            <div
              key={idx}
              className="relative group rounded-xl overflow-hidden border border-[#D8CEBE] bg-white aspect-square shadow-2xs"
            >
              <img
                src={resolveMediaUrl(imgUrl)}
                alt={`Event image ${idx + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setEventExtraImages((prev) => prev.filter((_, i) => i !== idx));
                  showToast(lang === 'mr' ? 'फोटो काढला.' : 'Photo removed.');
                }}
                className="absolute top-1 right-1 bg-[#8F3426] text-white p-1 rounded-full opacity-90 group-hover:opacity-100 transition-opacity hover:bg-red-700 shadow-sm cursor-pointer"
                title={lang === 'mr' ? 'काढा' : 'Remove'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded font-mono">
                #{idx + 1}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#55635B] italic pt-1">
          {lang === 'mr' ? 'अद्याप कोणतेही अतिरिक्त फोटो जोडलेले नाहीत.' : 'No extra event photos added yet.'}
        </p>
      )}
    </div>
  );
};
