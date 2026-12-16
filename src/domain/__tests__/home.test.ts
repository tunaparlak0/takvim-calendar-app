import { makeMatch, makeOccurrence } from '@/test-utils/factories';
import { buildHomeSections, compareOccurrences } from '../home';
import { matchOccurrence } from '../occurrences';

const now = new Date('2026-12-16T07:00:00Z'); // Wednesday 10:00 in Istanbul

const occ = (id: string, date: string, extra: Parameters<typeof makeOccurrence>[0] = {}) =>
  makeOccurrence({ id, sourceId: id, date, title: id, ...extra });

const ids = (list: { id: string }[]) => list.map((o) => o.id);

describe('compareOccurrences', () => {
  test('important first, then date, then time with all-day first', () => {
    const list = [
      occ('normal-early', '2026-12-17', { time: '09:00' }),
      occ('important-late', '2026-12-18', { important: true }),
      occ('normal-allday', '2026-12-17'),
      occ('important-early', '2026-12-17', { important: true, time: '20:00' }),
    ];
    expect(ids([...list].sort(compareOccurrences))).toEqual([
      'important-early',
      'important-late',
      'normal-allday',
      'normal-early',
    ]);
  });
});

describe('buildHomeSections', () => {
  test('today: important first then time', () => {
    const sections = buildHomeSections(
      [occ('a', '2026-12-16', { time: '08:00' }), occ('b', '2026-12-16', { important: true, time: '18:00' })],
      now,
    );
    expect(ids(sections.today)).toEqual(['b', 'a']);
  });

  test('nextMatch is earliest upcoming and not repeated', () => {
    const finished = matchOccurrence(makeMatch({ id: 'old', kickoff: '2026-12-12T16:00:00.000Z', status: 'finished' }));
    const next = matchOccurrence(makeMatch({ id: 'next', kickoff: '2026-12-19T16:00:00.000Z' }));
    const later = matchOccurrence(makeMatch({ id: 'later', kickoff: '2026-12-20T16:00:00.000Z' }));
    const sections = buildHomeSections([finished, next, later], now);
    expect(sections.nextMatch?.sourceId).toBe('next');
    expect(sections.thisWeek.map((o) => o.sourceId)).toEqual(['later']);
  });

  test('a match that already kicked off today is skipped unless live', () => {
    const started = matchOccurrence(makeMatch({ id: 'started', kickoff: '2026-12-16T06:00:00.000Z' }));
    const live = matchOccurrence(makeMatch({ id: 'live', kickoff: '2026-12-16T06:30:00.000Z', status: 'live' }));
    expect(buildHomeSections([started], now).nextMatch).toBeNull();
    expect(buildHomeSections([started, live], now).nextMatch?.sourceId).toBe('live');
  });

  test('postponed matches are never the next match', () => {
    const postponed = matchOccurrence(makeMatch({ id: 'p', kickoff: '2026-12-18T16:00:00.000Z', status: 'postponed' }));
    expect(buildHomeSections([postponed], now).nextMatch).toBeNull();
  });

  test('thisWeek is tomorrow through sunday', () => {
    const sections = buildHomeSections(
      [occ('today', '2026-12-16'), occ('thu', '2026-12-17'), occ('sun', '2026-12-20'), occ('mon', '2026-12-21')],
      now,
    );
    expect(ids(sections.thisWeek)).toEqual(['thu', 'sun']);
  });

  test('upcoming important is after this week, within 30 days, important only', () => {
    const sections = buildHomeSections(
      [
        occ('in-week', '2026-12-19', { important: true }),
        occ('normal', '2026-12-25'),
        occ('b', '2027-01-15', { important: true }),
        occ('a', '2026-12-28', { important: true }),
        occ('too-far', '2027-01-16', { important: true }),
      ],
      now,
    );
    expect(ids(sections.upcomingImportant)).toEqual(['a', 'b']);
  });

  test('upcoming important crosses new year', () => {
    const sections = buildHomeSections([occ('yilbasi', '2027-01-01', { important: true })], now);
    expect(ids(sections.upcomingImportant)).toEqual(['yilbasi']);
  });

  test('sunday has empty thisWeek', () => {
    const sunday = new Date('2026-12-20T07:00:00Z');
    const sections = buildHomeSections([occ('mon', '2026-12-21', { important: true })], sunday);
    expect(sections.thisWeek).toEqual([]);
    expect(ids(sections.upcomingImportant)).toEqual(['mon']);
  });
});
