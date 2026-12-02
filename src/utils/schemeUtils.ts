/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Scheme Document Quick-Add Utilities (ADM-17)
 *
 * Provides standardized document terminology for rural Maharashtra welfare schemes,
 * parsing, deduplication, addition, and removal without overwriting custom documents.
 */

export interface SchemeDocumentPill {
  id: string;
  labelMr: string;
  labelEn: string;
}

/**
 * Standard rural Maharashtra welfare scheme documents (ADM-17).
 * Verified against official government documentation checklists.
 */
export const STANDARD_SCHEME_DOCUMENTS: readonly SchemeDocumentPill[] = [
  { id: 'aadhaar', labelMr: 'आधार कार्ड', labelEn: 'Aadhaar Card' },
  { id: 'ration', labelMr: 'रेशन कार्ड', labelEn: 'Ration Card' },
  { id: 'income', labelMr: 'उत्पन्नाचा दाखला', labelEn: 'Income Certificate' },
  { id: 'domicile', labelMr: 'रहिवासी दाखला', labelEn: 'Domicile Certificate' },
  { id: 'disability', labelMr: 'अपंगत्व प्रमाणपत्र', labelEn: 'Disability Certificate' },
  { id: 'bank', labelMr: 'बँक पासबूक', labelEn: 'Bank Passbook' },
  { id: '7_12', labelMr: '७/१२ उतारा', labelEn: '7/12 Extract' },
] as const;

/**
 * Normalizes document string into trimmed, non-empty tokens.
 * Handles commas, semicolons, and newlines as delimiters.
 */
export function parseDocumentList(rawText: string | null | undefined): string[] {
  if (!rawText) return [];
  return rawText
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * Checks if a specific document label is already present in the list (case-insensitive & trimmed).
 */
export function hasDocument(rawText: string | null | undefined, docLabel: string): boolean {
  if (!rawText || !docLabel) return false;
  const target = docLabel.trim().toLowerCase();
  const list = parseDocumentList(rawText);
  return list.some((item) => item.toLowerCase() === target);
}

/**
 * Appends a document label to the text without duplicating.
 * Preserves any existing custom documents and standardizes comma separation.
 */
export function addDocument(rawText: string | null | undefined, docLabel: string): string {
  const cleanLabel = (docLabel || '').trim();
  if (!cleanLabel) return (rawText || '').trim();

  const current = (rawText || '').trim();
  if (!current) {
    return cleanLabel;
  }

  // If already present, return current text without duplicate
  if (hasDocument(current, cleanLabel)) {
    return current;
  }

  // Clean trailing delimiters
  const sanitizedCurrent = current.replace(/[,;\s]+$/, '');
  return `${sanitizedCurrent}, ${cleanLabel}`;
}

/**
 * Removes a specific document label from the text while preserving other documents.
 */
export function removeDocument(rawText: string | null | undefined, docLabel: string): string {
  if (!rawText || !docLabel) return (rawText || '').trim();
  const target = docLabel.trim().toLowerCase();
  const list = parseDocumentList(rawText);
  const filtered = list.filter((item) => item.toLowerCase() !== target);
  return filtered.join(', ');
}

