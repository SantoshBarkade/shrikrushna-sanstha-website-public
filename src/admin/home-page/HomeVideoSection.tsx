import React, { useState, useMemo } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { VideoItem } from '../../types';
import { isYouTubeUrl } from '../../utils/youtube';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { ChevronUp, ChevronDown, Play, CheckCircle2, Video, Loader2 } from 'lucide-react';

export interface HomeVideoSectionProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  setActiveTab: (tab: any) => void;
}

export const HomeVideoSection: React.FC<HomeVideoSectionProps> = ({
  lang,
  showToast,
  isOpen,
  onToggle,
  setActiveTab,
}) => {
  const { state, updateVideoItem } = useSanstha();

  const publishedVideos = useMemo(
    () => (state.videos || []).filter((v) => v.published),
    [state.videos]
  );
  const currentFeaturedVideo = useMemo(
    () => publishedVideos.find((v) => v.featured) || publishedVideos[0],
    [publishedVideos]
  );
  const [isSettingFeaturedVideoId, setIsSettingFeaturedVideoId] = useState<string | null>(null);

  const handleSetFeaturedVideo = async (video: VideoItem) => {
    setIsSettingFeaturedVideoId(video.id);
    try {
      const res = await updateVideoItem(video.id, { featured: true });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? `"${video.title}" हा व्हिडिओ मुख्यपृष्ठावर ठळक केला!`
            : `"${video.titleEn || video.title}" is now featured on the homepage!`
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'त्रुटी आली.' : 'Failed to feature video.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsSettingFeaturedVideoId(null);
    }
  };

  return (
    <div
      id="home-section-video"
      className="bg-white rounded-2xl border border-[#E2DACB] shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full text-left p-5 sm:p-6 bg-[#FAF8F3] border-b border-[#E2DACB] flex items-center justify-between cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DC2626]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#DC2626] text-white flex items-center justify-center font-bold">
            ५
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-serif font-bold text-[#244A3A]">
                {lang === 'mr' ? 'मुख्यपृष्ठावरील ठळक व्हिडिओ (Featured Video)' : 'Homepage Featured Video'}
              </h2>
              {currentFeaturedVideo && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-800 border border-red-200">
                  <Play className="w-3 h-3 fill-red-800" />
                  <span>{currentFeaturedVideo.title}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#55635B] mt-0.5">
              {lang === 'mr'
                ? 'मुख्यपृष्ठावर व्हिडिओ कार्डमध्ये कोणता व्हिडिओ दिसेल ते येथून १-क्लिकमध्ये ठरवा.'
                : 'Select which video is prominently showcased on the homepage video card.'}
            </p>
          </div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-6 space-y-5">
          {currentFeaturedVideo ? (
            <div className="p-4 rounded-2xl bg-[#FFF5F5] border border-red-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-24 h-16 rounded-xl overflow-hidden bg-slate-900 border border-red-300 shadow-sm shrink-0 relative flex items-center justify-center">
                  {currentFeaturedVideo.thumbnailUrl ? (
                    <img
                      src={resolveMediaUrl(currentFeaturedVideo.thumbnailUrl)}
                      alt={currentFeaturedVideo.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                    <Play className="w-5 h-5 text-white fill-white" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-bold uppercase">
                      {isYouTubeUrl(currentFeaturedVideo.videoUrl) ? 'YouTube' : 'MP4'}
                    </span>
                    <span className="text-xs font-semibold text-red-900 font-mono">
                      {currentFeaturedVideo.durationFormatted || ''}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#071D43] mt-1">
                    {currentFeaturedVideo.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {currentFeaturedVideo.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'सध्या मुख्यपृष्ठावर सक्रिय' : 'Active on Home'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('videos')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-[#244A3A] border border-[#D8CEBE] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'व्हिडिओ मॅनेजर' : 'Manage Videos'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {lang === 'mr'
                ? 'कोणताही प्रकाशित व्हिडिओ सापडला नाही. कृपया व्हिडिओ व्यवस्थापन टॅबमध्ये नवीन व्हिडिओ जोडा.'
                : 'No published videos found. Please add videos in the Videos tab.'}
            </div>
          )}

          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-[#244A3A] uppercase tracking-wider">
              {lang === 'mr' ? 'इतर प्रकाशित व्हिडिओ (१-क्लिकने मुख्यपृष्ठावर लावा):' : 'Available Published Videos (Click to Feature):'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {publishedVideos.map((video) => {
                const isCurrent = video.id === currentFeaturedVideo?.id;
                const isWorking = isSettingFeaturedVideoId === video.id;

                return (
                  <div
                    key={video.id}
                    className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      isCurrent
                        ? 'bg-[#F0FDF4] border-emerald-300 shadow-xs'
                        : 'bg-[#FAF8F3] border-[#E2DACB] hover:border-[#244A3A]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-11 rounded-lg overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center">
                        {video.thumbnailUrl ? (
                          <img
                            src={resolveMediaUrl(video.thumbnailUrl)}
                            alt={video.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <Video className="w-4 h-4 text-amber-300" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-[#071D43] truncate">
                          {video.title}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {video.durationFormatted || '0:00'} • {video.category || 'संस्था'}
                        </p>
                      </div>
                    </div>

                    {isCurrent ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shrink-0">
                        {lang === 'mr' ? 'सध्याचा' : 'Current'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => handleSetFeaturedVideo(video)}
                        className="px-3 py-1 rounded-lg bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        {isWorking ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        ) : (
                          <span>{lang === 'mr' ? 'मुख्य करा' : 'Feature'}</span>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
