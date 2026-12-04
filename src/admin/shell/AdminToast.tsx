import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface AdminToastProps {
  message: string | null;
  variant?: 'success' | 'error';
}

export const AdminToast: React.FC<AdminToastProps> = ({ message, variant = 'success' }) => {
  if (!message) return null;
  const isError = variant === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl border flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
        isError
          ? 'bg-[#8F3426] text-white border-[#F3B7AD]'
          : 'bg-[#244A3A] text-white border-[#B58A4A]'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 text-[#F3B7AD] shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-[#B58A4A] shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
};
