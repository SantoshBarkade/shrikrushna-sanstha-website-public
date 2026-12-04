import React, { useState, useEffect } from 'react';
import { ShieldCheck, MapPin, Loader2, CheckCircle2, HelpCircle } from 'lucide-react';
import { useSanstha } from '../../context/SansthaContext';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { InlineFieldError } from '../shared/InlineFieldError';
import { validateGoogleMapsEmbedUrl } from '../../utils/adminValidation';

interface LegalAndMapSectionProps {
  lang: 'mr' | 'en';
  showToast: (message: string) => void;
}

export const LegalAndMapSection: React.FC<LegalAndMapSectionProps> = ({
  lang,
  showToast,
}) => {
  const { state, updateContactInfo } = useSanstha();

  const [legal12aInput, setLegal12aInput] = useState(state.contactInfo?.legal12aNo || '');
  const [legal80gInput, setLegal80gInput] = useState(state.contactInfo?.legal80gNo || '');
  const [darpanInput, setDarpanInput] = useState(state.contactInfo?.darpanId || '');
  const [mapEmbedInput, setMapEmbedInput] = useState(state.contactInfo?.mapEmbedUrl || '');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [mapEmbedError, setMapEmbedError] = useState<string | null>(null);

  useEffect(() => {
    if (state.contactInfo) {
      setLegal12aInput(state.contactInfo.legal12aNo || '');
      setLegal80gInput(state.contactInfo.legal80gNo || '');
      setDarpanInput(state.contactInfo.darpanId || '');
      setMapEmbedInput(state.contactInfo.mapEmbedUrl || '');
    }
  }, [state.contactInfo]);

  useRegisterWorkspaceDirty('settings', 'legalAndMap', () => {
    const c = state.contactInfo;
    return (
      legal12aInput !== (c?.legal12aNo || '') ||
      legal80gInput !== (c?.legal80gNo || '') ||
      darpanInput !== (c?.darpanId || '') ||
      mapEmbedInput !== (c?.mapEmbedUrl || '')
    );
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const mapErr = validateGoogleMapsEmbedUrl(mapEmbedInput, lang);
    if (mapErr) {
      setMapEmbedError(mapErr);
      showToast(mapErr);
      return;
    }
    setMapEmbedError(null);
    setIsSaving(true);
    try {
      const res = await updateContactInfo({
        legal12aNo: legal12aInput.trim(),
        legal80gNo: legal80gInput.trim(),
        darpanId: darpanInput.trim(),
        mapEmbedUrl: mapEmbedInput.trim(),
      });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'कायदेशीर नोंदणी व नकाशा माहिती जतन झाली!'
            : 'Legal registrations & map details updated successfully!'
        );
      } else {
        showToast(
          res.error ||
            (lang === 'mr'
              ? 'नोंदणी व नकाशा माहिती जतन करणे अयशस्वी.'
              : 'Failed to update legal & map info.')
        );
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update details');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex items-center justify-between border-b border-[#E2DACB]/60 pb-3">
        <h2 className="text-lg font-serif font-bold text-[#244A3A] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#B58A4A]" />
          <span>
            {lang === 'mr'
              ? 'कायदेशीर नोंदणी क्रमांक व गुगल मॅप (Legal IDs & Map)'
              : 'Legal Registrations & Google Map'}
          </span>
        </h2>
        <span className="text-xs text-[#55635B] bg-[#FAF8F3] px-2.5 py-1 rounded-lg border border-[#E2DACB]">
          {lang === 'mr' ? 'MySQL तक्ता: contact_info (ID: 1)' : 'MySQL table: contact_info (ID: 1)'}
        </span>
      </div>

      <form noValidate onSubmit={handleSave} className="space-y-4">
        {/* 12A, 80G, Darpan ID */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'आयकर १२A नोंदणी क्रमांक (12A No.)' : '12A Registration No.'}
            </label>
            <input
              type="text"
              value={legal12aInput}
              onChange={(e) => setLegal12aInput(e.target.value)}
              placeholder="उदा. AAATS0000A"
              maxLength={100}
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'आयकर ८०G नोंदणी क्रमांक (80G No.)' : '80G Registration No.'}
            </label>
            <input
              type="text"
              value={legal80gInput}
              onChange={(e) => setLegal80gInput(e.target.value)}
              placeholder="उदा. AAATS0000B"
              maxLength={100}
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'नीती आयोग दर्पण ओळख (NGO Darpan ID)' : 'NITI Aayog NGO Darpan ID'}
            </label>
            <input
              type="text"
              value={darpanInput}
              onChange={(e) => setDarpanInput(e.target.value)}
              placeholder="उदा. MH/2021/000000"
              maxLength={100}
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
        </div>

        {/* Google Maps Embed URL */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-[#244A3A]">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0868C9]" />
                <span>
                  {lang === 'mr'
                    ? 'गुगल मॅप्स एम्बेड लिंक (Google Maps Embed Link)'
                    : 'Google Maps Embed Link'}
                </span>
              </span>
            </label>
            <span className="text-[11px] text-[#55635B]">
              {lang === 'mr' ? 'कमाल ५०० अक्षरे (https://)' : 'Max 500 chars (https://)'}
            </span>
          </div>
          <input
            type="url"
            value={mapEmbedInput}
            aria-invalid={Boolean(mapEmbedError)}
            onChange={(e) => {
              setMapEmbedInput(e.target.value);
              if (mapEmbedError) setMapEmbedError(null);
            }}
            placeholder="https://www.google.com/maps/embed?pb=..."
            maxLength={500}
            className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
              mapEmbedError ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
            }`}
          />
          <InlineFieldError message={mapEmbedError} />
          <div className="flex items-start gap-1.5 p-2.5 rounded-lg bg-[#FAF8F3] border border-[#E2DACB] text-[11px] text-[#55635B]">
            <HelpCircle className="w-4 h-4 text-[#B58A4A] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {lang === 'mr'
                ? 'कसे मिळवायचे: Google Maps वर जाऊन ठिकाण शोधा > Share वर क्लिक करा > "Embed a map" निवडा > मिळालेल्या iframe कोडमधील src="https://..." मधील फक्त https ने सुरू होणारा लिंक कॉपी करून येथे पेस्ट करा.'
                : 'How to get: Find location on Google Maps > Click Share > Select "Embed a map" > Copy ONLY the https:// link inside the src="..." attribute of the iframe code and paste here.'}
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin text-white" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#B58A4A]" />
          )}
          <span>
            {isSaving
              ? lang === 'mr'
                ? 'जतन होत आहे…'
                : 'Saving…'
              : lang === 'mr'
              ? 'जतन करा'
              : 'Save'}
          </span>
        </button>
      </form>
    </div>
  );
};
