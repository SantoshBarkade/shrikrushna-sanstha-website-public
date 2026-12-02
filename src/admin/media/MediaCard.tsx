import React from 'react';
import { MediaFileItem } from '../../types';
import { formatFileSize } from './mediaUtils';
import {
  FileText,
  Video,
  CheckCircle2,
  Info,
  Check,
  Copy,
  Edit3,
  Trash2,
} from 'lucide-react';

export interface MediaCardProps {
  file: MediaFileItem;
  lang: 'mr' | 'en';
  isCopied: boolean;
  onCopyUrl: (file: MediaFileItem) => void;
  onEditAlt: (file: MediaFileItem) => void;
  onDeleteClick: (file: MediaFileItem) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  file,
  lang,
  isCopied,
  onCopyUrl,
  onEditAlt,
  onDeleteClick,
}) => {
  const isImage = file.mimeType?.startsWith('image/');
  const isVideo = file.mimeType?.startsWith('video/') || file.fileName?.toLowerCase().endsWith('.mp4');
  const refCount = file.referenceCount ?? 0;
  const isInUse = refCount > 0;

  return (
    <div className="bg-white rounded-2xl border border-[#E2DACB] overflow-hidden shadow-2xs hover:border-[#244A3A] transition-all flex flex-col justify-between">
      <div>
        {/* Media Thumbnail */}
        <div className="relative aspect-16/10 bg-[#FAF8F3] border-b border-[#EFE9DC] overflow-hidden flex items-center justify-center">
          {isImage ? (
            <img
              src={file.filePath}
              alt={file.altTextMr || file.altTextEn || file.fileName}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : isVideo ? (
            <div className="flex flex-col items-center justify-center text-[#244A3A] space-y-1.5 p-4">
              <Video className="w-10 h-10 text-[#244A3A]" />
              <span className="text-[11px] font-mono text-center truncate max-w-[200px]" title={file.fileName}>
                {file.fileName}
              </span>
              <span className="text-[10px] text-[#55635B] font-mono">
                {formatFileSize(file.fileSizeBytes)}
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-[#55635B] space-y-2 p-4">
              <FileText className="w-12 h-12 text-[#9A6B26]" />
              <span className="text-[11px] font-mono text-center truncate max-w-[200px]">
                {file.fileName}
              </span>
            </div>
          )}

          {/* Usage Badge (Top Right) */}
          <div className="absolute top-2.5 right-2.5">
            {isInUse ? (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600/90 text-white backdrop-blur-xs shadow-xs">
                <CheckCircle2 className="w-3 h-3" />
                <span>वापरात आहे ({refCount})</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/90 text-white backdrop-blur-xs shadow-xs">
                <Info className="w-3 h-3" />
                <span>वापरात नाही (0)</span>
              </span>
            )}
          </div>

          {/* Type Badge (Top Left) */}
          <div className="absolute top-2.5 left-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-black/60 text-white backdrop-blur-xs">
              {file.fileType}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4 space-y-3">
          {/* Filename and Size */}
          <div className="space-y-1">
            <h4
              className="text-xs font-serif font-bold text-[#244A3A] truncate"
              title={file.fileName}
            >
              {file.fileName}
            </h4>
            <div className="flex items-center justify-between text-[11px] text-[#55635B] font-mono">
              <span>{formatFileSize(file.fileSizeBytes)}</span>
              <span>{file.createdAt?.substring(0, 10)}</span>
            </div>
          </div>

          {/* Relative File URL box */}
          <div className="p-2 bg-[#FAF8F3] rounded-lg border border-[#EFE9DC] text-[11px] font-mono text-[#55635B] truncate">
            {file.filePath}
          </div>

          {/* Alt text snippet if set */}
          {(file.altTextMr || file.altTextEn) && (
            <div className="text-[11px] text-[#7A5C32] italic space-y-0.5">
              {file.altTextMr && <p className="truncate">MR: {file.altTextMr}</p>}
              {file.altTextEn && <p className="truncate">EN: {file.altTextEn}</p>}
            </div>
          )}

          {/* References breakdown if in-use */}
          {isInUse && file.references && file.references.length > 0 && (
            <div className="pt-1">
              <span className="text-[10.5px] font-bold text-[#55635B] uppercase tracking-wider block mb-1">
                {lang === 'mr' ? 'वापर ठिकाणे:' : 'Referenced In:'}
              </span>
              <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                {file.references.map((ref, rIdx) => (
                  <span
                    key={rIdx}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                  >
                    {ref.table} #{ref.id}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Card Actions Footer */}
      <div className="px-4 py-3 bg-[#FAF8F3] border-t border-[#EFE9DC] flex items-center justify-between gap-2">
        <button
          onClick={() => onCopyUrl(file)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#F2ECE1] border border-[#D8CEBE] rounded-lg text-xs font-semibold text-[#244A3A] transition-colors cursor-pointer"
        >
          {isCopied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-700">{lang === 'mr' ? 'कॉपी झाले!' : 'Copied!'}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'लिंक कॉपी' : 'Copy URL'}</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onEditAlt(file)}
            title="Alt मजकूर बदला"
            className="p-1.5 rounded-lg border border-[#D8CEBE] hover:bg-white text-[#55635B] transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onDeleteClick(file)}
            title={
              isInUse
                ? 'हा घटक इतरत्र वापरात असल्याने हटवता येत नाही'
                : 'फाइल हटवा'
            }
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isInUse
                ? 'border border-amber-300 text-amber-700 bg-amber-50 hover:bg-amber-100'
                : 'border border-red-200 text-red-700 bg-red-50 hover:bg-red-100'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
