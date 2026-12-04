import React from 'react';
import { MediaFileItem } from '../../types';
import { Edit3, X, Loader2, CheckCircle2, ShieldAlert, AlertCircle, Trash2 } from 'lucide-react';
import { EnglishOptionalHelp } from '../shared/BilingualTextField';

export interface MediaModalsProps {
  lang: 'mr' | 'en';
  editingMedia: MediaFileItem | null;
  setEditingMedia: (m: MediaFileItem | null) => void;
  altTextMr: string;
  setAltTextMr: (txt: string) => void;
  altTextEn: string;
  setAltTextEn: (txt: string) => void;
  isSavingAlt: boolean;
  handleSaveAltText: (e: React.FormEvent) => void;
  inUseBlockedMedia: MediaFileItem | null;
  setInUseBlockedMedia: (m: MediaFileItem | null) => void;
  mediaToDelete: MediaFileItem | null;
  setMediaToDelete: (m: MediaFileItem | null) => void;
  isDeleting: boolean;
  handleConfirmDelete: () => void;
  bulkDeleteModal: {
    mode: 'selected' | 'all_unused';
    files: MediaFileItem[];
  } | null;
  setBulkDeleteModal: (
    m: { mode: 'selected' | 'all_unused'; files: MediaFileItem[] } | null
  ) => void;
  isBulkDeleting: boolean;
  handleConfirmBulkDelete: () => void;
}

export const MediaModals: React.FC<MediaModalsProps> = ({
  lang,
  editingMedia,
  setEditingMedia,
  altTextMr,
  setAltTextMr,
  altTextEn,
  setAltTextEn,
  isSavingAlt,
  handleSaveAltText,
  inUseBlockedMedia,
  setInUseBlockedMedia,
  mediaToDelete,
  setMediaToDelete,
  isDeleting,
  handleConfirmDelete,
  bulkDeleteModal,
  setBulkDeleteModal,
  isBulkDeleting,
  handleConfirmBulkDelete,
}) => {
  return (
    <>
      {/* Alt Text Edit Modal */}
      {editingMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!isSavingAlt) setEditingMedia(null);
          }}
        >
          <div
            className="bg-white border border-[#D8CEBE] rounded-2xl overflow-y-auto max-h-[90vh] max-w-lg w-full shadow-2xl p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2DACB] pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#B58A4A]" />
                <h3 className="font-serif font-bold text-base text-[#244A3A]">
                  {lang === 'mr' ? 'Alt मजकूर संपादित करा' : 'Edit Media Alt Text'}
                </h3>
              </div>
              <button
                onClick={() => setEditingMedia(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAltText} className="space-y-4">
              <div>
                <span className="text-xs font-semibold text-[#55635B] block mb-1">
                  {editingMedia.fileName}
                </span>
                <span className="text-[11px] font-mono text-gray-400 block truncate">
                  {editingMedia.filePath}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#244A3A] mb-1">
                  Alt मजकूर (मराठी)
                </label>
                <input
                  type="text"
                  value={altTextMr}
                  onChange={(e) => setAltTextMr(e.target.value)}
                  placeholder="दृष्टीहीन वापरकर्त्यांसाठी मराठीत वर्णन"
                  className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#244A3A] mb-1">
                  Alt Text (English)
                </label>
                <input
                  type="text"
                  value={altTextEn}
                  onChange={(e) => setAltTextEn(e.target.value)}
                  placeholder="Accessible description in English"
                  className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:bg-white focus:outline-hidden focus:border-[#244A3A]"
                />
                <EnglishOptionalHelp />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2DACB]">
                <button
                  type="button"
                  onClick={() => setEditingMedia(null)}
                  disabled={isSavingAlt}
                  className="px-4 py-2 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#55635B] rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
                </button>

                <button
                  type="submit"
                  disabled={isSavingAlt}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {isSavingAlt ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B58A4A]" />
                      <span>{lang === 'mr' ? 'जतन करत आहे...' : 'Saving...'}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#B58A4A]" />
                      <span>{lang === 'mr' ? 'जतन करा' : 'Save'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-Use Blocked Alert Modal */}
      {inUseBlockedMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setInUseBlockedMedia(null)}
        >
          <div
            className="bg-white border border-amber-300 rounded-2xl overflow-y-auto max-h-[90vh] max-w-md w-full shadow-2xl p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="font-serif font-bold text-lg text-[#244A3A]">
                {lang === 'mr' ? 'हा मीडिया घटक हटवता येत नाही' : 'Cannot Delete Media in Active Use'}
              </h3>
              <p className="text-xs text-[#55635B] leading-relaxed">
                {lang === 'mr'
                  ? `"${inUseBlockedMedia.fileName}" ही फाइल संकेतस्थळावरील ${inUseBlockedMedia.referenceCount ?? 0} घटकांमध्ये (इव्हेंट्स, फोटो गॅलरी किंवा अहवाल) थेट वापरली जात आहे.`
                  : `"${inUseBlockedMedia.fileName}" is actively referenced across ${inUseBlockedMedia.referenceCount ?? 0} item(s) on the website.`}
              </p>
            </div>

            {/* List of references */}
            {inUseBlockedMedia.references && inUseBlockedMedia.references.length > 0 && (
              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1 max-h-36 overflow-y-auto">
                <span className="font-bold block text-[11px] uppercase tracking-wider text-amber-800">
                  {lang === 'mr' ? 'सक्रिय संदर्भ (Active References):' : 'Active References:'}
                </span>
                {inUseBlockedMedia.references.map((ref, idx) => (
                  <div key={idx} className="font-mono text-[11px] flex items-center gap-1.5">
                    <span>•</span>
                    <span className="font-bold">{ref.table}</span>
                    <span>(ID: #{ref.id}, column: {ref.column})</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] text-[#7A5C32] italic text-center">
              {lang === 'mr'
                ? 'कृपया ही फाइल हटवण्यापूर्वी संबंधित कार्यक्रम किंवा गॅलरीमधून हा फोटो काढा अथवा बदला.'
                : 'Please remove or replace this media in the respective modules before deleting.'}
            </p>

            <div className="flex justify-center pt-2 border-t border-[#E2DACB]">
              <button
                onClick={() => setInUseBlockedMedia(null)}
                className="px-6 py-2 bg-[#244A3A] hover:bg-[#183328] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {lang === 'mr' ? 'समजले' : 'Understood'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal for Unreferenced Files */}
      {mediaToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!isDeleting) setMediaToDelete(null);
          }}
        >
          <div
            className="bg-white border border-red-200 rounded-2xl overflow-y-auto max-h-[90vh] max-w-md w-full shadow-2xl p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="font-serif font-bold text-lg text-[#244A3A]">
                {lang === 'mr' ? 'हटवायचे आहे का?' : 'Delete?'}
              </h3>
              <p className="text-xs text-[#55635B] leading-relaxed">
                <span className="font-bold block text-sm text-[#244A3A] mb-1">
                  {mediaToDelete.fileName}
                </span>
                {lang === 'mr'
                  ? 'हा आयटम कायमचा हटवला जाईल. तो परत मिळणार नाही.'
                  : 'This item will be deleted permanently and cannot be brought back.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2DACB]">
              <button
                onClick={() => setMediaToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#55635B] rounded-xl cursor-pointer disabled:opacity-50"
              >
                {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{lang === 'mr' ? 'हटवत आहे...' : 'Deleting...'}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'mr' ? 'हटवा' : 'Delete'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Bulk Delete Confirmation Modal for Unreferenced Files */}
      {bulkDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!isBulkDeleting) setBulkDeleteModal(null);
          }}
        >
          <div
            className="bg-white border border-red-200 rounded-2xl overflow-y-auto max-h-[90vh] max-w-lg w-full shadow-2xl p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="font-serif font-bold text-lg text-[#244A3A]">
                {lang === 'mr'
                  ? `${bulkDeleteModal.files.length} अप्रयुक्त फाइल्स कायमच्या हटवायच्या का?`
                  : `Delete ${bulkDeleteModal.files.length} unused file(s) permanently?`}
              </h3>
              <p className="text-xs text-[#55635B] leading-relaxed">
                {lang === 'mr'
                  ? 'या अप्रयुक्त फाइल्स सर्व्हर डिस्क आणि डेटाबेसमधून कायमच्या हटवल्या जातील. हटवण्यापूर्वी बॅकएंड सर्व वेबसाइट विभागांमध्ये शून्य वापर असल्याची पुन्हा खात्री करेल; कोणतीही फाइल वापरात आढळल्यास ती आपोआप सुरक्षित ठेवली जाईल.'
                  : 'These unreferenced files will be permanently removed from both the database and disk. Before deleting each file, the backend will independently re-verify zero references across every CMS table and skip any referenced file.'}
              </p>
            </div>

            {bulkDeleteModal.files.length > 0 && (
              <div className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl p-3 max-h-40 overflow-y-auto space-y-1 text-[11px] font-mono text-[#55635B]">
                {bulkDeleteModal.files.slice(0, 12).map((f) => (
                  <div key={f.id} className="truncate">
                    • {f.fileName}
                  </div>
                ))}
                {bulkDeleteModal.files.length > 12 && (
                  <div className="text-[#7A5C32] font-sans font-semibold pt-1">
                    {lang === 'mr'
                      ? `+ आणखी ${bulkDeleteModal.files.length - 12} अप्रयुक्त फाइल्स...`
                      : `+ ${bulkDeleteModal.files.length - 12} more unused file(s)...`}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2DACB]">
              <button
                type="button"
                onClick={() => setBulkDeleteModal(null)}
                disabled={isBulkDeleting}
                className="px-4 py-2 bg-white hover:bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-semibold text-[#55635B] rounded-xl cursor-pointer disabled:opacity-50"
              >
                {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                disabled={isBulkDeleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
              >
                {isBulkDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{lang === 'mr' ? 'हटवत आहे...' : 'Deleting...'}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'mr'
                        ? `${bulkDeleteModal.files.length} फाइल्स हटवा`
                        : `Delete ${bulkDeleteModal.files.length} File(s)`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
