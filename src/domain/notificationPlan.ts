import { addDays, atLocalTime, formatShortDate } from './dates';
import { genitive } from './text';
import type { FixtureChange, Occurrence, OccurrenceKind, PlannedNotification, Settings } from './types';

/** iOS keeps at most 64 scheduled notifications per app; stay under it. */
export const NOTIFICATION_LIMIT = 60;
/** How far ahead callers build occurrences for planning. */
export const NOTIFICATION_WINDOW_DAYS = 60;

const MORNING = '09:00';
const EVENING = '20:00';
const KICKOFF_LEAD_MS = 60 * 60 * 1000;

function kindEnabled(kind: OccurrenceKind, s: Settings): boolean {
  switch (kind) {
    case 'birthday':
      return s.notifyBirthdays;
    case 'special':
      return s.notifySpecialDays;
    case 'holiday':
    case 'wellKnown':
      return s.notifyHolidays;
    case 'match':
      return s.notifyMatches;
  }
}

function notificationsFor(o: Occurrence): PlannedNotification[] {
  if (o.kind === 'birthday') {
    const whose = genitive(o.title);
    const age = o.age !== null ? ` ${o.age} yaşına giriyor.` : '';
    return [
      {
        id: `${o.id}:eve`,
        date: atLocalTime(addDays(o.date, -1), EVENING),
        title: 'Yarın doğum günü',
        body: `Yarın ${whose} doğum günü.`,
      },
      {
        id: `${o.id}:day`,
        date: atLocalTime(o.date, MORNING),
        title: 'Bugün doğum günü',
        body: `Bugün ${whose} doğum günü.${age}`,
      },
    ];
  }
  if (o.kind === 'match') {
    if (!o.match || o.time === null || o.match.status !== 'scheduled') return [];
    return [
      {
        id: `${o.id}:kickoff`,
        date: new Date(Date.parse(o.match.kickoff) - KICKOFF_LEAD_MS),
        title: o.title,
        body: `1 saat sonra başlıyor · ${o.match.competitionName}`,
      },
    ];
  }
  return [{ id: `${o.id}:day`, date: atLocalTime(o.date, MORNING), title: o.title, body: 'Bugün' }];
}

const LATER_DAY = /\s([2-9])\.\s*Gün$/;

/** Multi-day holidays (Ramazan, Kurban Bayramı) get one reminder, on their first day. */
function firstDaysOnly(occurrences: Occurrence[]): Occurrence[] {
  const seen = new Set<string>();
  return [...occurrences]
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((o) => {
      if (o.kind !== 'holiday') return true;
      if (LATER_DAY.test(o.title) || seen.has(o.sourceId)) return false;
      seen.add(o.sourceId);
      return true;
    });
}

/** Local notifications for important events only (spec 4.3), earliest first, capped. */
export function planNotifications(occurrences: Occurrence[], settings: Settings, now: Date): PlannedNotification[] {
  if (!settings.notificationsEnabled) return [];
  return firstDaysOnly(occurrences)
    .filter((o) => o.important && kindEnabled(o.kind, settings))
    .flatMap(notificationsFor)
    .filter((n) => n.date.getTime() > now.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, NOTIFICATION_LIMIT);
}

/** Shown at once when an important match moves; `date` holds the new kick-off. */
export function matchChangeNotification(change: FixtureChange, occurrence: Occurrence): PlannedNotification {
  return {
    id: `${occurrence.id}:changed`,
    date: new Date(change.kickoff),
    title: 'Maç saati değişti',
    body: `${occurrence.title}: ${formatShortDate(occurrence.date)} ${occurrence.time ?? 'saat belli değil'}`,
  };
}
