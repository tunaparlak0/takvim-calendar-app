import {
  availableReminders,
  defaultReminders,
  defaultRepeat,
  EVENT_KINDS,
  occurrenceKindOf,
  parseTimeInput,
} from '../eventKinds';

describe('event kinds', () => {
  test('the type list, in the order the form shows it', () => {
    expect(EVENT_KINDS.map((k) => k.label)).toEqual([
      'Doğum günü',
      'Yıldönümü',
      'Sınav',
      'İş görüşmesi',
      'Randevu',
      'Bayram / kutlama',
      'Diğer',
    ]);
  });

  test('yearly kinds repeat, one-off kinds happen once', () => {
    expect(defaultRepeat('birthday')).toBe('yearly');
    expect(defaultRepeat('anniversary')).toBe('yearly');
    expect(defaultRepeat('celebration')).toBe('yearly');
    expect(defaultRepeat('exam')).toBe('once');
    expect(defaultRepeat('interview')).toBe('once');
    expect(defaultRepeat('appointment')).toBe('once');
    expect(defaultRepeat('other')).toBe('once');
  });

  test('default reminders per kind', () => {
    expect(defaultReminders('birthday', false)).toEqual(['day1', 'atTime']);
    expect(defaultReminders('exam', true)).toEqual(['day1', 'hour1']);
    expect(defaultReminders('interview', false)).toEqual(['day1']);
    expect(defaultReminders('appointment', true)).toEqual(['day1', 'hour1']);
    expect(defaultReminders('anniversary', false)).toEqual(['atTime']);
    expect(defaultReminders('celebration', true)).toEqual(['atTime']);
    expect(defaultReminders('other', false)).toEqual(['atTime']);
  });

  test('minute and hour reminders need a time', () => {
    expect(availableReminders(null)).toEqual(['atTime', 'day1', 'week1']);
    expect(availableReminders('10:00')).toEqual(['atTime', 'min15', 'hour1', 'day1', 'week1']);
  });

  test('birthdays keep their own calendar kind, everything else is a personal event', () => {
    expect(occurrenceKindOf('birthday')).toBe('birthday');
    expect(occurrenceKindOf('exam')).toBe('special');
    expect(occurrenceKindOf('other')).toBe('special');
  });
});

describe('parseTimeInput', () => {
  test('empty means no time', () => {
    expect(parseTimeInput('  ')).toBeNull();
  });

  test('accepts the usual ways of typing a time', () => {
    expect(parseTimeInput('09:30')).toBe('09:30');
    expect(parseTimeInput('9:30')).toBe('09:30');
    expect(parseTimeInput('0930')).toBe('09:30');
    expect(parseTimeInput('18.45')).toBe('18:45');
    expect(parseTimeInput('14')).toBe('14:00');
  });

  test('rejects impossible times', () => {
    expect(parseTimeInput('25:00')).toBeUndefined();
    expect(parseTimeInput('12:60')).toBeUndefined();
    expect(parseTimeInput('abc')).toBeUndefined();
  });
});
