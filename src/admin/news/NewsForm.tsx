import React, { useState, useRef, useEffect } from 'react';
import { CategoryKey } from '../../types';
import { CATEGORIES } from '../shared/categories';
import { getCategoryLabel } from '../../utils/i18n';
import { ApiClient } from '../../api';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { Upload, X, Loader2, AlertCircle } from 'lucide-react';
import { AdminFormActions } from '../shared/AdminFormActions';
import { BilingualTextField, EnglishOptionalHelp } from '../shared/BilingualTextField';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { FileQueueItem, MultiFileUploadQueue } from '../shared/MultiFileUploadQueue';
import { UploadQueueCoordinator, executeUploadQueue } from '../shared/uploadQueue';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap, validateImageSourceUrl } from '../../utils/adminValidation';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface NewsFormProps {
  lang: 'mr' | 'en';
  showToast?: (msg: string, variant?: 'success' | 'error') => void;
  editingNewsId: string | null;
  fieldErrors?: FieldErrorMap<'title' | 'summary' | 'coverUrl' | 'extraUrls'>;
  formResetKey?: number;
  onUploadingChange?: (uploading: boolean) => void;
  newsTitle: string;
  setNewsTitle: (v: string) => void;
  newsTitleEn: string;
  setNewsTitleEn: (v: string) => void;
  newsDate: string;
  setNewsDate: (v: string) => void;
  newsDateEn: string;
  setNewsDateEn: (v: string) => void;
  newsCategory: CategoryKey;
  setNewsCategory: (v: CategoryKey) => void;
  newsUpcoming: boolean;
  setNewsUpcoming: (v: boolean) => void;
  newsCoverUrl: string;
  setNewsCoverUrl: (v: string) => void;
  onClearCover?: () => void;
  newsExtraImages: string[];
  setNewsExtraImages: React.Dispatch<React.SetStateAction<string[]>>;
  newsExtraUrlInput: string;
  setNewsExtraUrlInput: (v: string) => void;
  newsSummary: string;
  setNewsSummary: (v: string) => void;
  newsSummaryEn: string;
  setNewsSummaryEn: (v: string) => void;
  newsContent: string;
  setNewsContent: (v: string) => void;
  newsContentEn: string;
  setNewsContentEn: (v: string) => void;
  newsPublished: boolean;
  setNewsPublished: (v: boolean) => void;
  isSavingNews: boolean;
  handleSaveNews: (e: React.FormEvent) => Promise<void>;
  handleCancelEditNews: () => void;
}

export const NewsForm: React.FC<NewsFormProps> = ({
  lang, showToast, editingNewsId, fieldErrors, formResetKey = 0, onUploadingChange,
  newsTitle, setNewsTitle,
  newsTitleEn, setNewsTitleEn,
  newsDate, setNewsDate,
  newsDateEn, setNewsDateEn,
  newsCategory, setNewsCategory,
  newsUpcoming, setNewsUpcoming,
  newsCoverUrl, setNewsCoverUrl, onClearCover,
  newsExtraImages, setNewsExtraImages,
  newsExtraUrlInput, setNewsExtraUrlInput,
  newsSummary, setNewsSummary,
  newsSummaryEn, setNewsSummaryEn,
  newsContent, setNewsContent,
  newsContentEn, setNewsContentEn,
  newsPublished, setNewsPublished,
  isSavingNews, handleSaveNews, handleCancelEditNews,
}) => {
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [coverUploadProgress, setCoverUploadProgress] = useState(0);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const [extraQueueItems, setExtraQueueItems] = useState<FileQueueItem[]>([]);
  const [isUploadingExtra, setIsUploadingExtra] = useState(false);
  const [extraUploadError, setExtraUploadError] = useState<string | null>(null);
  const extraQueueCoordinatorRef = useRef(new UploadQueueCoordinator());

  useEffect(() => {
    onUploadingChange?.(isUploadingCover || isUploadingExtra);
  }, [isUploadingCover, isUploadingExtra, onUploadingChange]);

  useEffect(() => {
    extraQueueCoordinatorRef.current.cancelRun();
    extraQueueCoordinatorRef.current.clearCompleted();
    setExtraQueueItems([]);
    setIsUploadingExtra(false);
    setExtraUploadError(null);
    setCoverUploadError(null);
  }, [formResetKey]);

  const processExtraQueue = async (items: FileQueueItem[]) => {
    await executeUploadQueue({
      coordinator: extraQueueCoordinatorRef.current,
      items,
      uploadFile: (file, onProgress, signal) =>
        ApiClient.uploadImage(file, onProgress, 'announcements', signal),
      formatError: (err) => formatUploadErrorMessage(err, lang),
      onRunningChange: setIsUploadingExtra,
      onQueueUpdate: setExtraQueueItems,
      onItemSuccess: (_item, res) => {
        setNewsExtraImages((prev) => (prev.includes(res.url) ? prev : [...prev, res.url]));
      },
    });
  };

  const handleExtraFilesSelect = (files: FileList | null) => {
    if (extraQueueCoordinatorRef.current.isRunning() || !files || files.length === 0) return;
    const fileArray = Array.from(files);
    if (fileArray.length > 20) {
      const msg =
        lang === 'mr'
          ? 'एका वेळी कमाल २० फोटो निवडता येतील.'
          : 'Maximum 20 photos can be selected at a time.';
      setExtraUploadError(msg);
      showToast?.(msg, 'error');
      return;
    }
    setExtraUploadError(null);
    extraQueueCoordinatorRef.current.clearCompleted();
    const newItems: FileQueueItem[] = fileArray.map((f, i) => ({
      id: `${Date.now()}-${i}-${f.name}`,
      file: f,
      name: f.name,
      size: f.size,
      status: 'waiting',
      progress: 0,
    }));
    setExtraQueueItems(newItems);
    void processExtraQueue(newItems);
  };

  const handleRetryExtraItem = (id: string) => {
    if (extraQueueCoordinatorRef.current.isRunning()) return;
    const updated = extraQueueItems.map((it) =>
      it.id === id ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setExtraQueueItems(updated);
    void processExtraQueue(updated);
  };

  const handleRetryAllExtra = () => {
    if (extraQueueCoordinatorRef.current.isRunning()) return;
    const updated = extraQueueItems.map((it) =>
      it.status === 'failed' ? { ...it, status: 'waiting' as const, progress: 0, error: undefined } : it
    );
    setExtraQueueItems(updated);
    void processExtraQueue(updated);
  };

  const handleCancelExtra = () => {
    extraQueueCoordinatorRef.current.cancelRun();
    setIsUploadingExtra(false);
    setExtraQueueItems((prev) =>
      prev.map((it) =>
        it.status === 'uploading' || it.status === 'waiting'
          ? { ...it, status: 'failed', error: lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.' }
          : it
      )
    );
    showToast?.(lang === 'mr' ? 'अपलोड रद्द केले.' : 'Upload cancelled.', 'error');
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
          {editingNewsId
            ? lang === 'mr'
              ? 'बातमी संपादित करा (Edit News)'
              : 'Edit News'
            : lang === 'mr'
            ? 'नवीन बातमी जोडा (Add News)'
            : 'Add News'}
        </h2>
        {editingNewsId && (
          <button
            type="button"
            onClick={handleCancelEditNews}
            className="text-xs font-semibold text-[#8F3426] underline cursor-pointer"
          >
            {lang === 'mr' ? 'रद्द करा' : 'Cancel Edit'}
          </button>
        )}
      </div>

      <form noValidate onSubmit={handleSaveNews} className="space-y-4">
        {/* Bilingual Title Fields */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'शीर्षक (मराठी) *' : 'Title (Marathi) *'}
          labelEn={lang === 'mr' ? 'शीर्षक (इंग्रजी / English)' : 'Title (English)'}
          valueMr={newsTitle}
          onChangeMr={setNewsTitle}
          valueEn={newsTitleEn}
          onChangeEn={setNewsTitleEn}
          placeholderMr="उदा. वार्षिक स्नेहसंमेलन व पुरस्कार वितरण"
          placeholderEn="e.g. Annual Gathering & Award Ceremony"
          errorMr={fieldErrors?.title}
          requiredMr
        />

        {/* Dates & Category & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'तारीख (मराठी)' : 'Date (Marathi)'}
            </label>
            <input
              type="text"
              value={newsDate}
              onChange={(e) => setNewsDate(e.target.value)}
              placeholder="उदा. १५ एप्रिल २०२५"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'तारीख (इंग्रजी)' : 'Date (English)'}
            </label>
            <input
              type="text"
              value={newsDateEn}
              onChange={(e) => setNewsDateEn(e.target.value)}
              placeholder="e.g. 15 April 2025"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'विभाग (Category)' : 'Category'}
            </label>
            <select
              value={newsCategory}
              onChange={(e) => setNewsCategory(e.target.value as CategoryKey)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getCategoryLabel(cat, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'स्थिती (Status)' : 'Status'}
            </label>
            <select
              value={newsUpcoming ? 'upcoming' : 'completed'}
              onChange={(e) => setNewsUpcoming(e.target.value === 'upcoming')}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
            >
              <option value="upcoming">{lang === 'mr' ? 'सध्या लागू आहे' : 'Currently active'}</option>
              <option value="completed">{lang === 'mr' ? 'मुदत संपली' : 'Expired'}</option>
            </select>
            <p className="text-[11px] text-[#55635B] mt-1 leading-snug">
              {lang === 'mr'
                ? "मुदत संपलेल्या सूचनांवर 'मुदत संपली' असे लिहिलेले दिसते."
                : "Expired notices show the label 'Expired'."}
            </p>
          </div>
        </div>

        {/* Event Cover Image & Multiple Images Upload */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#244A3A]">
              {lang === 'mr' ? 'कव्हर फोटो (Cover photo)' : 'Cover photo'}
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
                      ? `अपलोड (${coverUploadProgress}%)`
                      : `Uploading (${coverUploadProgress}%)`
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
                    setCoverUploadProgress(15);
                    setCoverUploadError(null);
                    try {
                      const res = await ApiClient.uploadImage(
                        file,
                        (pct) => setCoverUploadProgress(pct),
                        'announcements'
                      );
                      setNewsCoverUrl(res.url);
                      setCoverUploadProgress(100);
                      showToast?.(
                        lang === 'mr'
                          ? 'बातमीचा कव्हर फोटो अपलोड झाला!'
                          : 'News cover uploaded successfully!'
                      );
                    } catch (err: unknown) {
                      const errMsg = formatUploadErrorMessage(err, lang);
                      setCoverUploadError(errMsg);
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
                value={newsCoverUrl}
                aria-invalid={Boolean(coverUploadError || fieldErrors?.coverUrl)}
                onChange={(e) => {
                  setNewsCoverUrl(e.target.value);
                  setCoverUploadError(null);
                }}
                placeholder={lang === 'mr' ? 'किंवा फोटोचा दुवा (उदा. https://...)' : 'Or photo link (e.g. https://...)'}
                className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg ${
                  coverUploadError || fieldErrors?.coverUrl ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
                }`}
              />
            </div>
            <InlineFieldError message={coverUploadError || fieldErrors?.coverUrl} />
            {newsCoverUrl && (
              <div className="flex items-center gap-2">
                <img
                  src={resolveMediaUrl(newsCoverUrl)}
                  alt="Cover"
                  className="w-24 h-16 object-cover rounded-lg border border-[#D8CEBE]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (onClearCover) {
                      onClearCover();
                    } else {
                      setNewsCoverUrl('');
                    }
                    setCoverUploadError(null);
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
                ? 'अतिरिक्त स्लाईड फोटो (Additional Slide Photos)'
                : 'Additional Slide Photos'}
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
                    ? lang === 'mr' ? 'अपलोड सुरू आहे...' : 'Uploading...'
                    : lang === 'mr' ? 'अनेक फोटो निवडा (Multiple)' : 'Select Multiple Photos'}
                </span>
                <input
                  type="file"
                  accept={IMAGE_INPUT_ACCEPT}
                  multiple
                  disabled={isUploadingExtra}
                  className="hidden"
                  onChange={(e) => {
                    handleExtraFilesSelect(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
              <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                <input
                  type="text"
                  value={newsExtraUrlInput}
                  aria-invalid={Boolean(extraUploadError || fieldErrors?.extraUrls)}
                  onChange={(e) => {
                    setNewsExtraUrlInput(e.target.value);
                    setExtraUploadError(null);
                  }}
                  placeholder={lang === 'mr' ? 'किंवा फोटो URL टाका (https://...)' : 'Or paste photo URL (https://...)'}
                  className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg ${
                    extraUploadError || fieldErrors?.extraUrls ? 'border-[#C84B31]' : 'border-[#D8CEBE]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newsExtraUrlInput.trim();
                    if (!trimmed) {
                      setExtraUploadError(
                        lang === 'mr' ? 'कृपया वैध फोटो URL प्रविष्ट करा.' : 'Please enter a valid photo URL.'
                      );
                      return;
                    }
                    const errMsg = validateImageSourceUrl(trimmed, lang, {
                      maxLength: 500,
                      labelMr: 'फोटो URL',
                      labelEn: 'Photo URL',
                    });
                    if (errMsg) {
                      setExtraUploadError(errMsg);
                      showToast?.(errMsg, 'error');
                      return;
                    }
                    setNewsExtraImages((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                    setNewsExtraUrlInput('');
                    setExtraUploadError(null);
                  }}
                  className="px-2.5 py-1.5 bg-[#244A3A] text-white text-xs font-bold rounded-lg shrink-0 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
            <InlineFieldError message={extraUploadError || fieldErrors?.extraUrls} />
            <MultiFileUploadQueue
              lang={lang}
              items={extraQueueItems}
              isUploading={isUploadingExtra}
              onRetryItem={handleRetryExtraItem}
              onRetryAllFailed={handleRetryAllExtra}
              onCancel={handleCancelExtra}
              onClearDone={() =>
                setExtraQueueItems((prev) => prev.filter((it) => it.status !== 'done'))
              }
            />
            {newsExtraImages.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {newsExtraImages.map((u, idx) => (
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
                        setNewsExtraImages((prev) => prev.filter((_, i) => i !== idx))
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

        {/* Bilingual Summary Fields */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'संक्षिप्त माहिती (मराठी) *' : 'Summary (Marathi) *'}
          labelEn={lang === 'mr' ? 'संक्षिप्त माहिती (इंग्रजी)' : 'Summary (English)'}
          valueMr={newsSummary}
          onChangeMr={setNewsSummary}
          valueEn={newsSummaryEn}
          onChangeEn={setNewsSummaryEn}
          placeholderMr="संक्षिप्त माहिती प्रविष्ट करा..."
          placeholderEn="Enter summary in English..."
          errorMr={fieldErrors?.summary}
          requiredMr
          multiline
          rows={2}
        />

        {/* Bilingual Content Fields */}
        <BilingualTextField
          labelMr={lang === 'mr' ? 'सविस्तर माहिती (मराठी)' : 'Full Details (Marathi)'}
          labelEn={lang === 'mr' ? 'सविस्तर माहिती (इंग्रजी)' : 'Full Details (English)'}
          valueMr={newsContent}
          onChangeMr={setNewsContent}
          valueEn={newsContentEn}
          onChangeEn={setNewsContentEn}
          placeholderMr="सविस्तर माहिती..."
          placeholderEn="Full details in English..."
          multiline
          rows={2}
        />

        {/* Published Checkbox */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="newsPublishedCheck"
            checked={newsPublished}
            onChange={(e) => setNewsPublished(e.target.checked)}
            className="rounded border-[#D8CEBE] text-[#244A3A] focus:ring-[#244A3A] w-4 h-4"
          />
          <label htmlFor="newsPublishedCheck" className="text-xs font-bold text-[#244A3A] cursor-pointer">
            {lang === 'mr' ? 'वेबसाइटवर प्रकाशित करा (Publish immediately)' : 'Publish immediately on website'}
          </label>
        </div>

        <AdminFormActions
          isSaving={isSavingNews || isUploadingCover || isUploadingExtra}
          isEditing={Boolean(editingNewsId)}
          lang={lang}
          savingTextMr={isUploadingCover || isUploadingExtra ? 'फोटो अपलोड होत आहे...' : undefined}
          savingTextEn={isUploadingCover || isUploadingExtra ? 'Uploading photos...' : undefined}
        />
      </form>
    </div>
  );
};
