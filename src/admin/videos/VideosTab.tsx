import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { VideoItem, CategoryKey } from '../../types';
import {
  getYouTubeThumbnail,
  isYouTubeUrl,
  isUploadedVideoPath,
  validateVideoSourceUrl,
  VideoSourceChoice,
} from '../../utils/youtube';
import { VideoForm } from './VideoForm';
import { VideoList } from './VideoList';
import { VideoPreviewModal } from './VideoPreviewModal';
import { useConfirm } from '../shared/useConfirm';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { applyCoverUrlInput, resolveCoverImageForSave } from '../shared/coverImageState';
import { validateImageSourceUrl, validateRequiredText } from '../../utils/adminValidation';

interface VideosTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export const VideosTab: React.FC<VideosTabProps> = ({ lang, showToast }) => {
  const { confirmDelete, confirmDiscard } = useConfirm();
  const { state, addVideoItem, updateVideoItem, deleteVideoItem } = useSanstha();

  // --- VIDEO FORM STATE (Dual Source Support + Create + Edit + Cover Image Upload) ---
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const initialVideoRef = useRef<{
    ytUrl: string;
    vidTitle: string;
    vidTitleEn: string;
    vidCategory: CategoryKey;
    vidDesc: string;
    vidDescEn: string;
    vidCoverUrl: string;
    vidFeatured: boolean;
    vidPublished: boolean;
  } | null>(null);
  const [videoSourceType, setVideoSourceType] = useState<VideoSourceChoice>('youtube');
  const [ytUrl, setYtUrl] = useState('');
  const [videoUrlError, setVideoUrlError] = useState<string | null>(null);
  const [vidTitle, setVidTitle] = useState('');
  const [vidTitleEn, setVidTitleEn] = useState('');
  const [vidCategory, setVidCategory] = useState<CategoryKey>('शिक्षण');
  const [vidDesc, setVidDesc] = useState('');
  const [vidDescEn, setVidDescEn] = useState('');
  const [vidCoverUrl, setVidCoverUrl] = useState('');
  const [isVidCoverCleared, setIsVidCoverCleared] = useState(false);
  const [vidFeatured, setVidFeatured] = useState(true);
  const [vidPublished, setVidPublished] = useState(true);
  const [vidDurationSeconds, setVidDurationSeconds] = useState<number>(180);
  const [vidDurationFormatted, setVidDurationFormatted] = useState<string>('०३:००');
  const [vidDurationFormattedEn, setVidDurationFormattedEn] = useState<string>('03:00');
  const [isUploadingVideo, setIsUploadingVideo] = useState<boolean>(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState<number>(0);
  const [isSavingVideo, setIsSavingVideo] = useState(false);
  const [isDeletingVideoId, setIsDeletingVideoId] = useState<string | null>(null);
  const [isTogglingPublishVideoId, setIsTogglingPublishVideoId] = useState<string | null>(null);

  // Preview video state
  const [previewVideo, setPreviewVideo] = useState<VideoItem | null>(null);
  const [videoFieldErrors, setVideoFieldErrors] = useState<
    Record<'title' | 'coverUrl', string | undefined>
  >({ title: undefined, coverUrl: undefined });

  const resetVideoForm = () => {
    setEditingVideoId(null);
    initialVideoRef.current = null;
    setVideoSourceType('youtube');
    setYtUrl('');
    setVideoUrlError(null);
    setVideoFieldErrors({ title: undefined, coverUrl: undefined });
    setVidTitle('');
    setVidTitleEn('');
    setVidCategory('शिक्षण');
    setVidDesc('');
    setVidDescEn('');
    setVidCoverUrl('');
    setIsVidCoverCleared(false);
    setVidFeatured(false);
    setVidPublished(true);
    setVidDurationSeconds(180);
    setVidDurationFormatted('०३:००');
    setVidDurationFormattedEn('03:00');
    setIsUploadingVideo(false);
    setVideoUploadProgress(0);
  };

  const isVideoDirty = (): boolean => {
    if (!editingVideoId || !initialVideoRef.current) return false;
    const b = initialVideoRef.current;
    return (
      ytUrl !== b.ytUrl ||
      vidTitle !== b.vidTitle ||
      vidTitleEn !== b.vidTitleEn ||
      vidCategory !== b.vidCategory ||
      vidDesc !== b.vidDesc ||
      vidDescEn !== b.vidDescEn ||
      vidCoverUrl !== b.vidCoverUrl ||
      vidFeatured !== b.vidFeatured ||
      vidPublished !== b.vidPublished
    );
  };

  const startEditVideo = async (v: VideoItem) => {
    if (editingVideoId && editingVideoId !== v.id && isVideoDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    const rawUrl = v.videoUrl || '';
    initialVideoRef.current = {
      ytUrl: rawUrl,
      vidTitle: v.title || '',
      vidTitleEn: v.titleEn || '',
      vidCategory: v.category,
      vidDesc: v.description || '',
      vidDescEn: v.descriptionEn || '',
      vidCoverUrl: v.thumbnailUrl || '',
      vidFeatured: Boolean(v.featured),
      vidPublished: v.published !== false,
    };
    setEditingVideoId(v.id);
    setYtUrl(rawUrl);
    setVideoSourceType(isYouTubeUrl(rawUrl) ? 'youtube' : isUploadedVideoPath(rawUrl) ? 'upload' : 'direct');
    setVideoUrlError(null);
    setVidTitle(v.title || '');
    setVidTitleEn(v.titleEn || '');
    setVidCategory(v.category);
    setVidDesc(v.description || '');
    setVidDescEn(v.descriptionEn || '');
    setVidCoverUrl(v.thumbnailUrl || '');
    setIsVidCoverCleared(false);
    setVidFeatured(Boolean(v.featured));
    setVidPublished(v.published !== false);
    setVidDurationSeconds(v.durationSeconds ?? 180);
    setVidDurationFormatted(v.durationFormatted ?? '०३:००');
    setVidDurationFormattedEn(v.durationFormattedEn ?? '03:00');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditVideo = async () => {
    if (isVideoDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    resetVideoForm();
  };

  const handleSelectVideoSource = (newSource: VideoSourceChoice) => {
    setVideoSourceType(newSource);
    if (ytUrl.trim()) {
      const result = validateVideoSourceUrl(ytUrl.trim(), newSource);
      if (!result.isValid) {
        setVideoUrlError(lang === 'mr' ? result.errorMr || null : result.errorEn || null);
      } else {
        setVideoUrlError(null);
      }
    } else {
      setVideoUrlError(null);
    }
  };

  const handleVideoUrlChange = (newUrl: string) => {
    setYtUrl(newUrl);
    if (newUrl.trim()) {
      const result = validateVideoSourceUrl(newUrl.trim(), videoSourceType);
      if (!result.isValid) {
        setVideoUrlError(lang === 'mr' ? result.errorMr || null : result.errorEn || null);
      } else {
        setVideoUrlError(null);
      }
    } else {
      setVideoUrlError(null);
    }
  };

  const handleVidCoverUrlChange = (nextUrl: string) => {
    const next = applyCoverUrlInput(nextUrl, isVidCoverCleared);
    setVidCoverUrl(next.url);
    setIsVidCoverCleared(next.cleared);
  };

  const handleClearVidCover = () => {
    setVidCoverUrl('');
    setIsVidCoverCleared(true);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingVideo || isUploadingVideo) return;

    if (isUploadingVideo) {
      showToast(lang === 'mr' ? 'व्हिडिओ अजून अपलोड होत आहे. कृपया प्रतीक्षा करा.' : 'Video is still uploading. Please wait.');
      return;
    }

    const titleErr =
      validateRequiredText(vidTitle, lang, 'व्हिडिओ शीर्षक (मराठी)', 'Video Title (Marathi)', 255) ||
      undefined;
    const coverErr =
      validateImageSourceUrl(vidCoverUrl, lang, {
        required: false,
        maxLength: 500,
        labelMr: 'कव्हर फोटो लिंक',
        labelEn: 'Cover Photo URL',
      }) || undefined;

    setVideoFieldErrors({ title: titleErr, coverUrl: coverErr });

    if (titleErr) {
      showToast(titleErr, 'error');
      return;
    }

    if (!ytUrl.trim()) {
      const missingUrlErr = lang === 'mr' ? 'कृपया व्हिडिओ लिंक प्रविष्ट करा किंवा फाईल अपलोड करा.' : 'Please enter a video URL or upload a file.';
      setVideoUrlError(missingUrlErr);
      showToast(missingUrlErr, 'error');
      return;
    }

    const validation = validateVideoSourceUrl(ytUrl.trim(), videoSourceType);
    if (!validation.isValid) {
      setVideoUrlError(lang === 'mr' ? validation.errorMr || null : validation.errorEn || null);
      showToast(lang === 'mr' ? validation.errorMr || 'अवैध व्हिडिओ लिंक.' : validation.errorEn || 'Invalid video link.');
      return;
    }

    if (coverErr) {
      showToast(coverErr, 'error');
      return;
    }

    const existing = editingVideoId ? state.videos.find((v) => v.id === editingVideoId) : null;
    const coverTrimmed = vidCoverUrl.trim();

    const ytAutoThumb = isYouTubeUrl(ytUrl.trim()) ? getYouTubeThumbnail(ytUrl.trim()) || '' : '';
    const resolvedCover =
      resolveCoverImageForSave({
        coverUrl: coverTrimmed,
        isCleared: isVidCoverCleared,
        isEditing: Boolean(editingVideoId),
        existingCoverUrl: existing?.thumbnailUrl,
        createFallbackUrl: ytAutoThumb || undefined,
        emptyClearedValue: '',
        emptyUntouchedValue: ytAutoThumb || undefined,
        createClearedValue: '',
      }) ?? '';

    const payload = {
      title: vidTitle.trim(),
      titleEn: vidTitleEn.trim(),
      description: vidDesc.trim() || (existing?.description ?? vidTitle.trim()),
      descriptionEn: vidDescEn.trim(),
      category: vidCategory,
      durationSeconds: vidDurationSeconds,
      durationFormatted: vidDurationFormatted,
      durationFormattedEn: vidDurationFormattedEn,
      videoUrl: ytUrl.trim(),
      thumbnailUrl: resolvedCover,
      date: existing?.date || new Date().toISOString().split('T')[0],
      published: vidPublished,
      featured: vidFeatured,
      relatedActivityTitle: existing?.relatedActivityTitle,
    };

    setIsSavingVideo(true);
    try {
      if (editingVideoId) {
        const res = await updateVideoItem(editingVideoId, payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'व्हिडिओ माहिती अद्ययावत केली!' : 'Video updated successfully!');
          resetVideoForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'व्हिडिओ अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update video.'), 'error');
        }
      } else {
        const res = await addVideoItem(payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'व्हिडिओ यशस्वीरित्या जतन केला!' : 'Video saved successfully!');
          resetVideoForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'व्हिडिओ जतन करण्यात त्रुटी आली.' : 'Failed to save video.'), 'error');
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'), 'error');
    } finally {
      setIsSavingVideo(false);
    }
  };

  const handleTogglePublish = async (v: VideoItem) => {
    const newPub = v.published === false ? true : false;
    setIsTogglingPublishVideoId(v.id);
    try {
      const res = await updateVideoItem(v.id, { published: newPub });
      if (res.success) {
        showToast(
          newPub
            ? (lang === 'mr' ? 'व्हिडिओ प्रकाशित केला!' : 'Video published!')
            : (lang === 'mr' ? 'व्हिडिओ अप्रकाशित केला.' : 'Video unpublished.')
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update publication status.'));
      }
    } finally {
      setIsTogglingPublishVideoId(null);
    }
  };

  const handleDeleteVideo = async (v: VideoItem) => {
    const ok = await confirmDelete(v.title, lang);
    if (!ok) return;

    setIsDeletingVideoId(v.id);
    try {
      const res = await deleteVideoItem(v.id);
      if (res.success) {
        showToast(lang === 'mr' ? 'व्हिडिओ यशस्वीरित्या हटवला.' : 'Video deleted successfully.');
      } else {
        showToast(res.error || (lang === 'mr' ? 'व्हिडिओ हटवता आला नाही.' : 'Failed to delete video.'));
      }
    } finally {
      setIsDeletingVideoId(null);
    }
  };

  useRegisterWorkspaceDirty('videos', 'form', () =>
    isVideoDirty() ||
    (!editingVideoId &&
      Boolean(vidTitle.trim() || ytUrl.trim() || vidDesc.trim() || vidCoverUrl.trim()))
  );

  return (
    <div className="space-y-6">
      <VideoForm
        lang={lang}
        editingVideoId={editingVideoId}
        videoSourceType={videoSourceType}
        ytUrl={ytUrl}
        videoUrlError={videoUrlError}
        fieldErrors={videoFieldErrors}
        vidTitle={vidTitle}
        vidTitleEn={vidTitleEn}
        vidCategory={vidCategory}
        vidDesc={vidDesc}
        vidDescEn={vidDescEn}
        vidCoverUrl={vidCoverUrl}
        vidFeatured={vidFeatured}
        vidPublished={vidPublished}
        isSavingVideo={isSavingVideo}
        isUploadingVideo={isUploadingVideo}
        setIsUploadingVideo={setIsUploadingVideo}
        videoUploadProgress={videoUploadProgress}
        setVideoUploadProgress={setVideoUploadProgress}
        onDurationDetermined={(sec, mr, en) => {
          setVidDurationSeconds(sec);
          setVidDurationFormatted(mr);
          setVidDurationFormattedEn(en);
        }}
        onCancelEdit={handleCancelEditVideo}
        onSelectVideoSource={handleSelectVideoSource}
        onVideoUrlChange={handleVideoUrlChange}
        onVidTitleChange={(v) => {
          setVidTitle(v);
          if (videoFieldErrors.title) setVideoFieldErrors((p) => ({ ...p, title: undefined }));
        }}
        onVidTitleEnChange={setVidTitleEn}
        onVidCategoryChange={setVidCategory}
        onVidDescChange={setVidDesc}
        onVidDescEnChange={setVidDescEn}
        onVidCoverUrlChange={(v) => {
          handleVidCoverUrlChange(v);
          if (videoFieldErrors.coverUrl) setVideoFieldErrors((p) => ({ ...p, coverUrl: undefined }));
        }}
        onClearCover={handleClearVidCover}
        onVidFeaturedChange={setVidFeatured}
        onVidPublishedChange={setVidPublished}
        onSubmit={handleSaveVideo}
        showToast={showToast}
      />

      <VideoList
        videos={state.videos}
        lang={lang}
        isTogglingPublishVideoId={isTogglingPublishVideoId}
        isDeletingVideoId={isDeletingVideoId}
        onPreviewVideo={setPreviewVideo}
        onTogglePublish={handleTogglePublish}
        onEditVideo={startEditVideo}
        onDeleteVideo={handleDeleteVideo}
      />

      <VideoPreviewModal
        previewVideo={previewVideo}
        onClose={() => setPreviewVideo(null)}
        lang={lang}
      />
    </div>
  );
};
