import React from 'react';
import {
  Video,
  Film,
  Play,
} from 'lucide-react';
import { VideoItem } from '../../types';
import { getCategoryLabel } from '../../utils/i18n';
import { getYouTubeThumbnail, isYouTubeUrl } from '../../utils/youtube';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { StatusBadge } from '../shared/StatusBadge';
import { AdminRowActions } from '../shared/AdminRowActions';

interface VideoListProps {
  videos: VideoItem[];
  lang: 'mr' | 'en';
  isTogglingPublishVideoId: string | null;
  isDeletingVideoId: string | null;
  onPreviewVideo: (v: VideoItem) => void;
  onTogglePublish: (v: VideoItem) => void;
  onEditVideo: (v: VideoItem) => void;
  onDeleteVideo: (v: VideoItem) => void;
}

export const VideoList: React.FC<VideoListProps> = ({
  videos,
  lang,
  isTogglingPublishVideoId,
  isDeletingVideoId,
  onPreviewVideo,
  onTogglePublish,
  onEditVideo,
  onDeleteVideo,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <h3 className="text-base font-serif font-bold text-[#244A3A]">
        {lang === 'mr'
          ? `सर्व व्हिडिओ (${videos.length})`
          : `All Videos (${videos.length})`}
      </h3>

      {videos.length === 0 ? (
        <div className="p-8 text-center bg-[#FAF8F3] rounded-xl border border-[#E2DACB] text-xs text-[#55635B]">
          {lang === 'mr' ? 'अद्याप कोणताही व्हिडिओ जोडलेला नाही.' : 'No videos saved yet.'}
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map((v) => {
            const isYt = isYouTubeUrl(v.videoUrl);
            const thumb =
              resolveMediaUrl(v.thumbnailUrl) ||
              (isYt ? getYouTubeThumbnail(v.videoUrl) : null) ||
              '';
            return (
              <div
                key={v.id}
                className="p-3.5 bg-[#FAF8F3] rounded-xl border border-[#E2DACB] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={v.title}
                      className="w-24 h-14 object-cover rounded-lg border border-[#D8CEBE] shrink-0 bg-black"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-24 h-14 rounded-lg border border-[#D8CEBE] bg-[#071D43] text-amber-300 flex items-center justify-center shrink-0">
                      <Film className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-serif font-bold text-sm text-[#244A3A] truncate">
                        {lang === 'mr' ? v.title : (v.titleEn || v.title)}
                      </h4>
                      {isYt ? (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-md font-semibold shrink-0">
                          <Video className="w-2.5 h-2.5" />
                          <span>YouTube</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-semibold shrink-0">
                          <Film className="w-2.5 h-2.5" />
                          <span>MP4 / Direct</span>
                        </span>
                      )}
                    </div>
                    {v.titleEn && v.titleEn !== v.title && (
                      <p className="text-xs text-[#6E7B73] truncate">{v.titleEn}</p>
                    )}
                    <div className="flex items-center gap-2 text-[11px] text-[#B58A4A] font-semibold flex-wrap">
                      <span>{getCategoryLabel(v.category, lang)}</span>
                      <StatusBadge
                        published={v.published !== false}
                        lang={lang}
                        className={
                          v.published === false
                            ? 'text-[#8F3426] bg-[#FBECE9] px-1.5 py-0.5 rounded text-[10px] font-semibold border border-red-200'
                            : 'text-[#244A3A] bg-[#EAF2EC] px-1.5 py-0.5 rounded text-[10px] font-semibold border border-[#C5DDD0]'
                        }
                      />
                      {v.featured && (
                        <span className="text-[#244A3A] bg-[#EAF2EC] px-1.5 py-0.2 rounded text-[10px]">
                          {lang === 'mr' ? 'प्रमुख (Featured)' : 'Featured'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <AdminRowActions
                  lang={lang}
                  onEdit={() => onEditVideo(v)}
                  onDelete={() => onDeleteVideo(v)}
                  isDeleting={isDeletingVideoId === v.id}
                  onTogglePublish={() => onTogglePublish(v)}
                  isPublished={v.published !== false}
                  isTogglingPublish={isTogglingPublishVideoId === v.id}
                  publishTitle={
                    v.published === false
                      ? (lang === 'mr' ? 'प्रकाशित करा (Publish)' : 'Publish')
                      : (lang === 'mr' ? 'अप्रकाशित करा (Unpublish)' : 'Unpublish')
                  }
                  editTitle="Edit"
                  deleteTitle={lang === 'mr' ? 'हटवा (Delete)' : 'Delete'}
                  className="flex items-center gap-2 self-end sm:self-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2DACB]/60 w-full sm:w-auto justify-end"
                  buttonClassName="p-2 text-[#244A3A] hover:bg-white rounded-lg border border-transparent hover:border-[#D8CEBE] cursor-pointer disabled:opacity-50"
                  deleteButtonClassName="p-2 text-[#8F3426] hover:bg-[#FBECE9] rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  extraActions={
                    <button
                      type="button"
                      onClick={() => onPreviewVideo(v)}
                      className="px-3 py-1.5 bg-[#244A3A] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#183328] transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current text-[#B58A4A]" />
                      <span>{lang === 'mr' ? 'प्ले करा' : 'Play'}</span>
                    </button>
                  }
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
