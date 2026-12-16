import type { Match } from '@shared/contract';
import { defaultDayImportance, matchImportance, resolveDayImportance } from '../importance';
import { followedTeams } from '../teams';
import { DEFAULT_SETTINGS, type BuiltInDay } from '../types';

const builtIn = (key: string, kind: BuiltInDay['kind'] = 'wellKnown'): BuiltInDay => ({
  key,
  date: '2027-01-01',
  name: key,
  kind,
  halfDay: false,
});

const match = (overrides: Partial<Match>): Match => ({
  id: '1',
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
});

describe('day importance defaults', () => {
  test('holidays are important, arife days are not', () => {
    expect(defaultDayImportance(builtIn('ramazan-bayrami', 'holiday'))).toBe(true);
    expect(defaultDayImportance(builtIn('cumhuriyet-bayrami', 'holiday'))).toBe(true);
    expect(defaultDayImportance(builtIn('ramazan-bayrami-arifesi', 'holiday'))).toBe(false);
  });

  test('well-known days', () => {
    expect(defaultDayImportance(builtIn('anneler-gunu'))).toBe(true);
    expect(defaultDayImportance(builtIn('babalar-gunu'))).toBe(true);
    expect(defaultDayImportance(builtIn('sevgililer-gunu'))).toBe(true);
    expect(defaultDayImportance(builtIn('ogretmenler-gunu'))).toBe(false);
    expect(defaultDayImportance(builtIn('10-kasim'))).toBe(false);
  });

  test('override wins', () => {
    expect(resolveDayImportance(builtIn('ogretmenler-gunu'), { 'ogretmenler-gunu': true })).toBe(true);
    expect(resolveDayImportance(builtIn('anneler-gunu'), { 'anneler-gunu': false })).toBe(false);
    expect(resolveDayImportance(builtIn('anneler-gunu'), {})).toBe(true);
  });
});

describe('matchImportance', () => {
  test('ordinary league match is normal', () => {
    expect(matchImportance(match({}))).toBe(false);
  });

  test('derby is important', () => {
    expect(matchImportance(match({ opponentKey: 'fb' }))).toBe(true);
  });

  test('european and national matches are important', () => {
    expect(matchImportance(match({ competition: 'europa-league' }))).toBe(true);
    expect(matchImportance(match({ competition: 'national', team: 'tr' }))).toBe(true);
  });
});

describe('followedTeams', () => {
  test('matches off follows nothing', () => {
    expect(followedTeams({ ...DEFAULT_SETTINGS, matchesEnabled: false, team: 'gs', nationalTeam: true })).toEqual([]);
  });

  test('club and national team', () => {
    expect(followedTeams({ ...DEFAULT_SETTINGS, matchesEnabled: true, team: 'gs', nationalTeam: true })).toEqual([
      'gs',
      'tr',
    ]);
  });

  test('national team only', () => {
    expect(followedTeams({ ...DEFAULT_SETTINGS, matchesEnabled: true, team: null, nationalTeam: true })).toEqual([
      'tr',
    ]);
  });
});
