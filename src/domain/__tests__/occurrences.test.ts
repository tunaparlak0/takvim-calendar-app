import { makeEvent, makeHoliday, makeMatch, makeSettings } from '@/test-utils/factories';
import { buildOccurrences, matchOccurrence, type OccurrenceInput } from '../occurrences';

const input = (overrides: Partial<OccurrenceInput> = {}): OccurrenceInput => ({
  userEvents: [],
  holidays: [],
  matches: [],
  overrides: {},
  settings: makeSettings(),
  ...overrides,
});

const onlyKind = (kind: string, list: ReturnType<typeof buildOccurrences>) => list.filter((o) => o.kind === kind);

describe('birthdays', () => {
  test('birthday with age', () => {
    const result = buildOccurrences(input({ userEvents: [makeEvent()] }), '2026-12-14', '2026-12-20');
    expect(result).toEqual([
      {
        id: 'birthday:e1:2026-12-18',
        sourceId: 'e1',
        kind: 'birthday',
        date: '2026-12-18',
        time: null,
        title: 'Ayşe',
        subtitle: null,
        important: true,
        age: 27,
        match: null,
        event: makeEvent(),
      },
    ]);
  });

  test('birthday without a year has no age', () => {
    const [o] = buildOccurrences(input({ userEvents: [makeEvent({ year: null })] }), '2026-12-18', '2026-12-18');
    expect(o.age).toBeNull();
  });

  test('feb 29 birthday', () => {
    const leapling = makeEvent({ month: 2, day: 29, year: 2000 });
    const dates = (from: string, to: string) =>
      onlyKind('birthday', buildOccurrences(input({ userEvents: [leapling] }), from, to)).map((o) => o.date);
    expect(dates('2027-02-01', '2027-03-31')).toEqual(['2027-02-28']);
    expect(dates('2028-02-01', '2028-03-31')).toEqual(['2028-02-29']);
  });

  test('yearly birthday across new year', () => {
    const january = makeEvent({ month: 1, day: 2 });
    const result = buildOccurrences(input({ userEvents: [january] }), '2026-12-25', '2027-01-10');
    expect(result.map((o) => o.date)).toEqual(['2027-01-02']);
  });

  test('a range over several years repeats the birthday each year', () => {
    const result = buildOccurrences(input({ userEvents: [makeEvent()] }), '2026-01-01', '2027-12-31');
    expect(onlyKind('birthday', result).map((o) => o.date)).toEqual(['2026-12-18', '2027-12-18']);
  });
});

describe('other user events', () => {
  test('a one-time event only in its year', () => {
    const once = makeEvent({ kind: 'other', title: 'Mezuniyet', repeat: 'once', year: 2026, month: 6, day: 20 });
    expect(onlyKind('special', buildOccurrences(input({ userEvents: [once] }), '2026-01-01', '2026-12-31'))).toHaveLength(1);
    expect(onlyKind('special', buildOccurrences(input({ userEvents: [once] }), '2027-01-01', '2027-12-31'))).toHaveLength(0);
  });

  test('a yearly event keeps its importance and has no age', () => {
    const normal = makeEvent({ kind: 'anniversary', title: 'Evlilik yıldönümü', important: false, year: null });
    const [o] = buildOccurrences(input({ userEvents: [normal] }), '2026-12-18', '2026-12-18');
    expect(o).toMatchObject({ kind: 'special', important: false, age: null });
  });

  test('a timed exam carries its time, its type as subtitle and the event itself', () => {
    const exam = makeEvent({ id: 'x1', kind: 'exam', title: 'Matematik', repeat: 'once', year: 2026, time: '10:00' });
    const [o] = buildOccurrences(input({ userEvents: [exam] }), '2026-12-18', '2026-12-18');
    expect(o).toMatchObject({ id: 'special:x1:2026-12-18', kind: 'special', time: '10:00', subtitle: 'Sınav', event: exam });
  });

  test('events on the same day are ordered by time, all-day first', () => {
    const late = makeEvent({ id: 'a', kind: 'appointment', title: 'Diş', repeat: 'once', year: 2026, time: '16:00' });
    const early = makeEvent({ id: 'b', kind: 'exam', title: 'Zz sınav', repeat: 'once', year: 2026, time: '09:00' });
    const allDay = makeEvent({ id: 'c', kind: 'other', title: 'Zzz', repeat: 'once', year: 2026 });
    const result = buildOccurrences(input({ userEvents: [late, early, allDay] }), '2026-12-18', '2026-12-18');
    expect(result.map((o) => o.sourceId)).toEqual(['c', 'b', 'a']);
  });
});

describe('matches', () => {
  test('match after local midnight lands on the next day', () => {
    const late = makeMatch({ kickoff: '2026-12-31T21:30:00.000Z' });
    const [o] = buildOccurrences(input({ matches: [late] }), '2026-12-31', '2027-01-01');
    expect(o).toMatchObject({ date: '2027-01-01', time: '00:30' });
  });

  test('unconfirmed kickoff has no time', () => {
    const [o] = buildOccurrences(
      input({ matches: [makeMatch({ timeConfirmed: false })] }),
      '2026-12-19',
      '2026-12-19',
    );
    expect(o.time).toBeNull();
  });

  test('only followed teams', () => {
    const gs = makeMatch({ team: 'gs' });
    expect(buildOccurrences(input({ matches: [gs], settings: makeSettings({ team: 'fb' }) }), '2026-12-19', '2026-12-19')).toEqual([]);
    expect(
      buildOccurrences(input({ matches: [gs], settings: makeSettings({ matchesEnabled: false }) }), '2026-12-19', '2026-12-19'),
    ).toEqual([]);
  });

  test('matchOccurrence builds the title, subtitle and importance', () => {
    expect(matchOccurrence(makeMatch({ competition: 'champions-league', competitionName: 'Şampiyonlar Ligi', stage: 'Lig Aşaması' }))).toMatchObject({
      id: 'match:m1:2026-12-19',
      kind: 'match',
      title: 'Galatasaray – Alanyaspor',
      subtitle: 'Şampiyonlar Ligi · Lig Aşaması',
      time: '19:00',
      important: true,
    });
  });
});

describe('built-in days', () => {
  test('holidays come from the server list', () => {
    const result = buildOccurrences(input({ holidays: [makeHoliday()] }), '2027-01-01', '2027-01-01');
    expect(result).toEqual([
      expect.objectContaining({ id: 'holiday:yilbasi:2027-01-01', kind: 'holiday', title: 'Yılbaşı', important: true }),
    ]);
  });

  test('well-known days are computed for every year in range', () => {
    const result = buildOccurrences(input(), '2026-11-01', '2027-02-28');
    expect(onlyKind('wellKnown', result).map((o) => o.sourceId)).toEqual(['10-kasim', 'ogretmenler-gunu', 'sevgililer-gunu']);
  });

  test('importance override applies to built-in days', () => {
    const [o] = buildOccurrences(input({ overrides: { 'ogretmenler-gunu': true } }), '2026-11-24', '2026-11-24');
    expect(o).toMatchObject({ sourceId: 'ogretmenler-gunu', important: true });
  });

  test('half-day holidays say so in the subtitle', () => {
    const arife = makeHoliday({ key: 'ramazan-bayrami-arifesi', date: '2027-03-09', name: 'Ramazan Bayramı Arifesi', halfDay: true, kind: 'religious' });
    const [o] = buildOccurrences(input({ holidays: [arife] }), '2027-03-09', '2027-03-09');
    expect(o).toMatchObject({ subtitle: 'Yarım gün', important: false });
  });
});

test('sorted by date then time', () => {
  const result = buildOccurrences(
    input({
      userEvents: [makeEvent({ month: 12, day: 19 })],
      matches: [makeMatch({ id: 'late', kickoff: '2026-12-19T17:00:00.000Z' }), makeMatch({ id: 'early', kickoff: '2026-12-19T10:00:00.000Z' })],
      holidays: [makeHoliday({ date: '2026-12-18', key: 'test-gunu', name: 'Test Günü' })],
    }),
    '2026-12-18',
    '2026-12-19',
  );
  expect(result.map((o) => o.sourceId)).toEqual(['test-gunu', 'e1', 'early', 'late']);
});
