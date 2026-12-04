import React, { useState, useEffect, useRef } from 'react';
import { Building2, Upload, RotateCcw, CheckCircle2, ChevronUp, ChevronDown, Loader2, Info } from 'lucide-react';
import { useSanstha } from '../../context/SansthaContext';
import { ApiClient } from '../../api';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';
import { formatUploadErrorMessage } from '../shared/uploadErrors';
import { MAX_IMAGE_SIZE_BYTES, getImageSizeErrorMessage } from '../shared/constants';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface AboutBuildingImageCardProps {
  lang: 'mr' | 'en';
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

export const AboutBuildingImageCard: React.FC<AboutBuildingImageCardProps> = ({ lang, showToast }) => {
  const { siteSettings, updateSiteSetting } = useSanstha();
  const [isOpen, setIsOpen] = useState(true);

  // Active saved building image URL in CMS
  const savedUrl =
    siteSettings?.about_building_image?.[lang]?.trim() ||
    siteSettings?.about_building_image?.mr?.trim() ||
    siteSettings?.about_building_image?.en?.trim() ||
    '/sanstha-building.jpg';

  const [imageUrl, setImageUrl] = useState<string>(savedUrl);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setImageUrl(savedUrl);
  }, [savedUrl]);

  const hasChanges = imageUrl.trim() !== savedUrl.trim();
  const isCustomized = savedUrl !== '/sanstha-building.jpg';

  useRegisterWorkspaceDirty('pages', 'aboutBuildingImage', () => hasChanges);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      showToast(getImageSizeErrorMessage(lang), 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    try {
      const res = await ApiClient.uploadImage(file, undefined, 'pages');
      setImageUrl(res.url);
      showToast(
        lang === 'mr'
          ? 'इमारतीचा फोटो तात्पुरता अपलोड झाला! बदल लागू करण्यासाठी खाली "जतन करा" वर क्लिक करा.'
          : 'Building photo uploaded! Click "Save Changes" below to apply.'
      );
    } catch (err: unknown) {
      showToast(formatUploadErrorMessage(err, lang), 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const targetUrl = imageUrl.trim();
      const res = await updateSiteSetting('about_building_image', {
        valueMr: targetUrl,
        valueEn: targetUrl,
        description: 'About Us page institutional building image',
      });
      if (!res.success) {
        showToast(res.error || (lang === 'mr' ? 'जतन करताना त्रुटी आली.' : 'Failed to save image.'), 'error');
        return;
      }
      showToast(
        lang === 'mr'
          ? 'संस्थेच्या इमारतीचे छायाचित्र यशस्वीरित्या जतन केले!'
          : 'Organization building image saved successfully!'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      showToast(msg || (lang === 'mr' ? 'जतन करताना त्रुटी आली.' : 'Failed to save image.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    setIsSaving(true);
    try {
      const res = await updateSiteSetting('about_building_image', {
        valueMr: '/sanstha-building.jpg',
        valueEn: '/sanstha-building.jpg',
        description: 'About Us page institutional building image',
      });
      if (!res.success) {
        showToast(res.error || (lang === 'mr' ? 'पूर्ववत करताना त्रुटी आली.' : 'Failed to reset image.'));
        return;
      }
      setImageUrl('/sanstha-building.jpg');
      showToast(
        lang === 'mr'
          ? 'इमारतीचे मूळ छायाचित्र पूर्ववत केले!'
          : 'Reset building image to default successfully!'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      showToast(msg || (lang === 'mr' ? 'पूर्ववत करताना त्रुटी आली.' : 'Failed to reset image.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2DACB] overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#FAF8F3] transition-colors cursor-pointer select-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#244A3A] text-[#B58A4A] flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-serif font-bold text-[#244A3A]">
                {lang === 'mr'
                  ? '२. संस्थेच्या इमारतीचे छायाचित्र (Organization Building Image)'
                  : '2. Organization Building Image'}
              </h3>
              {isCustomized ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{lang === 'mr' ? 'सानुकूलित' : 'Customized'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                  <Info className="w-3 h-3" />
                  <span>{lang === 'mr' ? 'डीफॉल्ट सक्रिय' : 'Default Active'}</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#55635B] mt-0.5">
              {lang === 'mr'
                ? 'संस्थेची पार्श्वभूमी व स्थापना (Genesis) विभागातील अधिकृत इमारतीचे छायाचित्र बदला किंवा पूर्ववत करा (१६:९ / १६:१० गुणोत्तर).'
                : 'Manage the official building photograph displayed in the Genesis & Origin Story section (16:9 / 16:10 ratio).'}
            </p>
          </div>
        </div>
        <div className="text-[#55635B]">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {isOpen && (
        <div className="px-6 pb-6 pt-2 border-t border-[#F2ECE1] space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* 16:10 / 16:9 Building Image Preview Container */}
            <div className="md:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border-2 border-[#D8CEBE] shadow-md bg-slate-900 aspect-[16/10] w-full max-w-[360px] mx-auto md:mx-0 group">
                <img
                  src={resolveMediaUrl(imageUrl)}
                  alt={lang === 'mr' ? 'संस्थेच्या इमारतीचे पूर्वावलोकन' : 'Sanstha Building Preview'}
                  className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.src = '/sanstha-building.jpg';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-[11px] font-semibold">
                  <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs">
                    {lang === 'mr' ? 'पूर्वावलोकन (१६:१०)' : 'Preview (16:10)'}
                  </span>
                  {hasChanges && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/90 text-white font-bold animate-pulse">
                      {lang === 'mr' ? 'अप्रकाशित बदल' : 'Unsaved'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Actions & Instructions */}
            <div className="md:col-span-7 space-y-4">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-[#244A3A] uppercase tracking-wider">
                  {lang === 'mr' ? 'इमारत छायाचित्र सूचना' : 'Building Photo Guidelines'}
                </h4>
                <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside leading-relaxed">
                  <li>{lang === 'mr' ? 'फोटोचा आकार ५ MB पेक्षा लहान असावा.' : 'Keep photo file size under 5 MB.'}</li>
                  <li>{lang === 'mr' ? 'समर्थित फॉरमॅट्स: JPG, JPEG, PNG किंवा WebP.' : 'Supported formats: JPG, JPEG, PNG, or WebP.'}</li>
                  <li>{lang === 'mr' ? 'शिफारस केलेले गुणोत्तर: १६:९ किंवा १६:१० (उदा. 1024×576 किंवा 1024×640).' : 'Recommended aspect ratio: 16:9 or 16:10 (e.g. 1024×576 or 1024×640).'}</li>
                  <li>{lang === 'mr' ? 'नावफलक व संस्थेचे चिन्ह पूर्ण दिसावे यासाठी आडवा (Landscape) फोटो वापरा.' : 'Use a landscape photo so the nameboard and emblem remain clearly visible.'}</li>
                </ul>
              </div>

              {/* Upload & Reset Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={IMAGE_INPUT_ACCEPT}
                  className="hidden"
                  onChange={handleFileSelect}
                  disabled={isUploading || isSaving}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading || isSaving}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF8F3] hover:bg-[#F2ECE1] border border-[#D8CEBE] text-[#244A3A] text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
                >
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
                  ) : (
                    <Upload className="w-4 h-4 text-[#B58A4A]" />
                  )}
                  <span>
                    {isUploading
                      ? (lang === 'mr' ? 'अपलोड होत आहे…' : 'Uploading…')
                      : (lang === 'mr' ? 'नवीन छायाचित्र निवडा' : 'Choose New Photo')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleResetToDefault}
                  disabled={isUploading || isSaving || !isCustomized}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                  title={lang === 'mr' ? 'इमारतीचे मूळ छायाचित्र पूर्ववत करा' : 'Reset to default building image'}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  <span>{lang === 'mr' ? 'मूळ फोटो पूर्ववत करा' : 'Reset to Default'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Save Bar */}
          <div className="flex items-center justify-between pt-4 border-t border-[#F2ECE1]">
            <p className="text-[11px] text-slate-500">
              {hasChanges
                ? (lang === 'mr' ? 'नवीन फोटो निवडला आहे. बदल लागू करण्यासाठी जतन करा.' : 'New photo selected. Click Save to publish.')
                : (lang === 'mr' ? 'सर्व बदल जतन केलेले आहेत.' : 'All changes saved.')}
            </p>

            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanges || isSaving || isUploading}
              className="inline-flex items-center gap-2 px-6 py-2 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#B58A4A]" />
              )}
              <span>
                {isSaving
                  ? (lang === 'mr' ? 'जतन होत आहे…' : 'Saving…')
                  : (lang === 'mr' ? 'बदल जतन करा' : 'Save Changes')}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
