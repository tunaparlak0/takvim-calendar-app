// Test data builders shared by unit tests. Not used by the app.
import type { Holiday, Match } from '@shared/contract';
import { DEFAULT_SETTINGS, type Occurrence, type Settings, type UserEvent } from '@/domain/types';

export function makeMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: 'm1',
    team: 'gs',
    competition: 'super-lig',
    competitionName: 'Süper Lig',
    stage: null,
    homeTeam: 'Galatasaray',
    awayTeam: 'Alanyaspor',
    isHome: true,
    opponentKey: null,
    kickoff: '2026-12-19T16:00:00.000Z',
    timeConfirmed: true,
    status: 'scheduled',
    score: null,
    venue: null,
    ...overrides,
  };
}

export function makeEvent(overrides: Partial<UserEvent> = {}): UserEvent {
  return {
    id: 'e1',
    kind: 'birthday',
    title: 'Ayşe',
    month: 12,
    day: 18,
    year: 1999,
    time: null,
    repeat: 'yearly',
    important: true,
    reminders: [],
    note: null,
    ...overrides,
  };
}

export function makeHoliday(overrides: Partial<Holiday> = {}): Holiday {
  return {
    key: 'yilbasi',
    date: '2027-01-01',
    name: 'Yılbaşı',
    kind: 'public',
    tentative: false,
    halfDay: false,
    ...overrides,
  };
}

export function makeSettings(overrides: Partial<Settings> = {}): Settings {
  return { ...DEFAULT_SETTINGS, onboardingDone: true, matchesEnabled: true, team: 'gs', ...overrides };
}

export function makeOccurrence(overrides: Partial<Occurrence> = {}): Occurrence {
  return {
    id: 'special:x:2026-12-16',
    sourceId: 'x',
    kind: 'special',
    date: '2026-12-16',
    time: null,
    title: 'Etkinlik',
    subtitle: null,
    important: false,
    age: null,
    match: null,
    event: null,
    ...overrides,
  };
}
