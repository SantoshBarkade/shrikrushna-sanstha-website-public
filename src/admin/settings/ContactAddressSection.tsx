import React, { useState, useEffect } from 'react';
import { Phone, Loader2, CheckCircle2 } from 'lucide-react';
import { useSanstha } from '../../context/SansthaContext';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { InlineFieldError } from '../shared/InlineFieldError';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateEmail,
  validatePhone,
  validateRequiredText,
} from '../../utils/adminValidation';

interface ContactAddressSectionProps {
  lang: 'mr' | 'en';
  showToast: (message: string) => void;
}

export const ContactAddressSection: React.FC<ContactAddressSectionProps> = ({
  lang,
  showToast,
}) => {
  const { state, updateContactInfo } = useSanstha();

  const [phoneInput, setPhoneInput] = useState(state.contactInfo?.phone || '');
  const [emailInput, setEmailInput] = useState(state.contactInfo?.email || '');
  const [addressInput, setAddressInput] = useState(state.contactInfo?.address || '');
  const [addressEnInput, setAddressEnInput] = useState(state.contactInfo?.addressEn || '');
  const [talukaInput, setTalukaInput] = useState(state.contactInfo?.taluka || '');
  const [talukaEnInput, setTalukaEnInput] = useState(state.contactInfo?.talukaEn || '');
  const [districtInput, setDistrictInput] = useState(state.contactInfo?.district || '');
  const [districtEnInput, setDistrictEnInput] = useState(state.contactInfo?.districtEn || '');
  const [hoursInput, setHoursInput] = useState(state.contactInfo?.visitingHours || '');
  const [hoursEnInput, setHoursEnInput] = useState(state.contactInfo?.visitingHoursEn || '');
  const [regNoInput, setRegNoInput] = useState(state.contactInfo?.regNoMr || '');
  const [regNoEnInput, setRegNoEnInput] = useState(state.contactInfo?.regNoEn || '');
  const [secretaryNameInput, setSecretaryNameInput] = useState(state.contactInfo?.secretaryNameMr || '');
  const [secretaryNameEnInput, setSecretaryNameEnInput] = useState(state.contactInfo?.secretaryNameEn || '');
  const [isSavingContact, setIsSavingContact] = useState<boolean>(false);
  const [contactErrors, setContactErrors] = useState<
    FieldErrorMap<'phone' | 'email' | 'address'>
  >({});

  useEffect(() => {
    if (state.contactInfo) {
      setPhoneInput(state.contactInfo.phone || '');
      setEmailInput(state.contactInfo.email || '');
      setAddressInput(state.contactInfo.address || '');
      setAddressEnInput(state.contactInfo.addressEn || '');
      setTalukaInput(state.contactInfo.taluka || '');
      setTalukaEnInput(state.contactInfo.talukaEn || '');
      setDistrictInput(state.contactInfo.district || '');
      setDistrictEnInput(state.contactInfo.districtEn || '');
      setHoursInput(state.contactInfo.visitingHours || '');
      setHoursEnInput(state.contactInfo.visitingHoursEn || '');
      setRegNoInput(state.contactInfo.regNoMr || '');
      setRegNoEnInput(state.contactInfo.regNoEn || '');
      setSecretaryNameInput(state.contactInfo.secretaryNameMr || '');
      setSecretaryNameEnInput(state.contactInfo.secretaryNameEn || '');
    }
  }, [state.contactInfo]);

  useRegisterWorkspaceDirty('settings', 'contactAddress', () => {
    const c = state.contactInfo;
    return (
      phoneInput !== (c?.phone || '') ||
      emailInput !== (c?.email || '') ||
      addressInput !== (c?.address || '') ||
      addressEnInput !== (c?.addressEn || '') ||
      talukaInput !== (c?.taluka || '') ||
      talukaEnInput !== (c?.talukaEn || '') ||
      districtInput !== (c?.district || '') ||
      districtEnInput !== (c?.districtEn || '') ||
      hoursInput !== (c?.visitingHours || '') ||
      hoursEnInput !== (c?.visitingHoursEn || '') ||
      regNoInput !== (c?.regNoMr || '') ||
      regNoEnInput !== (c?.regNoEn || '') ||
      secretaryNameInput !== (c?.secretaryNameMr || '') ||
      secretaryNameEnInput !== (c?.secretaryNameEn || '')
    );
  });

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrorMap<'phone' | 'email' | 'address'> = {
      phone: validatePhone(phoneInput, lang, true, 'दूरध्वनी क्रमांक', 'Phone Number') || undefined,
      email: validateEmail(emailInput, lang, true) || undefined,
      address: validateRequiredText(addressInput, lang, 'कार्यालयाचा पत्ता (मराठी)', 'Office Address (Marathi)', 500) || undefined,
    };
    setContactErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean);
      if (firstErr) showToast(firstErr);
      return;
    }
    setIsSavingContact(true);
    try {
      const res = await updateContactInfo({
        phone: phoneInput.trim(),
        email: emailInput.trim(),
        address: addressInput.trim(),
        addressEn: addressEnInput.trim(),
        taluka: talukaInput.trim(),
        talukaEn: talukaEnInput.trim(),
        district: districtInput.trim(),
        districtEn: districtEnInput.trim(),
        visitingHours: hoursInput.trim(),
        visitingHoursEn: hoursEnInput.trim(),
        regNoMr: regNoInput.trim(),
        regNoEn: regNoEnInput.trim(),
        secretaryNameMr: secretaryNameInput.trim(),
        secretaryNameEn: secretaryNameEnInput.trim(),
      });
      if (res.success) {
        showToast(
          lang === 'mr'
            ? 'संपर्क माहिती यशस्वीरित्या अद्ययावत केली!'
            : 'Contact details updated successfully!'
        );
      } else {
        showToast(
          res.error ||
            (lang === 'mr' ? 'संपर्क माहिती जतन करणे अयशस्वी.' : 'Failed to update contact info.')
        );
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update contact details');
    } finally {
      setIsSavingContact(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-4">
      <div className="flex items-center justify-between border-b border-[#E2DACB]/60 pb-3">
        <h2 className="text-lg font-serif font-bold text-[#244A3A] flex items-center gap-2">
          <Phone className="w-5 h-5 text-[#B58A4A]" />
          <span>
            {lang === 'mr'
              ? 'संस्थेची अधिकृत संपर्क माहिती (Contact Details)'
              : 'Institute Contact Details'}
          </span>
        </h2>
        <span className="text-xs text-[#55635B] bg-[#FAF8F3] px-2.5 py-1 rounded-lg border border-[#E2DACB]">
          {lang === 'mr' ? 'MySQL तक्ता: contact_info (ID: 1)' : 'MySQL table: contact_info (ID: 1)'}
        </span>
      </div>

      <form noValidate onSubmit={handleSaveContact} className="space-y-4">
        {/* Phone and Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'दूरध्वनी क्रमांक (Phone Number) *' : 'Phone Number *'}
            </label>
            <input
              type="text"
              required
              value={phoneInput}
              aria-invalid={Boolean(contactErrors.phone)}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                if (contactErrors.phone) setContactErrors((p) => ({ ...p, phone: undefined }));
              }}
              placeholder="+91 9923512482"
              className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
                contactErrors.phone ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={contactErrors.phone} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'ईमेल पत्ता (Email Address) *' : 'Email Address *'}
            </label>
            <input
              type="email"
              required
              value={emailInput}
              aria-invalid={Boolean(contactErrors.email)}
              onChange={(e) => {
                setEmailInput(e.target.value);
                if (contactErrors.email) setContactErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="contact@shrikrushnasanstha.org"
              className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
                contactErrors.email ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={contactErrors.email} />
          </div>
        </div>

        {/* Office Address (Bilingual MR & EN) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'कार्यालयाचा पत्ता (मराठी) *' : 'Office Address (Marathi) *'}
            </label>
            <input
              type="text"
              required
              value={addressInput}
              aria-invalid={Boolean(contactErrors.address)}
              onChange={(e) => {
                setAddressInput(e.target.value);
                if (contactErrors.address) setContactErrors((p) => ({ ...p, address: undefined }));
              }}
              placeholder="मु. पो. मांडवगण, ता. जामनेर, जि. जळगाव"
              className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
                contactErrors.address ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={contactErrors.address} />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'कार्यालयाचा पत्ता (English)' : 'Office Address (English)'}
            </label>
            <input
              type="text"
              value={addressEnInput}
              onChange={(e) => setAddressEnInput(e.target.value)}
              placeholder="At Post Mandavgan, Taluka Jamner, Dist Jalgaon"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
        </div>

        {/* Taluka & District (Bilingual MR & EN) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'तालुका (मराठी)' : 'Taluka (Marathi)'}
            </label>
            <input
              type="text"
              value={talukaInput}
              onChange={(e) => setTalukaInput(e.target.value)}
              placeholder="जामनेर"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'तालुका (English)' : 'Taluka (English)'}
            </label>
            <input
              type="text"
              value={talukaEnInput}
              onChange={(e) => setTalukaEnInput(e.target.value)}
              placeholder="Jamner"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'जिल्हा (मराठी)' : 'District (Marathi)'}
            </label>
            <input
              type="text"
              value={districtInput}
              onChange={(e) => setDistrictInput(e.target.value)}
              placeholder="जळगाव"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'जिल्हा (English)' : 'District (English)'}
            </label>
            <input
              type="text"
              value={districtEnInput}
              onChange={(e) => setDistrictEnInput(e.target.value)}
              placeholder="Jalgaon"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
        </div>

        {/* Visiting Hours (Bilingual MR & EN) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'कार्यालयीन वेळ (मराठी)' : 'Visiting Hours (Marathi)'}
            </label>
            <input
              type="text"
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              placeholder="सोमवार ते शनिवार: सकाळी १०:०० ते सायंकाळी ५:००"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'कार्यालयीन वेळ (English)' : 'Visiting Hours (English)'}
            </label>
            <input
              type="text"
              value={hoursEnInput}
              onChange={(e) => setHoursEnInput(e.target.value)}
              placeholder="Mon - Sat: 10:00 AM - 5:00 PM"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
        </div>

        {/* Registration Number & Secretary Name (Bilingual MR & EN) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'नोंदणी क्रमांक (मराठी)' : 'Reg. No. (Marathi)'}
            </label>
            <input
              type="text"
              value={regNoInput}
              onChange={(e) => setRegNoInput(e.target.value)}
              placeholder="महा/१२३४/जळगाव"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'नोंदणी क्रमांक (English)' : 'Reg. No. (English)'}
            </label>
            <input
              type="text"
              value={regNoEnInput}
              onChange={(e) => setRegNoEnInput(e.target.value)}
              placeholder="MAH/1234/Jalgaon"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'सचिव नाव (मराठी)' : 'Secretary Name (Marathi)'}
            </label>
            <input
              type="text"
              value={secretaryNameInput}
              onChange={(e) => setSecretaryNameInput(e.target.value)}
              placeholder="संस्था सचिव"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'सचिव नाव (English)' : 'Secretary Name (English)'}
            </label>
            <input
              type="text"
              value={secretaryNameEnInput}
              onChange={(e) => setSecretaryNameEnInput(e.target.value)}
              placeholder="Secretary"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
            />
            <EnglishOptionalHelp />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSavingContact}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60"
        >
          {isSavingContact ? (
            <Loader2 className="w-4 h-4 animate-spin text-white" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#B58A4A]" />
          )}
          <span>
            {isSavingContact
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
