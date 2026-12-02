import React from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { getAdminLabel } from './adminLabels';

export interface PublishToggleProps {
  isPublished: boolean;
  isToggling?: boolean;
  onToggle: () => void;
  lang: 'mr' | 'en';
  title?: string;
  className?: string;
  disabled?: boolean;
}

export const PublishToggle: React.FC<PublishToggleProps> = ({
  isPublished,
  isToggling = false,
  onToggle,
  lang,
  title,
  className,
  disabled = false,
}) => {
  const defaultTitle = isPublished
    ? getAdminLabel('hide', lang)
    : getAdminLabel('publish', lang);

  return (
    <button
      type="button"
      disabled={disabled || isToggling}
      onClick={onToggle}
      className={
        className ||
        'p-2 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer disabled:opacity-40 transition-colors'
      }
      title={title || defaultTitle}
      aria-label={title || defaultTitle}
    >
      {isToggling ? (
        <Loader2 className="w-4 h-4 animate-spin text-[#244A3A]" />
      ) : isPublished ? (
        <Eye className="w-4 h-4 text-[#244A3A]" />
      ) : (
        <EyeOff className="w-4 h-4 text-[#8F3426]" />
      )}
    </button>
  );
};
