import type { MediaFileItem } from '../types/index.ts';

export function mapMediaFileFromDb(row: any): MediaFileItem {
  return {
    id: Number(row.id || 0),
    fileName: String(row.file_name || row.fileName || ''),
    originalName: String(row.original_name || row.originalName || ''),
    filePath: String(row.file_path || row.filePath || ''),
    fileType: (row.file_type || row.fileType || 'image') as 'image' | 'document' | 'other',
    mimeType: String(row.mime_type || row.mimeType || ''),
    fileSizeBytes: Number(row.file_size_bytes || row.fileSizeBytes || 0),
    altTextMr: row.alt_text_mr || row.altTextMr || undefined,
    altTextEn: row.alt_text_en || row.altTextEn || undefined,
    uploadedBy: row.uploaded_by ? Number(row.uploaded_by) : undefined,
    createdAt: String(row.created_at || row.createdAt || ''),
    referenceCount: Number(row.reference_count ?? (row.is_referenced ? 1 : 0)),
    isReferenced: Boolean(row.is_referenced),
    references: Array.isArray(row.references) ? row.references : [],
  };
}
