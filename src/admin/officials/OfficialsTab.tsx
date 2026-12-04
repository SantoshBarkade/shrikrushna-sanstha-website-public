import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { OfficialItem } from '../../types';
import { OfficialsForm } from './OfficialsForm';
import { OfficialsList } from './OfficialsList';
import { useConfirm } from '../shared/useConfirm';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { applyCoverUrlInput, resolveCoverImageForSave } from '../shared/coverImageState';
import {
  FieldErrorMap,
  hasFieldErrors,
  validateImageSourceUrl,
  validateNonNegativeInt,
  validateRequiredText,
} from '../../utils/adminValidation';

interface OfficialsTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const OfficialsTab: React.FC<OfficialsTabProps> = ({ lang, showToast }) => {
  const { confirmDelete, confirmDiscard } = useConfirm();
  const { state, addOfficial, updateOfficial, deleteOfficial } = useSanstha();

  // --- 1. OFFICIALS FORM STATE ---
  const [editingOfficialId, setEditingOfficialId] = useState<string | null>(null);
  const initialOfficialRef = useRef<{
    offName: string;
    offNameEn: string;
    offRole: string;
    offRoleEn: string;
    offImageUrl: string;
    offBio: string;
    offBioEn: string;
    offPhone: string;
    offDisplayOrder: number;
    offPublished: boolean;
  } | null>(null);
  const [offName, setOffName] = useState('');
  const [offNameEn, setOffNameEn] = useState('');
  const [offRole, setOffRole] = useState('');
  const [offRoleEn, setOffRoleEn] = useState('');
  const [offImageUrl, setOffImageUrl] = useState('');
  const [isOffPhotoCleared, setIsOffPhotoCleared] = useState(false);
  const [offBio, setOffBio] = useState('');
  const [offBioEn, setOffBioEn] = useState('');
  const [offPhone, setOffPhone] = useState('');
  const [offDisplayOrder, setOffDisplayOrder] = useState<number>(0);
  const [offPublished, setOffPublished] = useState<boolean>(true);
  const [isSavingOfficial, setIsSavingOfficial] = useState(false);
  const [isDeletingOfficialId, setIsDeletingOfficialId] = useState<string | null>(null);
  const [isTogglingPublishOfficialId, setIsTogglingPublishOfficialId] = useState<string | null>(null);
  const [officialFormError, setOfficialFormError] = useState<string | null>(null);
  const [offPhotoSource, setOffPhotoSource] = useState<'upload' | 'url'>('upload');
  const [isUploadingOffPhoto, setIsUploadingOffPhoto] = useState(false);
  const [offPhotoUploadProgress, setOffPhotoUploadProgress] = useState(0);
  const [offPhotoUploadError, setOffPhotoUploadError] = useState<string | null>(null);
  const [offPendingPreview, setOffPendingPreview] = useState<string | null>(null);
  const [offFieldErrors, setOffFieldErrors] = useState<
    FieldErrorMap<'name' | 'role' | 'displayOrder' | 'photoUrl'>
  >({});

  const resetOfficialForm = () => {
    setEditingOfficialId(null);
    initialOfficialRef.current = null;
    setOffName('');
    setOffNameEn('');
    setOffRole('');
    setOffRoleEn('');
    setOffImageUrl('');
    setIsOffPhotoCleared(false);
    setOffBio('');
    setOffBioEn('');
    setOffPhone('');
    setOffDisplayOrder(0);
    setOffPublished(true);
    setOfficialFormError(null);
    setOffPhotoUploadError(null);
    setOffFieldErrors({});
    setOffPendingPreview(null);
    setIsUploadingOffPhoto(false);
    setOffPhotoUploadProgress(0);
  };

  const isOfficialDirty = (): boolean => {
    if (!editingOfficialId || !initialOfficialRef.current) return false;
    const b = initialOfficialRef.current;
    return (
      offName !== b.offName ||
      offNameEn !== b.offNameEn ||
      offRole !== b.offRole ||
      offRoleEn !== b.offRoleEn ||
      offImageUrl !== b.offImageUrl ||
      offBio !== b.offBio ||
      offBioEn !== b.offBioEn ||
      offPhone !== b.offPhone ||
      offDisplayOrder !== b.offDisplayOrder ||
      offPublished !== b.offPublished
    );
  };

  const startEditOfficial = async (item: OfficialItem) => {
    if (editingOfficialId && editingOfficialId !== item.id && isOfficialDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    initialOfficialRef.current = {
      offName: item.name || '',
      offNameEn: item.nameEn || '',
      offRole: item.role || '',
      offRoleEn: item.roleEn || '',
      offImageUrl: item.imageUrl || '',
      offBio: item.bio || '',
      offBioEn: item.bioEn || '',
      offPhone: item.phone || '',
      offDisplayOrder: item.displayOrder ?? 0,
      offPublished: item.published !== false,
    };
    setEditingOfficialId(item.id);
    setOffName(item.name || '');
    setOffNameEn(item.nameEn || '');
    setOffRole(item.role || '');
    setOffRoleEn(item.roleEn || '');
    setOffImageUrl(item.imageUrl || '');
    setIsOffPhotoCleared(false);
    setOffBio(item.bio || '');
    setOffBioEn(item.bioEn || '');
    setOffPhone(item.phone || '');
    setOffDisplayOrder(item.displayOrder ?? 0);
    setOffPublished(item.published !== false);
    setOfficialFormError(null);
    setOffPhotoUploadError(null);
    setOffFieldErrors({});
    setOffPendingPreview(null);
    setIsUploadingOffPhoto(false);
    setOffPhotoUploadProgress(0);
    if (item.imageUrl?.startsWith('https://')) {
      setOffPhotoSource('url');
    } else {
      setOffPhotoSource('upload');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditOfficial = async () => {
    if (isOfficialDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    resetOfficialForm();
  };

  const handleOffImageUrlChange = (nextUrl: string) => {
    const next = applyCoverUrlInput(nextUrl, isOffPhotoCleared);
    setOffImageUrl(next.url);
    setIsOffPhotoCleared(next.cleared);
  };

  const handleClearOffPhoto = () => {
    setOffImageUrl('');
    setIsOffPhotoCleared(true);
  };

  const handleSaveOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingOfficial) return;

    if (isUploadingOffPhoto) {
      setOfficialFormError(
        lang === 'mr'
          ? 'कृपया फोटो अपलोड पूर्ण होण्याची प्रतीक्षा करा.'
          : 'Please wait for the photo upload to finish.'
      );
      showToast(lang === 'mr' ? 'फोटो अपलोड सुरू आहे.' : 'Photo upload in progress.');
      return;
    }

    const nextErrors: FieldErrorMap<'name' | 'role' | 'displayOrder' | 'photoUrl'> = {
      name: validateRequiredText(offName, lang, 'पदाधिकाऱ्याचे मराठी नाव', 'Official Name (Marathi)', 255) || undefined,
      role: validateRequiredText(offRole, lang, 'पद / भूमिका (मराठी)', 'Role / Designation (Marathi)', 255) || undefined,
      displayOrder: validateNonNegativeInt(offDisplayOrder, lang, 'प्रदर्शन क्रम', 'Display Order') || undefined,
      photoUrl:
        validateImageSourceUrl(offImageUrl, lang, {
          required: false,
          maxLength: 500,
          labelMr: 'फोटो लिंक',
          labelEn: 'Photo URL',
        }) || undefined,
    };

    setOffFieldErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) {
      const firstErr = Object.values(nextErrors).find(Boolean) || null;
      setOfficialFormError(firstErr);
      if (firstErr) showToast(firstErr);
      return;
    }

    setOfficialFormError(null);
    setIsSavingOfficial(true);

    const existing = editingOfficialId ? (state.officials || []).find((o) => o.id === editingOfficialId) : null;

    const resolvedPhotoUrl =
      resolveCoverImageForSave({
        coverUrl: offImageUrl.trim(),
        isCleared: isOffPhotoCleared,
        isEditing: Boolean(editingOfficialId),
        existingCoverUrl: existing?.imageUrl,
        emptyClearedValue: '',
        emptyUntouchedValue: '',
        createClearedValue: '',
      }) ?? '';

    const payload = {
      name: offName.trim(),
      nameEn: offNameEn.trim(),
      role: offRole.trim(),
      roleEn: offRoleEn.trim(),
      imageUrl: resolvedPhotoUrl,
      bio: offBio.trim() || (existing?.bio ?? ''),
      bioEn: offBioEn.trim(),
      phone: offPhone.trim() || (existing?.phone ?? ''),
      displayOrder: Number(offDisplayOrder) || 0,
      published: offPublished,
    };

    try {
      if (editingOfficialId) {
        const res = await updateOfficial(editingOfficialId, payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'पदाधिकारी माहिती यशस्वीरित्या अद्ययावत केली!' : 'Official updated successfully!');
          resetOfficialForm();
        } else {
          setOfficialFormError(res.error || (lang === 'mr' ? 'अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update official.'));
          showToast(res.error || (lang === 'mr' ? 'अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update official.'));
        }
      } else {
        const res = await addOfficial(payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'नवीन पदाधिकारी यशस्वीरित्या जोडले!' : 'Official added successfully!');
          resetOfficialForm();
        } else {
          setOfficialFormError(res.error || (lang === 'mr' ? 'जतन करण्यात त्रुटी आली.' : 'Failed to add official.'));
          showToast(res.error || (lang === 'mr' ? 'जतन करण्यात त्रुटी आली.' : 'Failed to add official.'));
        }
      }
    } catch (err: any) {
      setOfficialFormError(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsSavingOfficial(false);
    }
  };

  const handleDeleteOfficial = async (off: OfficialItem) => {
    const ok = await confirmDelete(off.name, lang);
    if (!ok) return;

    setIsDeletingOfficialId(off.id);
    try {
      const res = await deleteOfficial(off.id);
      if (res.success) {
        showToast(lang === 'mr' ? 'पदाधिकारी यशस्वीरित्या हटवले.' : 'Official deleted successfully.');
        if (editingOfficialId === off.id) {
          resetOfficialForm();
        }
      } else {
        showToast(res.error || (lang === 'mr' ? 'हटवण्यात त्रुटी आली.' : 'Failed to delete official.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsDeletingOfficialId(null);
    }
  };

  const handleTogglePublishOfficial = async (off: OfficialItem) => {
    setIsTogglingPublishOfficialId(off.id);
    const newStatus = off.published === false ? true : false;
    try {
      const res = await updateOfficial(off.id, { published: newStatus });
      if (res.success) {
        showToast(
          newStatus
            ? lang === 'mr'
              ? 'पदाधिकारी प्रकाशित केले.'
              : 'Official published.'
            : lang === 'mr'
            ? 'पदाधिकारी लपवले.'
            : 'Official hidden.'
        );
      } else {
        showToast(res.error || (lang === 'mr' ? 'स्थिती बदलण्यात त्रुटी आली.' : 'Failed to change status.'));
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error.'));
    } finally {
      setIsTogglingPublishOfficialId(null);
    }
  };

  useRegisterWorkspaceDirty('officials', 'form', () =>
    isOfficialDirty() ||
    (!editingOfficialId &&
      Boolean(offName.trim() || offRole.trim() || offBio.trim() || offImageUrl.trim()))
  );

  return (
    <div className="space-y-6">
      <OfficialsForm
        lang={lang}
        editingOfficialId={editingOfficialId}
        onCancelEdit={handleCancelEditOfficial}
        onSubmit={handleSaveOfficial}
        isSavingOfficial={isSavingOfficial}
        officialFormError={officialFormError}
        fieldErrors={offFieldErrors}
        offName={offName}
        setOffName={(v) => {
          setOffName(v);
          if (offFieldErrors.name) setOffFieldErrors((p) => ({ ...p, name: undefined }));
        }}
        offNameEn={offNameEn}
        setOffNameEn={setOffNameEn}
        offRole={offRole}
        setOffRole={(v) => {
          setOffRole(v);
          if (offFieldErrors.role) setOffFieldErrors((p) => ({ ...p, role: undefined }));
        }}
        offRoleEn={offRoleEn}
        setOffRoleEn={setOffRoleEn}
        offDisplayOrder={offDisplayOrder}
        setOffDisplayOrder={(v) => {
          setOffDisplayOrder(v);
          if (offFieldErrors.displayOrder) setOffFieldErrors((p) => ({ ...p, displayOrder: undefined }));
        }}
        offBio={offBio}
        setOffBio={setOffBio}
        offBioEn={offBioEn}
        setOffBioEn={setOffBioEn}
        offPublished={offPublished}
        setOffPublished={setOffPublished}
        offImageUrl={offImageUrl}
        setOffImageUrl={(v) => {
          handleOffImageUrlChange(v);
          if (offFieldErrors.photoUrl) setOffFieldErrors((p) => ({ ...p, photoUrl: undefined }));
        }}
        onClearPhoto={handleClearOffPhoto}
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

      <OfficialsList
        lang={lang}
        officials={state.officials || []}
        onEdit={startEditOfficial}
        onDelete={handleDeleteOfficial}
        onTogglePublish={handleTogglePublishOfficial}
        isDeletingId={isDeletingOfficialId}
        isTogglingPublishId={isTogglingPublishOfficialId}
      />
    </div>
  );
};
