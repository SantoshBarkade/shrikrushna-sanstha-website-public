import React, { useState, useRef } from 'react';
import { Upload, X, Loader2, AlertCircle } from 'lucide-react';
import { ApiClient } from '../../api';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { MultiFileUploadQueue, FileQueueItem } from '../shared/MultiFileUploadQueue';
import { UploadQueueCoordinator, executeUploadQueue } from '../shared/uploadQueue';
import { InlineFieldError } from '../shared/InlineFieldError';
import { validateImageSourceUrl } from '../../utils/adminValidation';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface InitiativesImageFieldsProps {
  lang: 'mr' | 'en';
  initImageUrl: string;
  setInitImageUrl: (v: string) => void;
  onClearCover?: () => void;
  coverFieldError?: string | null;
  extraFieldError?: string | null;
  initExtraImages: string[];
  setInitExtraImages: React.Dispatch<React.SetStateAction<string[]>>;
  initExtraUrlInput: string;
  setInitExtraUrlInput: (v: string) => void;
  showToast?: (msg: string, variant?: 'success' | 'error') => void;
}

export const InitiativesImageFields: React.FC<InitiativesImageFieldsProps> = ({
  lang,
  initImageUrl,
  setInitImageUrl,
  onClearCover,
  coverFieldError,
  extraFieldError,
  initExtraImages,
  setInitExtraImages,
  initExtraUrlInput,
  setInitExtraUrlInput,
  showToast,
}) => {
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [coverProgress, setCoverProgress] = useState(0);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [extraUrlInputError, setExtraUrlInputError] = useState<string | null>(null);

  const [queueItems, setQueueItems] = useState<FileQueueItem[]>([]);
  const [isUploadingExtra, setIsUploadingExtra] = useState(false);
  const queueCoordinatorRef = useRef(new UploadQueueCoordinator());

  const processQueue = async (items: FileQueueItem[]) => {
    await executeUploadQueue({
      coordinator: queueCoordinatorRef.current,
      items,
      uploadFile: (file, onProgress, signal) =>
        ApiClient.uploadImage(file, onProgress, 'initiatives', signal),
      formatError: (err) => formatUploadErrorMessage(err, lang),
      onRunningChange: setIsUploadingExtra,
      onQueueUpdate: setQueueItems,
      onItemSuccess: (_item, res) => {
        setInitExtraImages((prev) => [...prev, res.url]);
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

  const handleCancelExtra = () => {
    queueCoordinatorRef.current.cancelRun();
    setIsUploadingExtra(false);
    setQueueItems((prev) =>
      prev.map((it) =>
        it.status === 'uploading' || it.status === 'waiting'
          ? { ...it, status: 'failed', error: lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.' }
          : it
      )
    );
    showToast?.(lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.', 'error');
  };

  return (
    <div className="space-y-4 p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#244A3A]">
            {lang === 'mr' ? 'कव्हर फोटो (Cover Photo)' : 'Cover Photo'}
          </label>
          <div className="flex items-center gap-2">
            <label
              className={`inline-flex items-center gap-1.5 px-3 py-2 bg-[#244A3A] text-white rounded-lg text-xs font-semibold shrink-0 transition-opacity ${
                isUploadingCover ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-[#183328]'
              }`}
            >
              {isUploadingCover ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>
                {isUploadingCover
                  ? lang === 'mr'
                    ? `अपलोड (${coverProgress}%)`
                    : `Uploading (${coverProgress}%)`
                  : lang === 'mr'
                  ? 'कव्हर निवडा'
                  : 'Upload Cover'}
              </span>
              <input
                type="file"
                accept={IMAGE_INPUT_ACCEPT}
                disabled={isUploadingCover}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setIsUploadingCover(true);
                  setCoverProgress(15);
                  setCoverError(null);
                  try {
                    const res = await ApiClient.uploadImage(
                      file,
                      (pct) => setCoverProgress(pct),
                      'initiatives'
                    );
                    setInitImageUrl(res.url);
                    setCoverProgress(100);
                    showToast?.(
                      lang === 'mr' ? 'कव्हर फोटो अपलोड झाला!' : 'Cover photo uploaded successfully!'
                    );
                  } catch (err: unknown) {
                    const errMsg = formatUploadErrorMessage(err, lang);
                    setCoverError(errMsg);
                    showToast?.(errMsg, 'error');
                  } finally {
                    setIsUploadingCover(false);
                    e.target.value = '';
                  }
                }}
              />
            </label>
            <input
              type="text"
              value={initImageUrl}
              onChange={(e) => {
                setInitImageUrl(e.target.value);
                setCoverError(null);
              }}
              placeholder={lang === 'mr' ? 'किंवा फोटो लिंक (https://...)' : 'Or photo link (https://...)'}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D8CEBE] rounded-lg"
            />
          </div>
          {coverError && (
            <p className="text-xs text-[#8F3426] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{coverError}</span>
            </p>
          )}
          {initImageUrl && (
            <div className="flex items-center gap-2">
              <img
                src={resolveMediaUrl(initImageUrl)}
                alt="Cover"
                className="w-24 h-16 object-cover rounded-lg border border-[#D8CEBE]"
              />
              <button
                type="button"
                onClick={() => {
                  if (onClearCover) {
                    onClearCover();
                  } else {
                    setInitImageUrl('');
                  }
                  setCoverError(null);
                }}
                className="text-xs text-[#8F3426] underline cursor-pointer"
              >
                {lang === 'mr' ? 'हटवा' : 'Clear'}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#244A3A]">
            {lang === 'mr'
              ? 'अतिरिक्त स्लाईड फोटो (Multiple Slide Photos)'
              : 'Additional Slide Photos (Multiple)'}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label
              className={`inline-flex items-center gap-1.5 px-3 py-2 bg-[#EAF2EC] text-[#244A3A] border border-[#C5DDD0] rounded-lg text-xs font-bold shrink-0 ${
                isUploadingExtra ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-[#d8e8dc]'
              }`}
            >
              {isUploadingExtra ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>
                {isUploadingExtra
                  ? lang === 'mr'
                    ? 'अपलोड सुरू आहे...'
                    : 'Uploading...'
                  : lang === 'mr'
                  ? 'अनेक फोटो निवडा'
                  : 'Select Multiple Photos'}
              </span>
              <input
                type="file"
                accept={IMAGE_INPUT_ACCEPT}
                multiple
                disabled={isUploadingExtra}
                className="hidden"
                onChange={(e) => {
                  if (queueCoordinatorRef.current.isRunning()) return;
                  const files = e.target.files;
                  if (!files || files.length === 0) return;
                  const allFiles = Array.from(files);
                  if (allFiles.length > 20) {
                    showToast?.(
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
            <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
              <input
                type="text"
                value={initExtraUrlInput}
                aria-invalid={Boolean(extraUrlInputError || extraFieldError)}
                onChange={(e) => {
                  setInitExtraUrlInput(e.target.value);
                  if (extraUrlInputError) setExtraUrlInputError(null);
                }}
                placeholder={lang === 'mr' ? 'किंवा फोटो लिंक टाका (https://...)...' : 'Or paste photo link (https://...)...'}
                className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg ${
                  extraUrlInputError || extraFieldError ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = initExtraUrlInput.trim();
                  if (!trimmed) {
                    setExtraUrlInputError(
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
                    setExtraUrlInputError(err);
                    return;
                  }
                  setExtraUrlInputError(null);
                  setInitExtraImages((prev) => [...prev, trimmed]);
                  setInitExtraUrlInput('');
                }}
                className="px-2.5 py-1.5 bg-[#244A3A] text-white text-xs font-bold rounded-lg shrink-0 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
          <InlineFieldError message={coverFieldError} />
          <InlineFieldError message={extraUrlInputError || extraFieldError} />
          {initExtraImages.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {initExtraImages.map((u, idx) => (
                <div key={idx} className="relative">
                  <img
                    src={resolveMediaUrl(u)}
                    alt=""
                    className="w-16 h-12 object-cover rounded-md border border-[#D8CEBE]"
                  />
                  <span className="absolute bottom-0.5 left-0.5 bg-black/70 text-white text-[9px] px-1 rounded">
                    #{idx + 2}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setInitExtraImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute -top-1 -right-1 bg-[#8F3426] text-white rounded-full p-0.5 cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <MultiFileUploadQueue
        lang={lang}
        items={queueItems}
        isUploading={isUploadingExtra}
        onRetryItem={handleRetryItem}
        onRetryAllFailed={handleRetryAllFailed}
        onCancel={handleCancelExtra}
        onClearDone={() => setQueueItems((prev) => prev.filter((i) => i.status !== 'done'))}
      />
    </div>
  );
};
