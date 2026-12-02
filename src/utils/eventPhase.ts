import type { EventStatus } from '../types/index.ts';

/**
 * Formats current date in Asia/Kolkata timezone as ISO YYYY-MM-DD.
 */
export function getTodayKolkataIso(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Pure function to determine an event's phase based on calendar dates (YYYY-MM-DD strings).
 *
 * Rules:
 * 1. If stored status is 'cancelled' -> 'cancelled'.
 * 2. If start date is invalid or missing -> fallback to stored status (or 'upcoming' if empty).
 * 3. End date defaults to start date if missing or invalid.
 * 4. Compare YYYY-MM-DD strings lexicographically with today's date in Asia/Kolkata:
 *    - today < start -> 'upcoming'
 *    - start <= today <= end -> 'ongoing'
 *    - today > end -> 'completed'
 */
export function getEventPhase(
  event: {
    status?: EventStatus | string | null;
    startDate?: string | null;
    endDate?: string | null;
  },
  todayIso?: string
): EventStatus {
  if (event.status === 'cancelled') {
    return 'cancelled';
  }

  const start = event.startDate?.trim();
  if (!start || !ISO_DATE_REGEX.test(start)) {
    const fallback = event.status as EventStatus;
    if (fallback === 'upcoming' || fallback === 'ongoing' || fallback === 'completed' || fallback === 'cancelled') {
      return fallback;
    }
    return 'upcoming';
  }

  const rawEnd = event.endDate?.trim();
  const end = rawEnd && ISO_DATE_REGEX.test(rawEnd) ? rawEnd : start;

  const today = todayIso && ISO_DATE_REGEX.test(todayIso.trim())
    ? todayIso.trim()
    : getTodayKolkataIso();

  // Handle case where start date is after end date: use start as the boundary
  const effectiveEnd = end >= start ? end : start;

  if (today < start) {
    return 'upcoming';
  }
  if (today >= start && today <= effectiveEnd) {
    return 'ongoing';
  }
  return 'completed';
}
