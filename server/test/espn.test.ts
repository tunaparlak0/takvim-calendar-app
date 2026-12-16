import { describe, expect, it } from 'vitest';
import type { Match } from '../../shared/contract';
import { mergeMatches, parseEspnSchedule, scheduleUrls } from '../src/espn';
import club from './fixtures/espn-club.json';
import national from './fixtures/espn-national.json';

const byId = (matches: Match[], id: string) => matches.find((m) => m.id === id)!;

describe('parseEspnSchedule', () => {
  const matches = parseEspnSchedule(club, 'gs');

  it('keeps only allowed competitions', () => {
    expect(matches.map((m) => m.id).sort()).toEqual(['1001', '1002', '1003', '1004', '1005']);
  });

  it('maps an upcoming league match', () => {
    expect(byId(matches, '1001')).toEqual({
      id: '1001',
      team: 'gs',
      competition: 'super-lig',
      competitionName: 'Süper Lig',
      stage: null,
      homeTeam: 'Galatasaray',
      awayTeam: 'Alanyaspor',
      isHome: true,
      opponentKey: null,
      kickoff: '2026-12-19T16:00:00.000Z',
      timeConfirmed: false,
      status: 'scheduled',
      score: null,
      venue: 'Test Stadium',
    });
  });

  it('maps a finished european away match', () => {
    expect(byId(matches, '1002')).toMatchObject({
      competition: 'champions-league',
      competitionName: 'Şampiyonlar Ligi',
      stage: 'Lig Aşaması',
      homeTeam: 'AEK Athens',
      isHome: false,
      status: 'finished',
      score: { home: 3, away: 3 },
    });
  });

  it('marks derbies', () => {
    expect(byId(matches, '1003')).toMatchObject({ homeTeam: 'Fenerbahçe', opponentKey: 'fb', isHome: false });
  });

  it('tbd opponent', () => {
    expect(byId(matches, '1004')).toMatchObject({ awayTeam: 'Belli değil', stage: 'Play-off', opponentKey: null });
  });

  it('postponed', () => {
    expect(byId(matches, '1005')).toMatchObject({ status: 'postponed', homeTeam: 'Kasımpaşa' });
  });

  it('national team keeps fifa.friendly only', () => {
    const tr = parseEspnSchedule(national, 'tr');
    expect(tr).toHaveLength(1);
    expect(tr[0]).toMatchObject({
      team: 'tr',
      competition: 'national',
      competitionName: 'Hazırlık Maçı',
      homeTeam: 'Türkiye',
      awayTeam: 'Slovakya',
      isHome: true,
      opponentKey: null,
    });
  });

  it('a club schedule does not keep national competitions', () => {
    expect(parseEspnSchedule(national, 'gs')).toEqual([]);
  });

  it('malformed input returns empty list', () => {
    expect(parseEspnSchedule(null, 'gs')).toEqual([]);
    expect(parseEspnSchedule({}, 'gs')).toEqual([]);
    expect(parseEspnSchedule({ events: [{ id: 'x' }, 42] }, 'gs')).toEqual([]);
  });
});

describe('mergeMatches', () => {
  it('dedupes by id, last wins, sorted by kickoff', () => {
    const [upcoming] = [parseEspnSchedule(club, 'gs')];
    const moved = { ...byId(upcoming, '1001'), kickoff: '2026-12-20T16:00:00.000Z' };
    const merged = mergeMatches(upcoming, [moved]);
    expect(merged.filter((m) => m.id === '1001')).toEqual([moved]);
    const kickoffs = merged.map((m) => m.kickoff);
    expect(kickoffs).toEqual([...kickoffs].sort());
  });
});

describe('scheduleUrls', () => {
  it('builds the upcoming and finished URLs from the all-competitions endpoint', () => {
    expect(scheduleUrls('gs')).toEqual({
      upcoming: 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/432/schedule?fixture=true',
      finished: ['https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/432/schedule'],
    });
  });

  // ESPN answers the national team's all-competitions finished schedule with an empty body.
  it('asks each national competition separately for finished matches', () => {
    const urls = scheduleUrls('tr');
    expect(urls.upcoming).toBe(
      'https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/465/schedule?fixture=true',
    );
    expect(urls.finished).toHaveLength(6);
    expect(urls.finished).toContain(
      'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/teams/465/schedule',
    );
  });
});
