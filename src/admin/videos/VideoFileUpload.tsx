import React, { useState, useRef } from 'react';
import {
  Upload,
  Film,
  XCircle,
  AlertCircle,
  Loader2,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { uploadVideo } from '../../api/upload';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { VIDEO_INPUT_ACCEPT } from '../shared/constants';
import {
  checkVideoFileType,
  checkVideoFileSize,
  checkVideoDuration,
  formatDurationBilingual,
} from './videoFileChecks';
import { formatFileSize } from '../media/mediaUtils';
import { isUploadedVideoPath } from '../../utils/youtube';

export interface VideoFileUploadProps {
  lang: 'mr' | 'en';
  videoUrl: string;
  onVideoUrlChange: (url: string) => void;
  onDurationDetermined?: (durationSeconds: number, formattedMr: string, formattedEn: string) => void;
  isUploading: boolean;
  setIsUploading: (uploading: boolean) => void;
  uploadProgress: number;
  setUploadProgress: (progress: number) => void;
}

export const VideoFileUpload: React.FC<VideoFileUploadProps> = ({
  lang,
  videoUrl,
  onVideoUrlChange,
  onDurationDetermined,
  isUploading,
  setIsUploading,
  uploadProgress,
  setUploadProgress,
}) => {
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [selectedFileSize, setSelectedFileSize] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isUploaded = Boolean(videoUrl && isUploadedVideoPath(videoUrl));

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsUploading(false);
    setUploadProgress(0);
    setErrorMessage(lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveVideo = () => {
    if (isUploading) {
      handleCancelUpload();
    }
    onVideoUrlChange('');
    setSelectedFileName('');
    setSelectedFileSize(null);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);

    // 1. Check file type (.mp4)
    const typeErr = checkVideoFileType(file);
    if (typeErr) {
      setErrorMessage(lang === 'mr' ? typeErr.mr : typeErr.en);
      e.target.value = '';
      return;
    }

    // 2. Check file size (max 100 MB)
    const sizeErr = checkVideoFileSize(file.size);
    if (sizeErr) {
      setErrorMessage(lang === 'mr' ? sizeErr.mr : sizeErr.en);
      e.target.value = '';
      return;
    }

    setSelectedFileName(file.name);
    setSelectedFileSize(file.size);

    // 3. Inspect video duration via a temporary metadata-only video element
    const objectUrl = URL.createObjectURL(file);
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = objectUrl;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      tempVideo.removeAttribute('src');
      tempVideo.load();
    };

    tempVideo.onloadedmetadata = async () => {
      const durationSeconds = tempVideo.duration;
      cleanup();

      const durationErr = checkVideoDuration(durationSeconds);
      if (durationErr) {
        setErrorMessage(lang === 'mr' ? durationErr.mr : durationErr.en);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      if (onDurationDetermined) {
        const { seconds, formattedMr, formattedEn } = formatDurationBilingual(durationSeconds);
        onDurationDetermined(seconds, formattedMr, formattedEn);
      }

      // 4. Proceed to upload
      startUpload(file);
    };

    tempVideo.onerror = () => {
      cleanup();
      setErrorMessage(
        lang === 'mr'
          ? 'व्हिडिओ फाइल वाचण्यात त्रुटी आली. कृपया वैध MP4 निवडा.'
          : 'Failed to inspect video duration. Please choose a valid MP4 file.'
      );
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
  };

  const startUpload = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    setErrorMessage(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await uploadVideo(
        file,
        (percent) => setUploadProgress(percent),
        controller.signal
      );
      onVideoUrlChange(result.url);
      setSelectedFileName(result.filename);
      setSelectedFileSize(result.size);
      setIsUploading(false);
      setUploadProgress(100);
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        return;
      }
      setIsUploading(false);
      setUploadProgress(0);
      const errMsg = formatUploadErrorMessage(err, lang);
      setErrorMessage(errMsg || (lang === 'mr' ? 'अपलोड अयशस्वी झाले.' : 'Upload failed.'));
    } finally {
      abortControllerRef.current = null;
    }
  };

  const displayName = selectedFileName || (videoUrl ? videoUrl.split('/').pop() || videoUrl : '');

  return (
    <div className="space-y-3">
      {/* Upload State / Controls */}
      {!isUploaded && !isUploading && (
        <div className="border-2 border-dashed border-[#D8CEBE] hover:border-[#244A3A] transition-colors rounded-2xl p-5 bg-[#FAF8F3] text-center">
          <input
            ref={fileInputRef}
            type="file"
            accept={VIDEO_INPUT_ACCEPT}
            onChange={handleFileSelected}
            className="hidden"
            id="admin-video-file-input"
          />
          <label
            htmlFor="admin-video-file-input"
            className="flex flex-col items-center justify-center cursor-pointer space-y-2 select-none"
          >
            <div className="w-12 h-12 rounded-full bg-[#EAF2EC] text-[#244A3A] flex items-center justify-center">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs sm:text-sm font-bold text-[#244A3A] underline block">
                {lang === 'mr' ? 'MP4 व्हिडिओ फाइल निवडा (Choose File)' : 'Select MP4 Video File'}
              </span>
              <span className="text-[11px] text-[#6E7B73] block mt-0.5">
                {lang === 'mr'
                  ? 'केवळ .mp4 | कमाल आकार: १०० MB | कमाल कालावधी: ५ मिनिटे'
                  : 'MP4 only | Max size: 100 MB | Max duration: 5 minutes'}
              </span>
            </div>
          </label>
        </div>
      )}

      {/* Progress Bar during active upload */}
      {isUploading && (
        <div className="bg-[#FAF8F3] border border-[#D8CEBE] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#244A3A] flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
              <span>{lang === 'mr' ? 'व्हिडिओ अपलोड होत आहे...' : 'Uploading video...'}</span>
            </span>
            <span className="font-mono font-bold text-[#244A3A]">{uploadProgress}%</span>
          </div>

          <div className="w-full h-2.5 bg-[#E2DACB] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#244A3A] transition-all duration-150 rounded-full"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-[#6E7B73] truncate max-w-[220px]">
              {selectedFileName}
            </span>
            <button
              type="button"
              onClick={handleCancelUpload}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8F3426] hover:underline cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'रद्द करा (Cancel)' : 'Cancel'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Display uploaded file status */}
      {isUploaded && !isUploading && (
        <div className="bg-[#EAF2EC] border border-[#C5DDD0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#244A3A] text-white flex items-center justify-center shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#244A3A] truncate">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{displayName}</span>
              </div>
              <div className="text-[11px] text-[#55635B] font-mono flex items-center gap-2 mt-0.5">
                {selectedFileSize ? <span>{formatFileSize(selectedFileSize)}</span> : null}
                <span className="text-gray-400 truncate max-w-[200px]">{videoUrl}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="admin-video-file-input-replace"
              className="px-3 py-1.5 bg-white border border-[#244A3A] text-[#244A3A] rounded-lg text-xs font-bold hover:bg-[#FAF8F3] cursor-pointer"
            >
              {lang === 'mr' ? 'बदला (Replace)' : 'Replace'}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept={VIDEO_INPUT_ACCEPT}
              onChange={handleFileSelected}
              className="hidden"
              id="admin-video-file-input-replace"
            />
            <button
              type="button"
              onClick={handleRemoveVideo}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#8F3426]/10 text-[#8F3426] rounded-lg text-xs font-bold hover:bg-[#8F3426]/20 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'हटवा' : 'Delete'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="text-xs text-[#8F3426] flex items-center gap-1.5 p-2.5 bg-red-50 border border-red-200 rounded-xl font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
