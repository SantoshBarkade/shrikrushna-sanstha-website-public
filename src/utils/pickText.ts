/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Pure helper for bilingual text display and fallback resolution.
 */

/**
 * Returns the localized text based on the selected language.
 * - When lang is 'mr', returns the Marathi text.
 * - When lang is 'en' (or anything else), returns the English text if non-empty,
 *   otherwise falls back to the Marathi text.
 */
export function pickText(
  lang: string,
  mr?: string | null,
  en?: string | null
): string {
  const cleanMr = (mr ?? '').trim();
  const cleanEn = (en ?? '').trim();
  if (lang === 'mr') {
    return cleanMr;
  }
  return cleanEn !== '' ? cleanEn : cleanMr;
}

/**
 * Returns English text if present and non-empty; otherwise falls back to Marathi text.
 * Used primarily during public content mapping when !isAdminPreview.
 */
export function pickFallback(
  en?: string | null,
  mr?: string | null
): string {
  const cleanEn = (en ?? '').trim();
  if (cleanEn !== '') {
    return cleanEn;
  }
  return (mr ?? '').trim();
}
