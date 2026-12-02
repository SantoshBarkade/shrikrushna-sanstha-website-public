import React from 'react';
import { Search, X } from 'lucide-react';
import { getAdminLabel } from './adminLabels';

export interface AdminSearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  lang?: 'mr' | 'en';
  className?: string;
  inputClassName?: string;
  searchIconClassName?: string;
  clearButtonClassName?: string;
  clearAriaLabel?: string;
}

export const AdminSearchBar: React.FC<AdminSearchBarProps> = ({
  value,
  onChange,
  placeholder,
  lang = 'mr',
  className = 'relative flex-1 max-w-md',
  inputClassName = 'w-full pl-9 pr-8 py-2 bg-[#FAF8F3] border border-[#E2DACB] rounded-xl text-xs text-[#244A3A] focus:outline-hidden focus:border-[#244A3A] focus:bg-white transition-all placeholder:text-[#55635B]/60',
  searchIconClassName = 'w-4 h-4 text-[#55635B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none',
  clearButtonClassName = 'absolute right-2.5 top-1/2 -translate-y-1/2 text-[#55635B] hover:text-[#244A3A] p-0.5 cursor-pointer',
  clearAriaLabel,
}) => {
  const defaultClearLabel = lang === 'mr' ? 'शोध साफ करा' : 'Clear search';

  return (
    <div className={className}>
      <Search className={searchIconClassName} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || (getAdminLabel('search', lang) + '...')}
        className={inputClassName}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={clearAriaLabel || defaultClearLabel}
          className={clearButtonClassName}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : null}
    </div>
  );
};
