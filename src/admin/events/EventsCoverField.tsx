import React from 'react';
import { Loader2, Upload, AlertCircle } from 'lucide-react';
import { ApiClient } from '../../api';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface EventsCoverFieldProps {
  lang: 'mr' | 'en';
  eventCoverUrl: string;
  setEventCoverUrl: (url: string) => void;
  isUploadingEventCover: boolean;
  setIsUploadingEventCover: (uploading: boolean) => void;
  eventCoverUploadProgress: number;
  setEventCoverUploadProgress: (progress: number) => void;
  eventCoverUploadError: string | null;
  setEventCoverUploadError: (error: string | null) => void;
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export const EventsCoverField: React.FC<EventsCoverFieldProps> = ({
  lang,
  eventCoverUrl,
  setEventCoverUrl,
  isUploadingEventCover,
  setIsUploadingEventCover,
  eventCoverUploadProgress,
  setEventCoverUploadProgress,
  eventCoverUploadError,
  setEventCoverUploadError,
  showToast,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-[#244A3A]">
          {lang === 'mr' ? 'मुख्य कव्हर फोटो (Cover Photo)' : 'Main Cover Photo'}
        </label>
        <span className="text-[11px] text-[#55635B]">
          {lang === 'mr' ? 'JPG, PNG, WebP, GIF (कमाल ५ MB)' : 'JPG, PNG, WebP, GIF (Max 5 MB)'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <input
          type="text"
          value={eventCoverUrl}
          onChange={(e) => {
            setEventCoverUrl(e.target.value);
            setEventCoverUploadError(null);
          }}
          placeholder={lang === 'mr' ? 'फोटोची लिंक (https://...) किंवा फाइल निवडून अपलोड करा' : 'Photo link (https://...) or choose file to upload'}
          className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
        />
        <label
          className={`px-4 py-2.5 bg-[#FAF8F3] hover:bg-[#EAE4D7] text-[#244A3A] border border-[#D8CEBE] rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shrink-0 ${
            isUploadingEventCover ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {isUploadingEventCover ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
          ) : (
            <Upload className="w-4 h-4 text-[#B58A4A]" />
          )}
          <span>
            {isUploadingEventCover
              ? lang === 'mr'
                ? `अपलोड होत आहे (${eventCoverUploadProgress}%)`
                : `Uploading (${eventCoverUploadProgress}%)`
              : lang === 'mr'
              ? 'कव्हर फोटो निवडा'
              : 'Upload Cover'}
          </span>
          <input
            type="file"
            accept={IMAGE_INPUT_ACCEPT}
            className="hidden"
            disabled={isUploadingEventCover}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;

              setIsUploadingEventCover(true);
              setEventCoverUploadProgress(15);
              setEventCoverUploadError(null);
              try {
                const res = await ApiClient.uploadImage(
                  file,
                  (pct) => setEventCoverUploadProgress(pct),
                  'events'
                );
                if (res.url) {
                  setEventCoverUrl(res.url);
                  setEventCoverUploadProgress(100);
                  showToast(
                    lang === 'mr'
                      ? 'कव्हर फोटो यशस्वीरित्या अपलोड झाला!'
                      : 'Cover photo uploaded successfully!'
                  );
                } else {
                  throw new Error(
                    lang === 'mr'
                      ? 'सर्व्हरने फोटो URL परत केली नाही.'
                      : 'Server did not return image URL.'
                  );
                }
              } catch (err: unknown) {
                const errMsg = formatUploadErrorMessage(err, lang);
                setEventCoverUploadError(errMsg);
                showToast(errMsg, 'error');
              } finally {
                setIsUploadingEventCover(false);
                e.target.value = '';
              }
            }}
          />
        </label>
        {eventCoverUrl && (
          <button
            type="button"
            onClick={() => {
              setEventCoverUrl('');
              setEventCoverUploadProgress(0);
              setEventCoverUploadError(null);
            }}
            className="px-3 py-2.5 text-xs text-[#8F3426] hover:bg-[#FBECE9] rounded-xl border border-[#F0C4BC] cursor-pointer"
          >
            {lang === 'mr' ? 'हटवा' : 'Delete'}
          </button>
        )}
      </div>

      {/* Cover Progress Bar */}
      {isUploadingEventCover && (
        <div className="w-full bg-[#EAE4D7] rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-[#244A3A] h-full transition-all duration-300"
            style={{ width: `${eventCoverUploadProgress}%` }}
          />
        </div>
      )}

      {/* Cover Error Message */}
      {eventCoverUploadError && (
        <p className="text-xs text-[#8F3426] flex items-center gap-1.5 pt-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{eventCoverUploadError}</span>
        </p>
      )}

      {/* Cover Preview */}
      {eventCoverUrl && (
        <div className="mt-2 flex items-center gap-3 p-2 bg-[#FAF8F3] rounded-xl border border-[#D8CEBE]">
          <img
            src={resolveMediaUrl(eventCoverUrl)}
            alt="Cover Preview"
            className="w-16 h-12 object-cover rounded-lg border border-[#D8CEBE]"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48" viewBox="0 0 64 48"><rect width="64" height="48" fill="%23EAE4D7"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="10" fill="%238C7A6B">Invalid</text></svg>';
            }}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#244A3A] truncate">
              {eventCoverUrl.startsWith('/backend-php-mysql/uploads/')
                ? eventCoverUrl.split('/').pop()
                : eventCoverUrl}
            </p>
            <span className="text-[11px] text-[#55635B]">
              {lang === 'mr' ? '✓ कव्हर फोटो निवडला गेला आहे' : '✓ Cover image attached'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
