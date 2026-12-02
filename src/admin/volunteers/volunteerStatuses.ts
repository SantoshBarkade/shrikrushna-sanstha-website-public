import type { VolunteerStatus } from '../../types/index.ts';
import { normalizeVolunteerStatus } from '../../utils/volunteerStatus.ts';
export { normalizeVolunteerStatus };

export type SettableVolunteerStatus = 'new' | 'contacted' | 'approved' | 'declined' | 'archived';

export interface VolunteerStatusDefinition {
  id: SettableVolunteerStatus;
  labelMr: string;
  labelEn: string;
}

export const VOLUNTEER_SETTABLE_STATUSES: VolunteerStatusDefinition[] = [
  { id: 'new', labelMr: 'नवीन', labelEn: 'New' },
  { id: 'contacted', labelMr: 'संपर्क झाला', labelEn: 'Contacted' },
  { id: 'approved', labelMr: 'मंजूर', labelEn: 'Approved' },
  { id: 'declined', labelMr: 'नाकारले', labelEn: 'Declined' },
  { id: 'archived', labelMr: 'संग्रहित', labelEn: 'Archived' },
];

export const VOLUNTEER_STATUS_LABELS: Record<string, { mr: string; en: string }> = {
  new: { mr: 'नवीन', en: 'New' },
  contacted: { mr: 'संपर्क झाला', en: 'Contacted' },
  approved: { mr: 'मंजूर', en: 'Approved' },
  declined: { mr: 'नाकारले', en: 'Declined' },
  archived: { mr: 'संग्रहित', en: 'Archived' },
  // Legacy values
  rejected: { mr: 'नाकारले', en: 'Declined' },
  reviewing: { mr: 'तपासणी सुरू', en: 'Under review' },
};



/**
 * Returns the bilingual human-readable label for any volunteer status.
 */
export function getVolunteerStatusLabel(status: string | null | undefined, lang: 'mr' | 'en'): string {
  const normalized = normalizeVolunteerStatus(status);
  const def = VOLUNTEER_STATUS_LABELS[status || ''] || VOLUNTEER_STATUS_LABELS[normalized] || {
    mr: status || '',
    en: status || '',
  };
  return lang === 'mr' ? def.mr : def.en;
}

export interface VolunteerFilterOption {
  id: string;
  label: string;
}

/**
 * Generates the filter options. Shows the 5 standard statuses, plus 'reviewing'
 * only if at least one volunteer currently has the legacy 'reviewing' status.
 */
export function getVolunteerFilterOptions(
  volunteers: { status?: string }[],
  lang: 'mr' | 'en'
): VolunteerFilterOption[] {
  const options: VolunteerFilterOption[] = [
    { id: 'all', label: lang === 'mr' ? 'सर्व' : 'All' },
    { id: 'new', label: lang === 'mr' ? 'नवीन' : 'New' },
    { id: 'contacted', label: lang === 'mr' ? 'संपर्क झाला' : 'Contacted' },
    { id: 'approved', label: lang === 'mr' ? 'मंजूर' : 'Approved' },
    { id: 'declined', label: lang === 'mr' ? 'नाकारले' : 'Declined' },
    { id: 'archived', label: lang === 'mr' ? 'संग्रहित' : 'Archived' },
  ];

  const hasReviewing = (volunteers || []).some((v) => v.status === 'reviewing');
  if (hasReviewing) {
    options.push({
      id: 'reviewing',
      label: lang === 'mr' ? 'तपासणी सुरू' : 'Under review',
    });
  }

  return options;
}
