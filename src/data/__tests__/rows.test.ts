import { makeEvent } from '@/test-utils/factories';
import { rowToUserEvent, userEventToRow } from '../userEventsRepo';

describe('user event rows', () => {
  test('birthday without a year round-trips', () => {
    const e = makeEvent({ year: null });
    expect(rowToUserEvent(userEventToRow(e))).toEqual(e);
  });

  test('one-time exam with a time, reminders and a note round-trips', () => {
    const e = makeEvent({
      id: 'e2',
      kind: 'exam',
      title: 'Matematik sınavı',
      year: 2027,
      time: '10:00',
      repeat: 'once',
      important: false,
      reminders: ['day1', 'hour1'],
      note: 'B blok, 204',
    });
    expect(rowToUserEvent(userEventToRow(e))).toEqual(e);
  });

  test('reminders are stored as JSON', () => {
    expect(userEventToRow(makeEvent({ reminders: ['day1', 'atTime'] })).reminders).toBe('["day1","atTime"]');
  });

  test('an unknown kind or broken reminder list reads safely', () => {
    const row = { ...userEventToRow(makeEvent()), kind: 'special', reminders: 'not json' };
    expect(rowToUserEvent(row)).toMatchObject({ kind: 'other', reminders: [] });
    const unknown = { ...userEventToRow(makeEvent()), reminders: '["day1","yearly",3]' };
    expect(rowToUserEvent(unknown).reminders).toEqual(['day1']);
  });

  test('booleans are stored as integers', () => {
    expect(userEventToRow(makeEvent({ important: true })).important).toBe(1);
    expect(userEventToRow(makeEvent({ important: false })).important).toBe(0);
  });
});
