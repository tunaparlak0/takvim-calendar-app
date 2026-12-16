import { addDays, endOfWeek, toLocalDate } from './dates';
import type { Occurrence } from './types';

export const UPCOMING_DAYS = 30;

export interface HomeSections {
  today: Occurrence[];
  nextMatch: Occurrence | null;
  thisWeek: Occurrence[];
  upcomingImportant: Occurrence[];
}

/** Important first, then date, then time (all-day first), then title. */
export function compareOccurrences(a: Occurrence, b: Occurrence): number {
  return (
    Number(b.important) - Number(a.important) ||
    a.date.localeCompare(b.date) ||
    (a.time ?? '').localeCompare(b.time ?? '') ||
    a.title.localeCompare(b.title, 'tr')
  );
}

const byDateTime = (a: Occurrence, b: Occurrence) =>
  a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '');

function isUpcomingMatch(o: Occurrence, now: Date): boolean {
  if (!o.match) return false;
  if (o.match.status === 'live') return true;
  return o.match.status === 'scheduled' && Date.parse(o.match.kickoff) > now.getTime();
}

/** Splits occurrences into the home screen's sections (spec 3.2). */
export function buildHomeSections(occurrences: Occurrence[], now: Date): HomeSections {
  const today = toLocalDate(now);
  const weekEnd = endOfWeek(today);
  const horizon = addDays(today, UPCOMING_DAYS);

  const nextMatch =
    occurrences
      .filter((o) => isUpcomingMatch(o, now))
      .sort((a, b) => a.match!.kickoff.localeCompare(b.match!.kickoff))[0] ?? null;
  const rest = occurrences.filter((o) => o !== nextMatch);

  return {
    today: rest.filter((o) => o.date === today).sort(compareOccurrences),
    nextMatch,
    thisWeek: rest.filter((o) => o.date > today && o.date <= weekEnd).sort(compareOccurrences),
    upcomingImportant: rest
      .filter((o) => o.important && o.date > weekEnd && o.date <= horizon)
      .sort(byDateTime),
  };
}
