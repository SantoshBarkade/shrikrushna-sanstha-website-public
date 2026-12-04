import React from 'react';
import { AlertCircle } from 'lucide-react';

interface InlineFieldErrorProps {
  message?: string | null;
  id?: string;
}

export const InlineFieldError: React.FC<InlineFieldErrorProps> = ({ message, id }) => {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-[#8F3426]"
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
};
