import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Loader2, AlertCircle } from 'lucide-react';
import { VideoItem } from '../../types';
import { isYouTubeUrl, isValidHttpUrl, getYouTubeEmbedUrl, resolveVideoUrl } from '../../utils/youtube';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface VideoPreviewModalProps {
  previewVideo: VideoItem | null;
  onClose: () => void;
  lang: 'mr' | 'en';
}

export const VideoPreviewModal: React.FC<VideoPreviewModalProps> = ({
  previewVideo,
  onClose,
  lang,
}) => {
  const [adminPreviewLoading, setAdminPreviewLoading] = useState<boolean>(false);
  const [adminPreviewError, setAdminPreviewError] = useState<boolean>(false);

  useEffect(() => {
    if (previewVideo?.videoUrl) {
      if (isYouTubeUrl(previewVideo.videoUrl)) {
        setAdminPreviewLoading(false);
        setAdminPreviewError(false);
      } else {
        setAdminPreviewLoading(true);
        setAdminPreviewError(false);
      }
    } else {
      setAdminPreviewLoading(false);
      setAdminPreviewError(false);
    }
  }, [previewVideo?.videoUrl, previewVideo?.id]);

  if (!previewVideo) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#D8CEBE] rounded-2xl overflow-hidden max-w-xl w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#244A3A] text-white flex items-center justify-between">
          <span className="text-xs sm:text-sm font-serif font-bold truncate pr-4">
            {previewVideo.title}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-white hover:text-[#B58A4A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="relative aspect-video bg-black flex items-center justify-center">
          {isYouTubeUrl(previewVideo.videoUrl) ? (
            <iframe
              src={getYouTubeEmbedUrl(previewVideo.videoUrl, true) || ''}
              title={previewVideo.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <>
              <video
                key={previewVideo.videoUrl || previewVideo.id}
                src={resolveVideoUrl(previewVideo.videoUrl)}
                poster={resolveMediaUrl(previewVideo.thumbnailUrl) || undefined}
                controls
                playsInline
                preload="metadata"
                onLoadedData={() => setAdminPreviewLoading(false)}
                onCanPlay={() => setAdminPreviewLoading(false)}
                onError={() => {
                  setAdminPreviewLoading(false);
                  setAdminPreviewError(true);
                }}
                className={`w-full h-full ${adminPreviewError ? 'hidden' : 'block'}`}
              />

              {adminPreviewLoading && !adminPreviewError && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center space-y-2 pointer-events-none z-10">
                  <Loader2 className="w-8 h-8 text-[#B58A4A] animate-spin" />
                  <span className="text-xs text-white/90 font-sans">
                    {lang === 'mr' ? 'व्हिडिओ लोड होत आहे...' : 'Loading video...'}
                  </span>
                </div>
              )}

              {adminPreviewError && (
                <div className="absolute inset-0 bg-[#14261C] p-6 flex flex-col items-center justify-center text-center space-y-3 z-10 animate-in fade-in duration-200">
                  <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <p className="text-sm font-semibold text-[#FAF7EE] font-serif">
                      {lang === 'mr'
                        ? 'व्हिडिओ लोड करता आला नाही. लिंक तपासा किंवा दुसरी लिंक वापरा.'
                        : 'Unable to load the video. Check the URL or try another link.'}
                    </p>
                    <p className="text-xs text-[#D8E6DE] font-sans leading-relaxed">
                      {lang === 'mr'
                        ? 'व्हिडिओ स्त्रोत अनुपलब्ध, प्रतिबंधित किंवा फॉरमॅट असमर्थित असू शकतो.'
                        : 'The video stream may be unavailable, restricted, or in an unsupported format.'}
                    </p>
                  </div>
                  {(() => {
                    const fallbackLink = resolveVideoUrl(previewVideo.videoUrl);
                    return fallbackLink && isValidHttpUrl(fallbackLink) ? (
                      <a
                        href={fallbackLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B58A4A] hover:bg-[#9E7438] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{lang === 'mr' ? 'थेट लिंक उघडा' : 'Open Video Link'}</span>
                      </a>
                    ) : null;
                  })()}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
