import React from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { getAdminLabel } from './adminLabels';

export interface AdminFormActionsProps {
  isSaving: boolean;
  isEditing?: boolean;
  lang: 'mr' | 'en';
  onCancel?: () => void;
  saveTextMr?: string;
  saveTextEn?: string;
  updateTextMr?: string;
  updateTextEn?: string;
  savingTextMr?: string;
  savingTextEn?: string;
  cancelTextMr?: string;
  cancelTextEn?: string;
  className?: string;
  submitButtonClassName?: string;
  cancelButtonClassName?: string;
  icon?: React.ReactNode;
}

export const AdminFormActions: React.FC<AdminFormActionsProps> = ({
  isSaving,
  isEditing = false,
  lang,
  onCancel,
  saveTextMr,
  saveTextEn,
  updateTextMr,
  updateTextEn,
  savingTextMr,
  savingTextEn,
  cancelTextMr,
  cancelTextEn,
  className,
  submitButtonClassName,
  cancelButtonClassName,
  icon,
}) => {
  const defaultSavingText = getAdminLabel('saving', lang);
  const defaultSaveText = getAdminLabel('save', lang);
  const defaultUpdateText = getAdminLabel('save', lang);
  const defaultCancelText = getAdminLabel('cancel', lang);

  const submitText = isSaving
    ? (lang === 'mr' ? (savingTextMr || defaultSavingText) : (savingTextEn || defaultSavingText))
    : isEditing
    ? (lang === 'mr' ? (updateTextMr || defaultUpdateText) : (updateTextEn || defaultUpdateText))
    : (lang === 'mr' ? (saveTextMr || defaultSaveText) : (saveTextEn || defaultSaveText));

  return (
    <div className={className || (onCancel ? 'flex items-center justify-end gap-3 pt-4 border-t border-[#E2DACB]' : undefined)}>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className={
            cancelButtonClassName ||
            'px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50'
          }
        >
          {lang === 'mr' ? (cancelTextMr || defaultCancelText) : (cancelTextEn || defaultCancelText)}
        </button>
      )}
      <button
        type="submit"
        disabled={isSaving}
        className={
          submitButtonClassName ||
          'inline-flex items-center gap-2 px-6 py-3 bg-[#244A3A] hover:bg-[#183328] disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer'
        }
      >
        {isSaving ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#B58A4A]" />
        ) : icon !== undefined ? (
          icon
        ) : (
          <Plus className="w-4 h-4 text-[#B58A4A]" />
        )}
        <span>{submitText}</span>
      </button>
    </div>
  );
};
