import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export interface AdminToastProps {
  message: string | null;
}

export const AdminToast: React.FC<AdminToastProps> = ({ message }) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 bg-[#244A3A] text-white px-4 py-3 rounded-xl shadow-xl border border-[#B58A4A] flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
      <CheckCircle2 className="w-4 h-4 text-[#B58A4A] shrink-0" />
      <span>{message}</span>
    </div>
  );
};
