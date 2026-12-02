import React from 'react';
import { Upload, X } from 'lucide-react';
import { readAndCompressImage } from '../shared/readAndCompressImage';
import { IMAGE_INPUT_ACCEPT } from '../shared/constants';

interface InitiativesImageFieldsProps {
  lang: 'mr' | 'en';
  initImageUrl: string;
  setInitImageUrl: (v: string) => void;
  initExtraImages: string[];
  setInitExtraImages: React.Dispatch<React.SetStateAction<string[]>>;
  initExtraUrlInput: string;
  setInitExtraUrlInput: (v: string) => void;
}

export const InitiativesImageFields: React.FC<InitiativesImageFieldsProps> = ({
  lang,
  initImageUrl,
  setInitImageUrl,
  initExtraImages,
  setInitExtraImages,
  initExtraUrlInput,
  setInitExtraUrlInput,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#FAF8F3] rounded-xl border border-[#E2DACB]">
      <div className="space-y-2">
        <label className="block text-xs font-bold text-[#244A3A]">
          {lang === 'mr' ? 'कव्हर फोटो (Cover Photo)' : 'Cover Photo'}
        </label>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#244A3A] text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'कव्हर निवडा' : 'Upload Cover'}</span>
            <input
              type="file"
              accept={IMAGE_INPUT_ACCEPT}
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const dataUrl = await readAndCompressImage(file);
                  setInitImageUrl(dataUrl);
                }
              }}
            />
          </label>
          <input
            type="text"
            value={initImageUrl}
            onChange={(e) => setInitImageUrl(e.target.value)}
            placeholder={lang === 'mr' ? 'किंवा फोटो लिंक (https://...)' : 'Or photo link (https://...)'}
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D8CEBE] rounded-lg"
          />
        </div>
        {initImageUrl && (
          <img
            src={initImageUrl}
            alt="Cover"
            className="w-24 h-16 object-cover rounded-lg border border-[#D8CEBE]"
          />
        )}
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-bold text-[#244A3A]">
          {lang === 'mr'
            ? 'अतिरिक्त स्लाईड फोटो (Multiple Slide Photos)'
            : 'Additional Slide Photos (Multiple)'}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#EAF2EC] text-[#244A3A] border border-[#C5DDD0] rounded-lg text-xs font-bold cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'अनेक फोटो निवडा' : 'Select Multiple Photos'}</span>
            <input
              type="file"
              accept={IMAGE_INPUT_ACCEPT}
              multiple
              className="hidden"
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;
                const urls = await Promise.all(files.map(readAndCompressImage));
                setInitExtraImages((prev) => [...prev, ...urls]);
              }}
            />
          </label>
          <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
            <input
              type="text"
              value={initExtraUrlInput}
              onChange={(e) => setInitExtraUrlInput(e.target.value)}
              placeholder={lang === 'mr' ? 'किंवा फोटो लिंक टाका...' : 'Or paste photo link...'}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D8CEBE] rounded-lg"
            />
            <button
              type="button"
              onClick={() => {
                if (initExtraUrlInput.trim()) {
                  setInitExtraImages((prev) => [...prev, initExtraUrlInput.trim()]);
                  setInitExtraUrlInput('');
                }
              }}
              className="px-2.5 py-1.5 bg-[#244A3A] text-white text-xs font-bold rounded-lg shrink-0 cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
        {initExtraImages.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {initExtraImages.map((u, idx) => (
              <div key={idx} className="relative">
                <img
                  src={u}
                  alt=""
                  className="w-16 h-12 object-cover rounded-md border border-[#D8CEBE]"
                />
                <span className="absolute bottom-0.5 left-0.5 bg-black/70 text-white text-[9px] px-1 rounded">
                  #{idx + 2}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setInitExtraImages((prev) => prev.filter((_, i) => i !== idx))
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
  );
};
