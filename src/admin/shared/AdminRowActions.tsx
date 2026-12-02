import React from 'react';
import { Edit3, Trash2, Loader2 } from 'lucide-react';
import { PublishToggle } from './PublishToggle';
import { getAdminLabel } from './adminLabels';

export interface AdminRowActionsProps {
  lang: 'mr' | 'en';
  onEdit: () => void;
  onDelete: () => void;
  isDeleting?: boolean;
  onTogglePublish?: () => void;
  isPublished?: boolean;
  isTogglingPublish?: boolean;
  publishTitle?: string;
  editTitle?: string;
  deleteTitle?: string;
  className?: string;
  buttonClassName?: string;
  publishButtonClassName?: string;
  deleteButtonClassName?: string;
  extraActions?: React.ReactNode;
}

export const AdminRowActions: React.FC<AdminRowActionsProps> = ({
  lang,
  onEdit,
  onDelete,
  isDeleting = false,
  onTogglePublish,
  isPublished = true,
  isTogglingPublish = false,
  publishTitle,
  editTitle,
  deleteTitle,
  className = 'flex items-center gap-1 self-end sm:self-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2DACB]/60 w-full sm:w-auto justify-end',
  buttonClassName = 'p-2 text-[#244A3A] hover:bg-white rounded-lg cursor-pointer transition-colors disabled:opacity-40',
  publishButtonClassName,
  deleteButtonClassName = 'p-2 text-[#8F3426] hover:bg-[#FBECE9] rounded-lg cursor-pointer disabled:opacity-40 transition-colors',
  extraActions,
}) => {
  return (
    <div className={className}>
      {extraActions}
      {onTogglePublish && (
        <PublishToggle
          isPublished={isPublished}
          isToggling={isTogglingPublish}
          onToggle={onTogglePublish}
          lang={lang}
          title={publishTitle}
          className={publishButtonClassName || buttonClassName}
        />
      )}
      <button
        type="button"
        onClick={onEdit}
        className={buttonClassName}
        title={editTitle || getAdminLabel('edit', lang)}
        aria-label={editTitle || getAdminLabel('edit', lang)}
      >
        <Edit3 className="w-4 h-4" />
      </button>
      <button
        type="button"
        disabled={isDeleting}
        onClick={onDelete}
        className={deleteButtonClassName}
        title={deleteTitle || getAdminLabel('delete', lang)}
        aria-label={deleteTitle || getAdminLabel('delete', lang)}
      >
        {isDeleting ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#8F3426]" />
        ) : (
          <Trash2 className="w-4 h-4" />
        )}
      </button>
    </div>
  );
};
