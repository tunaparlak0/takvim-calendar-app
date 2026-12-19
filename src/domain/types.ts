import type { ClubKey, Match } from '@shared/contract';
import type { LocalDate } from './dates';

export interface Settings {
  onboardingDone: boolean;
  /** Master switch: off hides matches everywhere and stops fixture sync. */
  matchesEnabled: boolean;
  /** The followed club, or null for "Takım yok". */
  team: ClubKey | null;
  nationalTeam: boolean;
  notificationsEnabled: boolean;
  notifyBirthdays: boolean;
  notifySpecialDays: boolean;
  notifyHolidays: boolean;
  notifyMatches: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  onboardingDone: false,
  matchesEnabled: false,
  team: null,
  nationalTeam: false,
  notificationsEnabled: true,
  notifyBirthdays: true,
  notifySpecialDays: true,
  notifyHolidays: true,
  notifyMatches: true,
};

export type UserEventKind =
  | 'birthday'
  | 'anniversary'
  | 'exam'
  | 'interview'
  | 'appointment'
  | 'celebration'
  | 'other';

/** When a reminder fires, relative to the event (all-day events count from 09:00). */
export type ReminderOffset = 'atTime' | 'min15' | 'hour1' | 'day1' | 'week1';

/** An event the user entered: a birthday, an exam, an interview and so on. */
export interface UserEvent {
  id: string;
  kind: UserEventKind;
  /** The person's name for birthdays, the event's title otherwise. */
  title: string;
  month: number;
  day: number;
  /** Birth year for birthdays (optional); the only year of a one-time event. */
  year: number | null;
  /** Local "HH:mm", or null for an all-day event. */
  time: string | null;
  repeat: 'yearly' | 'once';
  /** Only decides the home screen's "Yaklaşan önemli" section. */
  important: boolean;
  /** The reminders the user picked; empty means no notification. */
  reminders: ReminderOffset[];
  note: string | null;
}

/** Calendar kinds: `special` covers every user event that is not a birthday. */
export type OccurrenceKind = 'birthday' | 'special' | 'holiday' | 'wellKnown' | 'match';

/** One thing happening on one day, whatever its source. */
export interface Occurrence {
  id: string;
  sourceId: string;
  kind: OccurrenceKind;
  date: LocalDate;
  /** Local "HH:mm", or null for all-day events and unconfirmed kick-offs. */
  time: string | null;
  title: string;
  subtitle: string | null;
  important: boolean;
  age: number | null;
  match: Match | null;
  /** The user event this occurrence comes from, or null. */
  event: UserEvent | null;
}

/** A holiday from the server or a well-known day computed in the app. */
export interface BuiltInDay {
  key: string;
  date: LocalDate;
  name: string;
  kind: 'holiday' | 'wellKnown';
  halfDay: boolean;
}

export interface PlannedNotification {
  id: string;
  date: Date;
  title: string;
  body: string;
}

export type FixtureChangeKind = 'timeChanged' | 'timeConfirmed';

export interface FixtureChange {
  matchId: string;
  kind: FixtureChangeKind;
  previousKickoff: string;
  kickoff: string;
}
