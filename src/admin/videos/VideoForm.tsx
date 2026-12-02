import React from 'react';
import { Video, Film, AlertCircle, Upload } from 'lucide-react';
import { CategoryKey } from '../../types';
import { CATEGORIES } from '../shared/categories';
import { readAndCompressImage } from '../shared/readAndCompressImage';
import { getCategoryLabel } from '../../utils/i18n';
import { getYouTubeThumbnail, isYouTubeUrl, VideoSourceChoice } from '../../utils/youtube';
import { AdminFormActions } from '../shared/AdminFormActions';
import { BilingualTextField } from '../shared/BilingualTextField';
import { VideoFileUpload } from './VideoFileUpload';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';

interface VideoFormProps {
  lang: 'mr' | 'en';
  editingVideoId: string | null;
  videoSourceType: VideoSourceChoice;
  ytUrl: string;
  videoUrlError: string | null;
  vidTitle: string;
  vidTitleEn: string;
  vidCategory: CategoryKey;
  vidDesc: string;
  vidDescEn: string;
  vidCoverUrl: string;
  vidFeatured: boolean;
  vidPublished: boolean;
  isSavingVideo: boolean;
  isUploadingVideo?: boolean;
  setIsUploadingVideo?: (uploading: boolean) => void;
  videoUploadProgress?: number;
  setVideoUploadProgress?: (progress: number) => void;
  onDurationDetermined?: (durationSeconds: number, formattedMr: string, formattedEn: string) => void;
  onCancelEdit: () => void;
  onSelectVideoSource: (source: VideoSourceChoice) => void;
  onVideoUrlChange: (url: string) => void;
  onVidTitleChange: (title: string) => void;
  onVidTitleEnChange: (titleEn: string) => void;
  onVidCategoryChange: (category: CategoryKey) => void;
  onVidDescChange: (desc: string) => void;
  onVidDescEnChange: (descEn: string) => void;
  onVidCoverUrlChange: (coverUrl: string) => void;
  onVidFeaturedChange: (featured: boolean) => void;
  onVidPublishedChange: (published: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const VideoForm: React.FC<VideoFormProps> = ({
  lang, editingVideoId, videoSourceType, ytUrl, videoUrlError,
  vidTitle, vidTitleEn, vidCategory, vidDesc, vidDescEn,
  vidCoverUrl, vidFeatured, vidPublished, isSavingVideo,
  isUploadingVideo = false, setIsUploadingVideo, videoUploadProgress = 0,
  setVideoUploadProgress, onDurationDetermined,
  onCancelEdit, onSelectVideoSource, onVideoUrlChange,
  onVidTitleChange, onVidTitleEnChange, onVidCategoryChange,
  onVidDescChange, onVidDescEnChange, onVidCoverUrlChange,
  onVidFeaturedChange, onVidPublishedChange, onSubmit,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
          {editingVideoId
            ? lang === 'mr' ? 'व्हिडिओ संपादित करा (Edit Video)' : 'Edit Video'
            : lang === 'mr' ? 'नवीन व्हिडिओ जोडा (Add Video)' : 'Add Video'}
        </h2>
        {editingVideoId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-semibold text-[#8F3426] underline cursor-pointer"
          >
            {lang === 'mr' ? 'रद्द करा' : 'Cancel Edit'}
          </button>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        {/* Video Source Selector */}
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1.5">
            {lang === 'mr' ? 'व्हिडिओ प्रकार निवडा (Video Source) *' : 'Select Video Source *'}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onSelectVideoSource('youtube')}
              className={`p-3.5 rounded-xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                videoSourceType === 'youtube'
                  ? 'bg-[#EAF2EC] border-[#244A3A] text-[#244A3A] shadow-xs'
                  : 'bg-[#FAF8F3] border-[#D8CEBE] text-[#55635B] hover:border-[#244A3A]/40'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${videoSourceType === 'youtube' ? 'bg-[#244A3A] text-white' : 'bg-[#E2DACB] text-[#55635B]'}`}>
                <Video className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-sm">{lang === 'mr' ? 'YouTube व्हिडिओ' : 'YouTube Video'}</div>
                <div className="text-[11px] text-[#6E7B73]">watch, embed, shorts</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectVideoSource('direct')}
              className={`p-3.5 rounded-xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                videoSourceType === 'direct'
                  ? 'bg-[#EAF2EC] border-[#244A3A] text-[#244A3A] shadow-xs'
                  : 'bg-[#FAF8F3] border-[#D8CEBE] text-[#55635B] hover:border-[#244A3A]/40'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${videoSourceType === 'direct' ? 'bg-[#244A3A] text-white' : 'bg-[#E2DACB] text-[#55635B]'}`}>
                <Film className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-sm">{lang === 'mr' ? 'थेट व्हिडिओ लिंक (MP4)' : 'Direct Video Link'}</div>
                <div className="text-[11px] text-[#6E7B73]">.mp4, .webm, .mov</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectVideoSource('upload')}
              className={`p-3.5 rounded-xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                videoSourceType === 'upload'
                  ? 'bg-[#EAF2EC] border-[#244A3A] text-[#244A3A] shadow-xs'
                  : 'bg-[#FAF8F3] border-[#D8CEBE] text-[#55635B] hover:border-[#244A3A]/40'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${videoSourceType === 'upload' ? 'bg-[#244A3A] text-white' : 'bg-[#E2DACB] text-[#55635B]'}`}>
                <Upload className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-sm">{lang === 'mr' ? 'व्हिडिओ फाइल अपलोड' : 'Upload File'}</div>
                <div className="text-[11px] text-[#6E7B73]">.mp4, १०० MB, ५ मि.</div>
              </div>
            </button>
          </div>
        </div>

        {/* Video Source Input or File Uploader */}
        {videoSourceType === 'upload' ? (
          <div className="space-y-4">
            <VideoFileUpload
              lang={lang}
              videoUrl={ytUrl}
              onVideoUrlChange={onVideoUrlChange}
              onDurationDetermined={onDurationDetermined}
              isUploading={isUploadingVideo}
              setIsUploading={setIsUploadingVideo || (() => {})}
              uploadProgress={videoUploadProgress}
              setUploadProgress={setVideoUploadProgress || (() => {})}
            />
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">{lang === 'mr' ? 'विभाग (Category) *' : 'Category *'}</label>
              <select
                value={vidCategory}
                onChange={(e) => onVidCategoryChange(e.target.value as CategoryKey)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{getCategoryLabel(cat, lang)}</option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">
                {videoSourceType === 'youtube'
                  ? lang === 'mr' ? 'YouTube व्हिडिओ लिंक *' : 'YouTube Video Link *'
                  : lang === 'mr' ? 'थेट व्हिडिओ फाईल लिंक (MP4/WebM) *' : 'Direct Video Link (MP4/WebM) *'}
              </label>
              <input
                type="url"
                required
                value={ytUrl}
                onChange={(e) => onVideoUrlChange(e.target.value)}
                placeholder={videoSourceType === 'youtube' ? 'https://www.youtube.com/watch?v=VIDEO_ID' : 'https://example.com/videos/community-event.mp4'}
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${videoUrlError ? 'border-red-500 focus:border-red-500' : 'border-[#D8CEBE] focus:border-[#244A3A]'}`}
              />
              <p className="text-[11px] text-[#6E7B73] mt-1">
                {videoSourceType === 'youtube'
                  ? lang === 'mr' ? 'मानक watch, youtu.be, embed किंवा shorts लिंक्स समर्थित आहेत.' : 'Supports standard watch, youtu.be, embed, and shorts links.'
                  : lang === 'mr' ? 'थेट .mp4, .webm, .mov किंवा .m4v फाईलची थेट HTTPS लिंक टाका.' : 'Enter a direct HTTPS link ending with .mp4, .webm, .mov, or .m4v.'}
              </p>
              {videoUrlError && (
                <div className="text-[11px] text-[#8F3426] flex items-center gap-1 mt-1 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{videoUrlError}</span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#244A3A] mb-1">{lang === 'mr' ? 'विभाग (Category) *' : 'Category *'}</label>
              <select
                value={vidCategory}
                onChange={(e) => onVidCategoryChange(e.target.value as CategoryKey)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{getCategoryLabel(cat, lang)}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Bilingual Titles */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'व्हिडिओ शीर्षक (मराठी) *' : 'Video Title (Marathi) *'}
          labelEn={lang === 'mr' ? 'व्हिडिओ शीर्षक (इंग्रजी / English)' : 'Video Title (English)'}
          valueMr={vidTitle}
          onChangeMr={onVidTitleChange}
          valueEn={vidTitleEn}
          onChangeEn={onVidTitleEnChange}
          placeholderMr={lang === 'mr' ? 'उदा. CSC बाल विद्यालय उपक्रम व्हिडिओ' : 'Enter Marathi title'}
          placeholderEn="e.g. CSC Bal Vidyalaya Joyful Learning Documentary"
          requiredMr
          inputClassName="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
        />

        {/* Bilingual Descriptions */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'व्हिडिओ माहिती (मराठी)' : 'Description (Marathi)'}
          labelEn={lang === 'mr' ? 'व्हिडिओ माहिती (इंग्रजी / English)' : 'Description (English)'}
          valueMr={vidDesc}
          onChangeMr={onVidDescChange}
          valueEn={vidDescEn}
          onChangeEn={onVidDescEnChange}
          placeholderMr={lang === 'mr' ? 'व्हिडिओविषयी संक्षिप्त मराठी माहिती...' : 'Short Marathi description...'}
          placeholderEn="Short English description..."
          multiline
          rows={2}
          inputClassName="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
        />

        {/* Cover Image Upload for Video */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#244A3A]">
            {lang === 'mr' ? 'व्हिडिओ कव्हर फोटो (Cover Photo)' : 'Video Cover Photo (Upload File or Link)'}
          </label>
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#EAF2EC] text-[#244A3A] border border-[#C5DDD0] rounded-xl text-xs font-bold cursor-pointer hover:bg-[#d8e8dc] shrink-0">
              <Upload className="w-4 h-4" />
              <span>{lang === 'mr' ? 'कव्हर फोटो निवडा' : 'Upload Cover Image'}</span>
              <input
                type="file"
                accept={IMAGE_INPUT_ACCEPT}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const dataUrl = await readAndCompressImage(file);
                    onVidCoverUrlChange(dataUrl);
                  }
                }}
              />
            </label>
            <input
              type="text"
              value={vidCoverUrl}
              onChange={(e) => onVidCoverUrlChange(e.target.value)}
              placeholder={lang === 'mr' ? 'किंवा कव्हर फोटोची लिंक टाका' : 'Or paste cover image link'}
              className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          {(vidCoverUrl || (isYouTubeUrl(ytUrl) && getYouTubeThumbnail(ytUrl))) && (
            <div className="flex items-center gap-3 pt-1">
              <img
                src={vidCoverUrl || (isYouTubeUrl(ytUrl) ? getYouTubeThumbnail(ytUrl) || '' : '')}
                alt="Video cover preview"
                className="w-28 h-16 object-cover rounded-lg border border-[#D8CEBE]"
              />
              {vidCoverUrl && (
                <button
                  type="button"
                  onClick={() => onVidCoverUrlChange('')}
                  className="text-xs text-[#8F3426] underline cursor-pointer"
                >
                  {lang === 'mr' ? 'कव्हर फोटो काढा' : 'Clear Cover'}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#244A3A] cursor-pointer">
            <input
              type="checkbox"
              checked={vidFeatured}
              onChange={(e) => onVidFeaturedChange(e.target.checked)}
              className="rounded text-[#244A3A]"
            />
            <span>{lang === 'mr' ? 'मुख्यपृष्ठावर (Homepage) प्रमुख व्हिडिओ म्हणून दाखवा' : 'Feature this video on the Homepage'}</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#244A3A] cursor-pointer">
            <input
              type="checkbox"
              checked={vidPublished}
              disabled={isUploadingVideo}
              onChange={(e) => onVidPublishedChange(e.target.checked)}
              className="rounded text-[#244A3A] disabled:opacity-50"
            />
            <span>{lang === 'mr' ? 'वेबसाइटवर प्रकाशित करा (Publish on website)' : 'Publish on website'}</span>
          </label>
        </div>

        <div>
          <AdminFormActions
            isSaving={isSavingVideo || isUploadingVideo}
            isEditing={Boolean(editingVideoId)}
            lang={lang}
            savingTextMr={isUploadingVideo ? 'व्हिडिओ अपलोड होत आहे...' : undefined}
            savingTextEn={isUploadingVideo ? 'Uploading video...' : undefined}
            submitButtonClassName="inline-flex items-center gap-2 px-6 py-3 bg-[#244A3A] hover:bg-[#183328] disabled:opacity-60 text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          />
        </div>
      </form>
    </div>
  );
};
