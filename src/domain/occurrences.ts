import type { Holiday, Match } from '@shared/contract';
import { holidayDays, wellKnownDays } from './builtInDays';
import { isLeapYear, localTime, makeLocalDate, parseLocalDate, toLocalDate, type LocalDate } from './dates';
import { eventKindInfo, occurrenceKindOf } from './eventKinds';
import { matchImportance, resolveDayImportance } from './importance';
import { followedTeams } from './teams';
import type { BuiltInDay, Occurrence, Settings, UserEvent } from './types';

export interface OccurrenceInput {
  userEvents: UserEvent[];
  holidays: Holiday[];
  matches: Match[];
  overrides: Record<string, boolean>;
  settings: Settings;
}

export function matchOccurrence(m: Match): Occurrence {
  const kickoff = new Date(m.kickoff);
  const date = toLocalDate(kickoff);
  return {
    id: `match:${m.id}:${date}`,
    sourceId: m.id,
    kind: 'match',
    date,
    time: m.timeConfirmed ? localTime(kickoff) : null,
    title: `${m.homeTeam} – ${m.awayTeam}`,
    subtitle: m.stage ? `${m.competitionName} · ${m.stage}` : m.competitionName,
    important: matchImportance(m),
    age: null,
    match: m,
    event: null,
  };
}

function userEventOccurrence(e: UserEvent, year: number): Occurrence | null {
  if (e.repeat === 'once' && e.kind !== 'birthday' && e.year !== year) return null;
  const day = e.month === 2 && e.day === 29 && !isLeapYear(year) ? 28 : e.day;
  const age = e.kind === 'birthday' && e.year !== null ? year - e.year : null;
  if (age !== null && age < 0) return null;
  const date = makeLocalDate(year, e.month, day);
  const kind = occurrenceKindOf(e.kind);
  return {
    id: `${kind}:${e.id}:${date}`,
    sourceId: e.id,
    kind,
    date,
    time: e.time,
    title: e.title,
    subtitle: e.kind === 'birthday' ? null : eventKindInfo(e.kind).label,
    important: e.important,
    age,
    match: null,
    event: e,
  };
}

function builtInOccurrence(day: BuiltInDay, overrides: Record<string, boolean>): Occurrence {
  return {
    id: `${day.kind}:${day.key}:${day.date}`,
    sourceId: day.key,
    kind: day.kind,
    date: day.date,
    time: null,
    title: day.name,
    subtitle: day.halfDay ? 'Yarım gün' : null,
    important: resolveDayImportance(day, overrides),
    age: null,
    match: null,
    event: null,
  };
}

function compareByTime(a: Occurrence, b: Occurrence): number {
  return (
    a.date.localeCompare(b.date) ||
    (a.time ?? '').localeCompare(b.time ?? '') ||
    a.title.localeCompare(b.title, 'tr')
  );
}

/** Everything that happens from `from` to `to` (both included), sorted by date and time. */
export function buildOccurrences(input: OccurrenceInput, from: LocalDate, to: LocalDate): Occurrence[] {
  const inRange = (d: LocalDate) => d >= from && d <= to;
  const result: Occurrence[] = [];

  const firstYear = parseLocalDate(from).year;
  const lastYear = parseLocalDate(to).year;
  for (let year = firstYear; year <= lastYear; year++) {
    for (const e of input.userEvents) {
      const o = userEventOccurrence(e, year);
      if (o && inRange(o.date)) result.push(o);
    }
    for (const day of wellKnownDays(year)) {
      if (inRange(day.date)) result.push(builtInOccurrence(day, input.overrides));
    }
  }

  for (const day of holidayDays(input.holidays)) {
    if (inRange(day.date)) result.push(builtInOccurrence(day, input.overrides));
  }

  const teams = followedTeams(input.settings);
  for (const m of input.matches) {
    if (!teams.includes(m.team)) continue;
    const o = matchOccurrence(m);
    if (inRange(o.date)) result.push(o);
  }

  return result.sort(compareByTime);
}
