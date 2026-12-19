import type { OccurrenceKind, ReminderOffset, UserEvent, UserEventKind } from './types';

export interface EventKindInfo {
  kind: UserEventKind;
  label: string;
  icon: string;
}

/** The types the user can pick, in the order the form shows them. */
export const EVENT_KINDS: EventKindInfo[] = [
  { kind: 'birthday', label: 'Doğum günü', icon: '🎂' },
  { kind: 'anniversary', label: 'Yıldönümü', icon: '💍' },
  { kind: 'exam', label: 'Sınav', icon: '📝' },
  { kind: 'interview', label: 'İş görüşmesi', icon: '💼' },
  { kind: 'appointment', label: 'Randevu', icon: '⏰' },
  { kind: 'celebration', label: 'Bayram / kutlama', icon: '🎉' },
  { kind: 'other', label: 'Diğer', icon: '📌' },
];

const BY_KIND = new Map(EVENT_KINDS.map((k) => [k.kind, k]));

export function eventKindInfo(kind: UserEventKind): EventKindInfo {
  return BY_KIND.get(kind)!;
}

export function isUserEventKind(value: string): value is UserEventKind {
  return BY_KIND.has(value as UserEventKind);
}

const YEARLY_KINDS = new Set<UserEventKind>(['birthday', 'anniversary', 'celebration']);
const TIMED_KINDS = new Set<UserEventKind>(['exam', 'interview', 'appointment']);

export function defaultRepeat(kind: UserEventKind): UserEvent['repeat'] {
  return YEARLY_KINDS.has(kind) ? 'yearly' : 'once';
}

export function defaultReminders(kind: UserEventKind, hasTime: boolean): ReminderOffset[] {
  if (kind === 'birthday') return ['day1', 'atTime'];
  if (TIMED_KINDS.has(kind)) return hasTime ? ['day1', 'hour1'] : ['day1'];
  return ['atTime'];
}

export const REMINDER_LABELS: Record<ReminderOffset, string> = {
  atTime: 'Etkinlik anında',
  min15: '15 dk önce',
  hour1: '1 saat önce',
  day1: '1 gün önce',
  week1: '1 hafta önce',
};

const ALL_REMINDERS: ReminderOffset[] = ['atTime', 'min15', 'hour1', 'day1', 'week1'];
const NEEDS_TIME = new Set<ReminderOffset>(['min15', 'hour1']);

/** The reminders that make sense for an event with or without a time, in display order. */
export function availableReminders(time: string | null): ReminderOffset[] {
  return time === null ? ALL_REMINDERS.filter((r) => !NEEDS_TIME.has(r)) : ALL_REMINDERS;
}

export function isReminderOffset(value: unknown): value is ReminderOffset {
  return typeof value === 'string' && (ALL_REMINDERS as string[]).includes(value);
}

export function occurrenceKindOf(kind: UserEventKind): OccurrenceKind {
  return kind === 'birthday' ? 'birthday' : 'special';
}

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Reads a typed time: "" is no time (null), "9:30", "0930", "18.45" and "14" become
 * "HH:mm", and anything else is undefined.
 */
export function parseTimeInput(text: string): string | null | undefined {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const match = /^(\d{1,2})(?:[:.]?(\d{2}))?$/.exec(trimmed);
  if (!match) return undefined;
  const time = `${match[1].padStart(2, '0')}:${match[2] ?? '00'}`;
  return TIME_PATTERN.test(time) ? time : undefined;
}
