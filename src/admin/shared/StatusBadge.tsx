import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { getAdminLabel } from './adminLabels';

export interface StatusBadgeProps {
  published: boolean;
  lang: 'mr' | 'en';
  labelPublished?: string;
  labelDraft?: string;
  className?: string;
  withIcon?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  published,
  lang,
  labelPublished,
  labelDraft,
  className,
  withIcon = false,
}) => {
  const publishedText = labelPublished || getAdminLabel('published', lang);
  const draftText = labelDraft || getAdminLabel('hidden', lang);

  const defaultClasses = published
    ? 'bg-[#EAF2EC] text-[#244A3A] border border-[#C5DDD0]'
    : 'bg-[#FBECE9] text-[#8F3426] border border-[#F0C4BC]';

  return (
    <span
      className={
        className ||
        `px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${defaultClasses}`
      }
    >
      {withIcon && (published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />)}
      <span>{published ? publishedText : draftText}</span>
    </span>
  );
};
