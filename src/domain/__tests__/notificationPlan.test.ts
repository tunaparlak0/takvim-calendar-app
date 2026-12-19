import { makeEvent, makeMatch, makeOccurrence, makeSettings } from '@/test-utils/factories';
import { addDays } from '../dates';
import { matchChangeNotification, NOTIFICATION_LIMIT, planNotifications } from '../notificationPlan';
import { matchOccurrence } from '../occurrences';

const now = new Date('2026-12-16T07:00:00Z'); // 10:00 in Istanbul
const settings = makeSettings();

const birthday = makeOccurrence({
  id: 'birthday:e1:2026-12-18',
  sourceId: 'e1',
  kind: 'birthday',
  date: '2026-12-18',
  title: 'Ayşe',
  important: true,
  age: 27,
  event: makeEvent({ reminders: ['day1', 'atTime'] }),
});

/** A user event occurrence on 18 December 2026 with the given type, time and reminders. */
function userOccurrence(overrides: Partial<Parameters<typeof makeEvent>[0]> = {}) {
  const event = makeEvent({ id: 'x1', kind: 'exam', title: 'Matematik', repeat: 'once', year: 2026, ...overrides });
  return makeOccurrence({
    id: 'special:x1:2026-12-18',
    sourceId: 'x1',
    kind: 'special',
    date: '2026-12-18',
    time: event.time,
    title: event.title,
    important: event.important,
    event,
  });
}

describe('planNotifications', () => {
  test('a birthday reminds the day before and on the day, at 09:00', () => {
    expect(planNotifications([birthday], settings, now)).toEqual([
      {
        id: 'birthday:e1:2026-12-18:day1',
        date: new Date('2026-12-17T06:00:00.000Z'),
        title: 'Yarın doğum günü',
        body: "Yarın Ayşe'nin doğum günü.",
      },
      {
        id: 'birthday:e1:2026-12-18:atTime',
        date: new Date('2026-12-18T06:00:00.000Z'),
        title: 'Bugün doğum günü',
        body: "Bugün Ayşe'nin doğum günü. 27 yaşına giriyor.",
      },
    ]);
  });

  test('birthday without age leaves out the age sentence', () => {
    const [, day] = planNotifications([{ ...birthday, age: null }], settings, now);
    expect(day.body).toBe("Bugün Ayşe'nin doğum günü.");
  });

  test('a timed exam gets each reminder the user picked, counted from its time', () => {
    const exam = userOccurrence({ time: '10:00', reminders: ['atTime', 'min15', 'hour1', 'day1'] });
    expect(planNotifications([exam], settings, now)).toEqual([
      { id: 'special:x1:2026-12-18:day1', date: new Date('2026-12-17T07:00:00.000Z'), title: 'Matematik', body: 'Yarın · 10:00 · Sınav' },
      { id: 'special:x1:2026-12-18:hour1', date: new Date('2026-12-18T06:00:00.000Z'), title: 'Matematik', body: '1 saat sonra · 10:00 · Sınav' },
      { id: 'special:x1:2026-12-18:min15', date: new Date('2026-12-18T06:45:00.000Z'), title: 'Matematik', body: '15 dakika sonra · 10:00 · Sınav' },
      { id: 'special:x1:2026-12-18:atTime', date: new Date('2026-12-18T07:00:00.000Z'), title: 'Matematik', body: 'Şimdi · 10:00 · Sınav' },
    ]);
  });

  test('a week-before reminder names the date', () => {
    const exam = userOccurrence({ month: 12, day: 25, time: null, reminders: ['week1'] });
    const occurrence = { ...exam, id: 'special:x1:2026-12-25', date: '2026-12-25' };
    expect(planNotifications([occurrence], settings, now)).toEqual([
      {
        id: 'special:x1:2026-12-25:week1',
        date: new Date('2026-12-18T06:00:00.000Z'),
        title: 'Matematik',
        body: '1 hafta sonra · 25 Aralık Cuma · Sınav',
      },
    ]);
  });

  test('an all-day event ignores minute and hour reminders', () => {
    const exam = userOccurrence({ time: null, reminders: ['hour1', 'min15', 'atTime'] });
    expect(planNotifications([exam], settings, now)).toEqual([
      { id: 'special:x1:2026-12-18:atTime', date: new Date('2026-12-18T06:00:00.000Z'), title: 'Matematik', body: 'Bugün · Sınav' },
    ]);
  });

  test('user events follow their reminders, not the important switch', () => {
    expect(planNotifications([userOccurrence({ important: false, reminders: ['atTime'] })], settings, now)).toHaveLength(1);
    expect(planNotifications([userOccurrence({ important: true, reminders: [] })], settings, now)).toEqual([]);
  });

  test('other important days get a morning reminder', () => {
    const holiday = makeOccurrence({ id: 'holiday:yilbasi:2027-01-01', kind: 'holiday', date: '2027-01-01', title: 'Yılbaşı', important: true });
    expect(planNotifications([holiday], settings, now)).toEqual([
      { id: 'holiday:yilbasi:2027-01-01:day', date: new Date('2027-01-01T06:00:00.000Z'), title: 'Yılbaşı', body: 'Bugün' },
    ]);
  });

  test('a multi-day holiday sends one reminder, on its first day', () => {
    const days = ['2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19'].map((date, i) =>
      makeOccurrence({
        id: `holiday:kurban-bayrami:${date}`,
        sourceId: 'kurban-bayrami',
        kind: 'holiday',
        date,
        title: `Kurban Bayramı ${i + 1}. Gün`,
        important: true,
      }),
    );
    expect(planNotifications(days, settings, now)).toEqual([
      {
        id: 'holiday:kurban-bayrami:2027-05-16:day',
        date: new Date('2027-05-16T06:00:00.000Z'),
        title: 'Kurban Bayramı 1. Gün',
        body: 'Bugün',
      },
    ]);
  });

  test('days that are not important get nothing', () => {
    const wellKnown = makeOccurrence({ kind: 'wellKnown', date: '2026-12-20', important: false });
    expect(planNotifications([wellKnown], settings, now)).toEqual([]);
  });

  test('confirmed match reminder one hour before', () => {
    const derby = matchOccurrence(makeMatch({ opponentKey: 'fb', kickoff: '2026-12-19T16:00:00.000Z' }));
    expect(planNotifications([derby], settings, now)).toEqual([
      {
        id: `${derby.id}:kickoff`,
        date: new Date('2026-12-19T15:00:00.000Z'),
        title: 'Galatasaray – Alanyaspor',
        body: '1 saat sonra başlıyor · Süper Lig',
      },
    ]);
  });

  test('unconfirmed kickoff gets no reminder', () => {
    const tba = matchOccurrence(makeMatch({ opponentKey: 'fb', timeConfirmed: false }));
    expect(planNotifications([tba], settings, now)).toEqual([]);
  });

  test('postponed match gets no reminder', () => {
    const postponed = matchOccurrence(makeMatch({ opponentKey: 'fb', status: 'postponed' }));
    expect(planNotifications([postponed], settings, now)).toEqual([]);
  });

  test('past triggers dropped', () => {
    const today = { ...birthday, id: 'birthday:e1:2026-12-16', date: '2026-12-16' };
    expect(planNotifications([today], settings, now)).toEqual([]);
  });

  test('master and per-kind switches', () => {
    expect(planNotifications([birthday], makeSettings({ notificationsEnabled: false }), now)).toEqual([]);
    expect(planNotifications([birthday], makeSettings({ notifyBirthdays: false }), now)).toEqual([]);
    const derby = matchOccurrence(makeMatch({ opponentKey: 'fb' }));
    expect(planNotifications([derby], makeSettings({ notifyMatches: false }), now)).toEqual([]);
    const wellKnown = makeOccurrence({ kind: 'wellKnown', date: '2026-12-20', important: true });
    expect(planNotifications([wellKnown], makeSettings({ notifyHolidays: false }), now)).toEqual([]);
    const exam = userOccurrence({ reminders: ['atTime'] });
    expect(planNotifications([exam], makeSettings({ notifySpecialDays: false }), now)).toEqual([]);
  });

  test('capped at 60, earliest first', () => {
    const many = Array.from({ length: 70 }, (_, i) =>
      makeOccurrence({ id: `holiday:h:${i}`, sourceId: `h${i}`, kind: 'holiday', date: addDays('2026-12-17', i), important: true }),
    );
    const plan = planNotifications([...many].reverse(), settings, now);
    expect(NOTIFICATION_LIMIT).toBe(60);
    expect(plan).toHaveLength(60);
    expect(plan[0].id).toBe('holiday:h:0:day');
    expect(plan[59].id).toBe('holiday:h:59:day');
  });
});

describe('matchChangeNotification', () => {
  test('match change copy', () => {
    const moved = matchOccurrence(makeMatch({ kickoff: '2026-12-19T17:00:00.000Z' }));
    const n = matchChangeNotification(
      { matchId: 'm1', kind: 'timeChanged', previousKickoff: '2026-12-19T16:00:00.000Z', kickoff: '2026-12-19T17:00:00.000Z' },
      moved,
    );
    expect(n).toMatchObject({
      id: `${moved.id}:changed`,
      title: 'Maç saati değişti',
      body: 'Galatasaray – Alanyaspor: 19 Aralık Cumartesi 20:00',
    });
  });
});
