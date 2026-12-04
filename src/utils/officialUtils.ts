/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur
 * Officials Circular Avatar Preview Utilities (ADM-13)
 *
 * Provides fallback handling, monogram initials generation, alt text formatting,
 * and avatar styling definitions for leadership / trustee photo previews.
 */

export function getOfficialInitials(name?: string, nameEn?: string): string {
  const primary = (name || nameEn || '').replace(/^(श्री\.|श्रीमती|डॉ\.|Shri\.|Smt\.|Dr\.)\s*/i, '').trim();
  if (!primary) return 'सं'; // Default Marathi 'सं' for संस्था

  const parts = primary.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}.${parts[parts.length - 1].charAt(0)}.`;
  }
  return parts[0]?.slice(0, 2) || 'सं';
}

/**
 * Formats accessible, descriptive image alt text for official previews.
 */
export function formatOfficialPreviewAlt(
  name?: string,
  nameEn?: string,
  lang: 'mr' | 'en' = 'mr',
  isCircular = false
): string {
  const displayName = lang === 'en' ? (nameEn || name || 'Official') : (name || nameEn || 'पदाधिकारी');
  if (isCircular) {
    return lang === 'en'
      ? `Circular avatar preview for ${displayName}`
      : `${displayName} यांचे परिपत्रक अवतार पूर्वावलोकन`;
  }
  return lang === 'en'
    ? `Original rectangular photo for ${displayName}`
    : `${displayName} यांचा मूळ आयताकृती फोटो`;
}

