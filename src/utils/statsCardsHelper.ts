import { parseSafeNumericSetting } from './safeNumericParser.ts';

export interface StatCardItem {
  id: 'beneficiaries' | 'villages' | 'initiatives' | 'schemes';
  count: number;
}

/**
 * Calculates which statistic cards should be rendered on the Home page.
 * Strictly avoids invented numbers: only cards with count > 0 are returned.
 */
export function calculateHomeStatsCards(
  rawBeneficiaries: string | null | undefined,
  rawVillages: string | null | undefined,
  publishedInitiativesCount: number
): StatCardItem[] {
  const cards: StatCardItem[] = [];

  const beneficiaries = parseSafeNumericSetting(rawBeneficiaries, 0);
  if (beneficiaries > 0) {
    cards.push({ id: 'beneficiaries', count: beneficiaries });
  }

  const villages = parseSafeNumericSetting(rawVillages, 0);
  if (villages > 0) {
    cards.push({ id: 'villages', count: villages });
  }

  const initiatives = Math.max(0, Math.floor(publishedInitiativesCount || 0));
  if (initiatives > 0) {
    cards.push({ id: 'initiatives', count: initiatives });
  }

  return cards;
}

/**
 * Calculates which statistic cards should be rendered on the About page.
 * Strictly avoids invented numbers: only cards with count > 0 are returned.
 */
export function calculateAboutStatsCards(
  rawBeneficiaries: string | null | undefined,
  rawVillages: string | null | undefined,
  publishedInitiativesCount: number,
  publishedSchemesCount: number
): StatCardItem[] {
  const cards: StatCardItem[] = [];

  const beneficiaries = parseSafeNumericSetting(rawBeneficiaries, 0);
  if (beneficiaries > 0) {
    cards.push({ id: 'beneficiaries', count: beneficiaries });
  }

  const initiatives = Math.max(0, Math.floor(publishedInitiativesCount || 0));
  if (initiatives > 0) {
    cards.push({ id: 'initiatives', count: initiatives });
  }

  const villages = parseSafeNumericSetting(rawVillages, 0);
  if (villages > 0) {
    cards.push({ id: 'villages', count: villages });
  }

  const schemes = Math.max(0, Math.floor(publishedSchemesCount || 0));
  if (schemes > 0) {
    cards.push({ id: 'schemes', count: schemes });
  }

  return cards;
}
