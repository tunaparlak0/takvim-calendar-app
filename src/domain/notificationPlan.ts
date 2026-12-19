import { addDays, atLocalTime, formatShortDate } from './dates';
import { availableReminders, eventKindInfo } from './eventKinds';
import { genitive } from './text';
import type {
  FixtureChange,
  Occurrence,
  OccurrenceKind,
  PlannedNotification,
  ReminderOffset,
  Settings,
  UserEvent,
} from './types';

/** iOS keeps at most 64 scheduled notifications per app; stay under it. */
export const NOTIFICATION_LIMIT = 60;
/** How far ahead callers build occurrences for planning. */
export const NOTIFICATION_WINDOW_DAYS = 60;

const MORNING = '09:00';
const MINUTE_MS = 60 * 1000;
const KICKOFF_LEAD_MS = 60 * MINUTE_MS;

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

/** When a reminder fires; an all-day event counts from 09:00 on its day. */
function reminderDate(o: Occurrence, offset: ReminderOffset): Date {
  const time = o.time ?? MORNING;
  switch (offset) {
    case 'atTime':
      return atLocalTime(o.date, time);
    case 'min15':
      return new Date(atLocalTime(o.date, time).getTime() - 15 * MINUTE_MS);
    case 'hour1':
      return new Date(atLocalTime(o.date, time).getTime() - 60 * MINUTE_MS);
    case 'day1':
      return atLocalTime(addDays(o.date, -1), time);
    case 'week1':
      return atLocalTime(addDays(o.date, -7), time);
  }
}

/** "Yarın", "1 saat sonra" and so on: how far the event is when the reminder fires. */
function whenText(o: Occurrence, offset: ReminderOffset): string {
  switch (offset) {
    case 'atTime':
      return o.time === null ? 'Bugün' : 'Şimdi';
    case 'min15':
      return '15 dakika sonra';
    case 'hour1':
      return '1 saat sonra';
    case 'day1':
      return 'Yarın';
    case 'week1':
      return `1 hafta sonra · ${formatShortDate(o.date)}`;
  }
}

function userEventNotification(o: Occurrence, event: UserEvent, offset: ReminderOffset): PlannedNotification {
  const id = `${o.id}:${offset}`;
  const date = reminderDate(o, offset);
  if (event.kind === 'birthday') {
    // "1 hafta sonra · 25 Aralık Cuma" reads badly inside a sentence; keep the first part.
    const when = offset === 'week1' ? '1 hafta sonra' : whenText(o, offset);
    const age = offset === 'atTime' && o.age !== null ? ` ${o.age} yaşına giriyor.` : '';
    return {
      id,
      date,
      title: `${when} doğum günü`,
      body: `${when} ${genitive(o.title)} doğum günü.${age}`,
    };
  }
  const parts = [whenText(o, offset), o.time, eventKindInfo(event.kind).label].filter(Boolean);
  return { id, date, title: o.title, body: parts.join(' · ') };
}

function notificationsFor(o: Occurrence): PlannedNotification[] {
  if (o.event) {
    const allowed = availableReminders(o.time);
    const event = o.event;
    return event.reminders.filter((r) => allowed.includes(r)).map((r) => userEventNotification(o, event, r));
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

/**
 * Local notifications, earliest first, capped: user events get the reminders the user
 * picked; holidays, well-known days and matches only when they are important (spec 4.3).
 */
export function planNotifications(occurrences: Occurrence[], settings: Settings, now: Date): PlannedNotification[] {
  if (!settings.notificationsEnabled) return [];
  return firstDaysOnly(occurrences)
    .filter((o) => (o.event !== null || o.important) && kindEnabled(o.kind, settings))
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
