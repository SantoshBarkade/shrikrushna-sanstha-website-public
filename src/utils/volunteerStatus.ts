import type { VolunteerStatus } from '../types/index.ts';

/**
 * Normalizes legacy status codes into current canonical statuses.
 * Legacy 'rejected' -> 'declined'; 'reviewing' stays; null/undefined/empty -> 'new'.
 */
export function normalizeVolunteerStatus(status: string | null | undefined): VolunteerStatus {
  if (!status) return 'new';
  if (status === 'rejected') return 'declined';
  return status as VolunteerStatus;
}
