import { makeEvent } from '@/test-utils/factories';
import { rowToUserEvent, userEventToRow } from '../userEventsRepo';

describe('user event rows', () => {
  test('birthday without a year round-trips', () => {
    const e = makeEvent({ year: null });
    expect(rowToUserEvent(userEventToRow(e))).toEqual(e);
  });

  test('one-time special day with a note round-trips', () => {
    const e = makeEvent({
      id: 'e2',
      kind: 'special',
      title: 'Mezuniyet',
      year: 2027,
      repeat: 'once',
      important: false,
      note: 'Saat 14:00, ODTÜ',
    });
    expect(rowToUserEvent(userEventToRow(e))).toEqual(e);
  });

  test('booleans are stored as integers', () => {
    expect(userEventToRow(makeEvent({ important: true })).important).toBe(1);
    expect(userEventToRow(makeEvent({ important: false })).important).toBe(0);
  });
});
