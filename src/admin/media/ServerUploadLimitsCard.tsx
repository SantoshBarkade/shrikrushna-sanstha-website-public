import React, { useState, useEffect } from 'react';
import { Server, CheckCircle2, AlertTriangle, RefreshCw, HardDrive, ShieldCheck } from 'lucide-react';
import { API_BASE, getStoredToken } from '../../api/client';

interface ServerLimitsData {
  upload_max_filesize: string;
  post_max_size: string;
  memory_limit: string;
  max_execution_time: number;
  max_input_time: number;
  max_image_mb: number;
  max_pdf_mb: number;
  max_video_mb: number;
  max_batch_files: number;
  max_image_megapixels: number;
  directories: Record<string, { folder: string; exists: boolean; writable: boolean }>;
}

export const ServerUploadLimitsCard: React.FC<{ lang: 'mr' | 'en' }> = ({ lang }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [limits, setLimits] = useState<ServerLimitsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLimits = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/upload.php?action=limits`, {
        headers: {
          Authorization: `Bearer ${token || ''}`,
          Accept: 'application/json',
        },
      });
      const data = await res.json();
      if (data.success && data.limits) {
        setLimits(data.limits);
      } else {
        setError(data.message || 'Failed to fetch server limits');
      }
    } catch {
      setError(
        lang === 'mr'
          ? 'स्थानिक PHP सर्व्हरशी संपर्क होऊ शकला नाही.'
          : 'Could not connect to local PHP server.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !limits) {
      fetchLimits();
    }
  }, [isOpen]);

  return (
    <div className="bg-white rounded-2xl border border-[#E2DACB] overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#FAF8F3] transition-colors cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#244A3A] text-[#B58A4A] flex items-center justify-center shrink-0">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'सर्व्हर अपलोड मर्यादा व आरोग्य (Server Upload Limits & Health)' : 'Server Upload Limits & Diagnostics'}
            </h4>
            <p className="text-[11px] text-[#55635B]">
              {lang === 'mr' ? 'PHP ini मर्यादा आणि फोल्डर परवानग्या तपासा' : 'Check active PHP ini parameters and directory write status'}
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-[#244A3A]">
          {isOpen ? (lang === 'mr' ? 'लपवा ▲' : 'Hide ▲') : (lang === 'mr' ? 'पहा ▼' : 'View ▼')}
        </span>
      </button>

      {isOpen && (
        <div className="p-5 border-t border-[#E2DACB] bg-[#FAF8F3] space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#244A3A] flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-[#B58A4A]" />
              <span>{lang === 'mr' ? 'सक्रिय सर्व्हर मापदंड:' : 'Active Server Configuration:'}</span>
            </span>
            <button
              type="button"
              onClick={fetchLimits}
              disabled={isLoading}
              className="inline-flex items-center gap-1 text-[11px] text-[#244A3A] font-semibold hover:underline cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{lang === 'mr' ? 'रिफ्रेश करा' : 'Refresh'}</span>
            </button>
          </div>

          {error && (
            <div className="p-3 bg-[#FBECE9] border border-[#E8B4AC] rounded-xl text-xs text-[#8F3426] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {limits && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-[#D8CEBE]">
                <span className="text-[11px] text-[#55635B] block">upload_max_filesize</span>
                <span className="font-bold text-[#244A3A] text-sm">{limits.upload_max_filesize}</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#D8CEBE]">
                <span className="text-[11px] text-[#55635B] block">post_max_size</span>
                <span className="font-bold text-[#244A3A] text-sm">{limits.post_max_size}</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#D8CEBE]">
                <span className="text-[11px] text-[#55635B] block">memory_limit</span>
                <span className="font-bold text-[#244A3A] text-sm">{limits.memory_limit}</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#D8CEBE]">
                <span className="text-[11px] text-[#55635B] block">max_execution_time</span>
                <span className="font-bold text-[#244A3A] text-sm">{limits.max_execution_time}s</span>
              </div>
            </div>
          )}

          {limits?.directories && (
            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-bold text-[#244A3A] flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{lang === 'mr' ? 'अपलोड फोल्डर्स स्थिती (Write Permissions):' : 'Upload Folders Status:'}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(limits.directories).map(([key, dir]) => (
                  <span
                    key={key}
                    className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border font-mono ${
                      dir.writable
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {dir.writable ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-3 h-3 text-red-600" />
                    )}
                    <span>{dir.folder}/</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
