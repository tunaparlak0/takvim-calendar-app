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

/** A birthday or special day the user entered. */
export interface UserEvent {
  id: string;
  kind: 'birthday' | 'special';
  /** The person's name for birthdays, the day's title otherwise. */
  title: string;
  month: number;
  day: number;
  /** Birth year for birthdays (optional); the only year of a one-time special day. */
  year: number | null;
  repeat: 'yearly' | 'once';
  important: boolean;
  note: string | null;
}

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
