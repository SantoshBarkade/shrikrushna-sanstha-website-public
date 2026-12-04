import React from 'react';
import { InlineFieldError } from './InlineFieldError';

export const ENGLISH_OPTIONAL_HELP_TEXT = 'रिकामे ठेवल्यास इंग्रजी वेबसाइटवर मराठी मजकूर दिसेल. / If left empty, the English website shows the Marathi text.';

export const EnglishOptionalHelp: React.FC<{ className?: string }> = ({
  className = 'text-[11px] text-[#7A8B7B] mt-1',
}) => <p className={className}>{ENGLISH_OPTIONAL_HELP_TEXT}</p>;

export interface BilingualTextFieldProps {
  labelMr: React.ReactNode;
  labelEn: React.ReactNode;
  valueMr: string;
  onChangeMr: (val: string) => void;
  valueEn: string;
  onChangeEn: (val: string) => void;
  placeholderMr?: string;
  placeholderEn?: string;
  requiredMr?: boolean;
  requiredEn?: boolean;
  multiline?: boolean;
  rows?: number;
  type?: string;
  containerClassName?: string;
  labelClassName?: string;
  inputClassName?: string;
  inputClassNameMr?: string;
  inputClassNameEn?: string;
  idMr?: string;
  idEn?: string;
  disabled?: boolean;
  showEnglishHelp?: boolean;
  errorMr?: string | null;
  errorEn?: string | null;
}

export const BilingualTextField: React.FC<BilingualTextFieldProps> = ({
  labelMr,
  labelEn,
  valueMr,
  onChangeMr,
  valueEn,
  onChangeEn,
  placeholderMr,
  placeholderEn,
  requiredMr = false,
  requiredEn = false,
  multiline = false,
  rows = 2,
  type = 'text',
  containerClassName = 'grid grid-cols-1 sm:grid-cols-2 gap-4',
  labelClassName = 'block text-xs font-bold text-[#244A3A] mb-1',
  inputClassName,
  inputClassNameMr,
  inputClassNameEn,
  idMr,
  idEn,
  disabled = false,
  showEnglishHelp = true,
  errorMr,
  errorEn,
}) => {
  const defaultClass = multiline
    ? 'w-full px-3.5 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]'
    : 'w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]';

  const errBorder = ' border-[#C84B31] focus:border-[#8F3426]';
  const finalClassMr = `${inputClassNameMr || inputClassName || defaultClass}${errorMr ? errBorder : ''}`;
  const finalClassEn = `${inputClassNameEn || inputClassName || defaultClass}${errorEn ? errBorder : ''}`;

  return (
    <div className={containerClassName}>
      <div>
        <label htmlFor={idMr} className={labelClassName}>
          {labelMr}
        </label>
        {multiline ? (
          <textarea
            id={idMr}
            rows={rows}
            required={requiredMr}
            disabled={disabled}
            aria-invalid={Boolean(errorMr)}
            value={valueMr}
            onChange={(e) => onChangeMr(e.target.value)}
            placeholder={placeholderMr}
            className={finalClassMr}
          />
        ) : (
          <input
            id={idMr}
            type={type}
            required={requiredMr}
            disabled={disabled}
            aria-invalid={Boolean(errorMr)}
            value={valueMr}
            onChange={(e) => onChangeMr(e.target.value)}
            placeholder={placeholderMr}
            className={finalClassMr}
          />
        )}
        <InlineFieldError message={errorMr} />
      </div>

      <div>
        <label htmlFor={idEn} className={labelClassName}>
          {labelEn}
        </label>
        {multiline ? (
          <textarea
            id={idEn}
            rows={rows}
            required={requiredEn}
            disabled={disabled}
            aria-invalid={Boolean(errorEn)}
            value={valueEn}
            onChange={(e) => onChangeEn(e.target.value)}
            placeholder={placeholderEn}
            className={finalClassEn}
          />
        ) : (
          <input
            id={idEn}
            type={type}
            required={requiredEn}
            disabled={disabled}
            aria-invalid={Boolean(errorEn)}
            value={valueEn}
            onChange={(e) => onChangeEn(e.target.value)}
            placeholder={placeholderEn}
            className={finalClassEn}
          />
        )}
        <InlineFieldError message={errorEn} />
        {showEnglishHelp && <EnglishOptionalHelp />}
      </div>
    </div>
  );
};
