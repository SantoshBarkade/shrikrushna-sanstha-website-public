import React from 'react';
import { Upload, Loader2, AlertCircle, X, User } from 'lucide-react';
import { ApiClient } from '../../api';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import {
  formatOfficialPreviewAlt,
  getOfficialInitials,
} from '../../utils/officialUtils';
import { InlineFieldError } from '../shared/InlineFieldError';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface OfficialsPhotoFieldProps {
  lang: 'mr' | 'en';
  offName: string;
  offNameEn: string;
  offImageUrl: string;
  setOffImageUrl: (url: string) => void;
  onClearPhoto?: () => void;
  photoUrlFieldError?: string | null;
  offPhotoSource: 'upload' | 'url';
  setOffPhotoSource: (s: 'upload' | 'url') => void;
  isUploadingOffPhoto: boolean;
  setIsUploadingOffPhoto: (b: boolean) => void;
  offPhotoUploadProgress: number;
  setOffPhotoUploadProgress: (n: number) => void;
  offPhotoUploadError: string | null;
  setOffPhotoUploadError: (e: string | null) => void;
  offPendingPreview: string | null;
  setOffPendingPreview: (p: string | null) => void;
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export const OfficialsPhotoField: React.FC<OfficialsPhotoFieldProps> = ({
  lang,
  offName,
  offNameEn,
  offImageUrl,
  setOffImageUrl,
  onClearPhoto,
  photoUrlFieldError,
  offPhotoSource,
  setOffPhotoSource,
  isUploadingOffPhoto,
  setIsUploadingOffPhoto,
  offPhotoUploadProgress,
  setOffPhotoUploadProgress,
  offPhotoUploadError,
  setOffPhotoUploadError,
  offPendingPreview,
  setOffPendingPreview,
  showToast,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label className="block text-xs font-bold text-[#244A3A]">
          {lang === 'mr' ? 'पदाधिकाऱ्याचा फोटो (Official Photo)' : 'Official Photo'}
        </label>
        <div className="inline-flex p-1 bg-[#EFECE4] rounded-xl text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setOffPhotoSource('upload');
              setOffPhotoUploadError(null);
            }}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
              offPhotoSource === 'upload'
                ? 'bg-[#244A3A] text-white shadow-xs font-bold'
                : 'text-[#55635B] hover:text-[#244A3A]'
            }`}
          >
            {lang === 'mr' ? 'फाइल अपलोड करा' : 'Upload File'}
          </button>
          <button
            type="button"
            onClick={() => {
              setOffPhotoSource('url');
              setOffPhotoUploadError(null);
            }}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
              offPhotoSource === 'url'
                ? 'bg-[#244A3A] text-white shadow-xs font-bold'
                : 'text-[#55635B] hover:text-[#244A3A]'
            }`}
          >
            {lang === 'mr' ? 'बाह्य URL टाका' : 'External URL'}
          </button>
        </div>
      </div>

      {offPhotoSource === 'upload' ? (
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <label
              className={`inline-flex items-center gap-2 px-4 py-2.5 bg-[#EAF2EC] text-[#244A3A] border border-[#C5DDD0] rounded-xl text-xs font-bold cursor-pointer hover:bg-[#d8e8dc] shrink-0 transition-colors ${
                isUploadingOffPhoto ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''
              }`}
            >
              {isUploadingOffPhoto ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#244A3A]" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>
                {isUploadingOffPhoto
                  ? (lang === 'mr' ? 'अपलोड होत आहे...' : 'Uploading...')
                  : (lang === 'mr' ? 'कॉम्प्युटरमधून फोटो निवडा' : 'Choose Local Photo')}
              </span>
              <input
                type="file"
                accept={IMAGE_INPUT_ACCEPT}
                className="hidden"
                disabled={isUploadingOffPhoto}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;

                  setOffPhotoUploadError(null);
                  setIsUploadingOffPhoto(true);
                  setOffPhotoUploadProgress(0);

                  const localBlobUrl = URL.createObjectURL(file);
                  setOffPendingPreview(localBlobUrl);

                  try {
                    const res = await ApiClient.uploadImage(file, (percent) => {
                      setOffPhotoUploadProgress(percent);
                    });
                    if (res?.url) {
                      setOffImageUrl(res.url);
                      setOffPhotoUploadError(null);
                      showToast(
                        lang === 'mr'
                          ? 'फोटो यशस्वीरित्या अपलोड झाला!'
                          : 'Photo uploaded successfully!'
                      );
                    }
                  } catch (err: unknown) {
                    const errMsg = formatUploadErrorMessage(err, lang);
                    setOffPhotoUploadError(errMsg);
                    showToast(errMsg, 'error');
                  } finally {
                    setIsUploadingOffPhoto(false);
                    URL.revokeObjectURL(localBlobUrl);
                    setOffPendingPreview(null);
                    e.target.value = '';
                  }
                }}
              />
            </label>

            <div className="text-[11px] text-[#55635B]">
              {lang === 'mr'
                ? 'समर्थित: JPG, PNG, WebP, GIF (कमाल आकार: ५MB). सर्व्हरवर सुरक्षित साठवले जाईल.'
                : 'Supported: JPG, PNG, WebP (Max 5MB). Stored safely on server.'}
            </div>
          </div>

          {/* Progress Bar */}
          {isUploadingOffPhoto && (
            <div className="w-full bg-[#E2DACB] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#244A3A] h-1.5 transition-all duration-300"
                style={{ width: `${Math.max(offPhotoUploadProgress, 10)}%` }}
              />
            </div>
          )}

          {/* Upload Error */}
          {offPhotoUploadError && (
            <div className="flex items-center gap-2 p-2 bg-[#FBEAE8] border border-[#E8B4AF] rounded-xl text-xs text-[#8F3426]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{offPhotoUploadError}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          <input
            type="url"
            value={offImageUrl}
            aria-invalid={Boolean(photoUrlFieldError)}
            onChange={(e) => {
              setOffImageUrl(e.target.value);
              setOffPhotoUploadError(null);
            }}
            placeholder="https://example.com/photo.jpg"
            className={`w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border rounded-xl focus:outline-none ${
              photoUrlFieldError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
            }`}
          />
          <InlineFieldError message={photoUrlFieldError} />
          <p className="text-[11px] text-[#78827A]">
            {lang === 'mr'
              ? 'केवळ सुरक्षित HTTPS बाह्य लिंक समर्थित आहेत.'
              : 'Only secure HTTPS external image links are accepted.'}
          </p>
        </div>
      )}

      {/* ADM-13: Circular Avatar Preview & Dual Format Inspection */}
      {(offPendingPreview || offImageUrl) ? (
        <div className="pt-2 bg-[#FAF8F3] p-3.5 sm:p-4 rounded-xl border border-[#E2DACB] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2DACB]/60 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#244A3A]">
                {lang === 'mr' ? 'फोटो पूर्वावलोकन (दोन दृश्ये)' : 'Photo Preview (Dual Views)'}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#E2DACB]/60 text-[#55635B]">
                ADM-13
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onClearPhoto) {
                  onClearPhoto();
                } else {
                  setOffImageUrl('');
                }
                setOffPendingPreview(null);
                setOffPhotoUploadError(null);
              }}
              className="text-xs text-[#8F3426] hover:underline cursor-pointer px-2 py-0.5 flex items-center gap-1 self-start sm:self-auto"
              aria-label={lang === 'mr' ? 'फोटो हटवा' : 'Delete photo'}
            >
              <X className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'हटवा' : 'Delete'}</span>
            </button>
          </div>

          {/* Dual Previews: Rectangular + Circular Avatar */}
          <div className="flex flex-wrap items-center gap-5 sm:gap-6">
            {/* 1. Standard Rectangular Preview */}
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-[#D8CEBE] shadow-xs bg-[#244A3A] text-white flex items-center justify-center shrink-0">
                <span className="text-sm font-serif font-bold tracking-wider">
                  {getOfficialInitials(offName, offNameEn)}
                </span>
                <img
                  src={offPendingPreview || resolveMediaUrl(offImageUrl)}
                  alt={formatOfficialPreviewAlt(offName, offNameEn, lang, false)}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <span className="text-[10px] font-bold text-[#55635B] uppercase tracking-wider text-center">
                {lang === 'mr' ? 'आयताकृती' : 'Rectangular'}
              </span>
            </div>

            {/* 2. Circular Avatar Preview (ADM-13) */}
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#244A3A]/25 ring-2 ring-[#B58A4A]/25 shadow-sm bg-[#244A3A] text-white flex items-center justify-center shrink-0">
                <span className="text-sm font-serif font-bold tracking-wider">
                  {getOfficialInitials(offName, offNameEn)}
                </span>
                <img
                  src={offPendingPreview || resolveMediaUrl(offImageUrl)}
                  alt={formatOfficialPreviewAlt(offName, offNameEn, lang, true)}
                  className="absolute inset-0 w-full h-full rounded-full object-cover object-top"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <span className="text-[10px] font-bold text-[#244A3A] uppercase tracking-wider text-center">
                {lang === 'mr' ? 'अवतार दृश्य' : 'Avatar Crop'}
              </span>
              <span
                className="text-[11px] font-serif font-bold text-[#244A3A] truncate max-w-[110px] text-center"
                title={offName || offNameEn}
              >
                {offName || offNameEn || (lang === 'mr' ? 'पदाधिकारी' : 'Official')}
              </span>
            </div>

            {/* Preview Status & Stored URL details */}
            <div className="flex-1 min-w-[180px] bg-white/70 p-2.5 rounded-lg border border-[#E2DACB]/60 text-xs">
              <p className="font-semibold text-[#244A3A] truncate">
                {offPendingPreview
                  ? (lang === 'mr' ? 'अपलोड होत आहे...' : 'Uploading...')
                  : (offImageUrl.startsWith('/backend-php-mysql/')
                    ? (lang === 'mr' ? 'स्थानिक सर्व्हर फोटो साठवला गेला' : 'Server upload ready')
                    : (lang === 'mr' ? 'बाह्य HTTPS फोटो लिंक' : 'External HTTPS photo link'))}
              </p>
              <p className="text-[11px] text-[#78827A] truncate font-mono mt-0.5">
                {offImageUrl || (lang === 'mr' ? 'प्रक्रिया सुरू आहे...' : 'Processing...')}
              </p>
              <p className="text-[10px] text-[#78827A] mt-1.5 leading-relaxed">
                {lang === 'mr'
                  ? 'परिपत्रक अवतार पूर्वावलोकन दाखवतो की सार्वजनिक संकेतस्थळावर पदाधिकाऱ्यांचा चेहरा कसा दिसेल.'
                  : 'Circular preview confirms face framing as displayed on the public leadership board.'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Dignified Placeholder Avatar when no photo selected */
        <div className="pt-2 flex items-center gap-3 bg-[#FAF8F3] p-3 rounded-xl border border-dashed border-[#D8CEBE]">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#E2DACB]/30 border border-[#D8CEBE] flex flex-col items-center justify-center text-[#78827A] shrink-0">
            {offName || offNameEn ? (
              <span className="text-sm font-serif font-bold text-[#244A3A]">
                {getOfficialInitials(offName, offNameEn)}
              </span>
            ) : (
              <User className="w-5 h-5 text-[#78827A]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#55635B]">
              {lang === 'mr' ? 'कोणताही फोटो निवडलेला नाही' : 'No photo selected'}
            </p>
            <p className="text-[11px] text-[#78827A] mt-0.5">
              {lang === 'mr'
                ? 'फोटो निवडल्यावर आयताकृती व परिपत्रक अवतार पूर्वावलोकन येथे दिसेल.'
                : 'Rectangular and circular avatar previews will appear here upon photo selection.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
