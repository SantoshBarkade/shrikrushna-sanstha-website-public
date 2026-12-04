import React from 'react';
import { AlertCircle } from 'lucide-react';
import { OfficialsPhotoField } from './OfficialsPhotoField';
import { AdminFormActions } from '../shared/AdminFormActions';
import { BilingualTextField } from '../shared/BilingualTextField';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap } from '../../utils/adminValidation';

interface OfficialsFormProps {
  lang: 'mr' | 'en';
  editingOfficialId: string | null;
  onCancelEdit: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSavingOfficial: boolean;
  officialFormError: string | null;
  fieldErrors?: FieldErrorMap<'name' | 'role' | 'displayOrder' | 'photoUrl'>;
  offName: string;
  setOffName: (v: string) => void;
  offNameEn: string;
  setOffNameEn: (v: string) => void;
  offRole: string;
  setOffRole: (v: string) => void;
  offRoleEn: string;
  setOffRoleEn: (v: string) => void;
  offDisplayOrder: number;
  setOffDisplayOrder: (v: number) => void;
  offBio: string;
  setOffBio: (v: string) => void;
  offBioEn: string;
  setOffBioEn: (v: string) => void;
  offPublished: boolean;
  setOffPublished: (v: boolean) => void;
  offImageUrl: string;
  setOffImageUrl: (v: string) => void;
  onClearPhoto?: () => void;
  offPhotoSource: 'upload' | 'url';
  setOffPhotoSource: (s: 'upload' | 'url') => void;
  isUploadingOffPhoto: boolean;
  setIsUploadingOffPhoto: (b: boolean) => void;
  offPhotoUploadProgress: number;
  setOffPhotoUploadProgress: (n: number) => void;
  offPhotoUploadError: string | null;
  setOffPhotoUploadError: (e: string | null) => void;
  offPendingPreview: string | null;
  setOffPendingPreview: (p: string | null) => void;
  showToast: (msg: string) => void;
}

export const OfficialsForm: React.FC<OfficialsFormProps> = ({
  lang,
  editingOfficialId,
  onCancelEdit,
  onSubmit,
  isSavingOfficial,
  officialFormError,
  fieldErrors,
  offName,
  setOffName,
  offNameEn,
  setOffNameEn,
  offRole,
  setOffRole,
  offRoleEn,
  setOffRoleEn,
  offDisplayOrder,
  setOffDisplayOrder,
  offBio,
  setOffBio,
  offBioEn,
  setOffBioEn,
  offPublished,
  setOffPublished,
  offImageUrl,
  setOffImageUrl,
  onClearPhoto,
  offPhotoSource,
  setOffPhotoSource,
  isUploadingOffPhoto,
  setIsUploadingOffPhoto,
  offPhotoUploadProgress,
  setOffPhotoUploadProgress,
  offPhotoUploadError,
  setOffPhotoUploadError,
  offPendingPreview,
  setOffPendingPreview,
  showToast,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#E2DACB] space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#244A3A]">
            {editingOfficialId
              ? lang === 'mr'
                ? 'पदाधिकारी माहिती संपादित करा (Edit Official)'
                : 'Edit Official Details'
              : lang === 'mr'
              ? 'नवीन पदाधिकारी जोडा (Add Official)'
              : 'Add Official'}
          </h2>
          <p className="text-xs text-[#55635B] mt-0.5">
            {lang === 'mr'
              ? 'मराठी आणि इंग्रजी दोन्ही भाषांमध्ये स्वतंत्र माहिती नोंदवा.'
              : 'Register official profile with independent Marathi and English fields.'}
          </p>
        </div>
        {editingOfficialId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-semibold text-[#8F3426] underline cursor-pointer"
          >
            {lang === 'mr' ? 'रद्द करा' : 'Cancel Edit'}
          </button>
        )}
      </div>

      {officialFormError && (
        <div className="p-3 bg-[#FBECE9] border border-[#ECCAC3] rounded-xl text-xs text-[#8F3426] font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{officialFormError}</span>
        </div>
      )}

      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <BilingualTextField
          labelMr={lang === 'mr' ? 'पदाधिकाऱ्याचे पूर्ण नाव (मराठी) *' : 'Full Name (Marathi) *'}
          labelEn={lang === 'mr' ? 'नाव (English)' : 'Full Name (English)'}
          valueMr={offName}
          onChangeMr={setOffName}
          valueEn={offNameEn}
          onChangeEn={setOffNameEn}
          placeholderMr="उदा. श्री. दिलीप निकम"
          placeholderEn="e.g. Shri. Dilip Nikam"
          errorMr={fieldErrors?.name}
          requiredMr
          inputClassName="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
        />

        <BilingualTextField
          labelMr={lang === 'mr' ? 'पद / भूमिका (मराठी) *' : 'Role / Designation (Marathi) *'}
          labelEn={lang === 'mr' ? 'पद (English)' : 'Role / Designation (English)'}
          valueMr={offRole}
          onChangeMr={setOffRole}
          valueEn={offRoleEn}
          onChangeEn={setOffRoleEn}
          placeholderMr="उदा. अध्यक्ष / सचिव / कोषाध्यक्ष"
          placeholderEn="e.g. President / Secretary"
          errorMr={fieldErrors?.role}
          requiredMr
          inputClassName="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#244A3A] mb-1">
              {lang === 'mr' ? 'प्रदर्शन क्रम (Display Order)' : 'Display Order (e.g. 1, 2, 3)'}
            </label>
            <input
              type="number"
              min="0"
              value={offDisplayOrder}
              aria-invalid={Boolean(fieldErrors?.displayOrder)}
              onChange={(e) => setOffDisplayOrder(parseInt(e.target.value, 10) || 0)}
              className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:bg-white focus:outline-hidden ${
                fieldErrors?.displayOrder ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
              }`}
            />
            <InlineFieldError message={fieldErrors?.displayOrder} />
          </div>
        </div>

        {/* Photo Upload & Preview Component */}
        <OfficialsPhotoField
          lang={lang}
          offName={offName}
          offNameEn={offNameEn}
          offImageUrl={offImageUrl}
          setOffImageUrl={setOffImageUrl}
          onClearPhoto={onClearPhoto}
          photoUrlFieldError={fieldErrors?.photoUrl}
          offPhotoSource={offPhotoSource}
          setOffPhotoSource={setOffPhotoSource}
          isUploadingOffPhoto={isUploadingOffPhoto}
          setIsUploadingOffPhoto={setIsUploadingOffPhoto}
          offPhotoUploadProgress={offPhotoUploadProgress}
          setOffPhotoUploadProgress={setOffPhotoUploadProgress}
          offPhotoUploadError={offPhotoUploadError}
          setOffPhotoUploadError={setOffPhotoUploadError}
          offPendingPreview={offPendingPreview}
          setOffPendingPreview={setOffPendingPreview}
          showToast={showToast}
        />

        <BilingualTextField
          labelMr={lang === 'mr' ? 'संक्षिप्त माहिती / बायो (मराठी)' : 'Short Bio / Info (Marathi)'}
          labelEn={lang === 'mr' ? 'माहिती / बायो (English)' : 'Short Bio / Info (English)'}
          valueMr={offBio}
          onChangeMr={setOffBio}
          valueEn={offBioEn}
          onChangeEn={setOffBioEn}
          placeholderMr={lang === 'mr' ? 'पदाधिकाऱ्याविषयी माहिती...' : 'Brief description in Marathi...'}
          placeholderEn="Brief bio in English..."
          multiline
          rows={2}
          inputClassName="w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
        />

        <div className="p-3 bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#244A3A] block">
              {lang === 'mr' ? 'वेबसाइटवर प्रकाशित करा (Publish on Website)' : 'Publish on Website'}
            </span>
            <span className="text-[11px] text-[#55635B]">
              {offPublished
                ? lang === 'mr'
                  ? 'हा पदाधिकारी वेबसाइटवर सर्वांना दिसेल.'
                  : 'This official will be publicly visible.'
                : lang === 'mr'
                ? 'लपवलेले - सामान्य जनतेला दिसणार नाही.'
                : 'Hidden from public view.'}
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={offPublished}
              onChange={(e) => setOffPublished(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#244A3A]"></div>
          </label>
        </div>

        <AdminFormActions
          isSaving={isSavingOfficial}
          isEditing={Boolean(editingOfficialId)}
          lang={lang}
          submitButtonClassName="inline-flex items-center gap-2 px-6 py-3 bg-[#244A3A] hover:bg-[#183328] text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60"
        />
      </form>
    </div>
  );
};
