import {
  addDays,
  isLocalDate,
  atLocalTime,
  daysBetween,
  endOfWeek,
  formatLongDate,
  formatShortDate,
  isLeapYear,
  localTime,
  monthGrid,
  startOfWeek,
  toLocalDate,
  WEEKDAY_SHORT,
} from '../dates';

describe('week boundaries', () => {
  test('week starts on Monday and ends on Sunday', () => {
    expect(startOfWeek('2026-12-16')).toBe('2026-12-14');
    expect(endOfWeek('2026-12-16')).toBe('2026-12-20');
  });

  test('a Sunday belongs to the week that started six days before', () => {
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14');
    expect(endOfWeek('2026-12-14')).toBe('2026-12-20');
  });
});

describe('date arithmetic', () => {
  test('addDays crosses the new year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  test('daysBetween counts calendar days', () => {
    expect(daysBetween('2026-12-16', '2027-01-01')).toBe(16);
    expect(daysBetween('2026-12-16', '2026-12-16')).toBe(0);
  });

  test('daysBetween is not shifted by daylight saving dates', () => {
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
  });

  test('isLeapYear', () => {
    expect(isLeapYear(2028)).toBe(true);
    expect(isLeapYear(2027)).toBe(false);
    expect(isLeapYear(2100)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
  });
});

describe('month grid', () => {
  test('December 2026 starts on a Tuesday and spans five weeks', () => {
    const grid = monthGrid(2026, 12);
    expect(grid[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(grid).toHaveLength(5);
    expect(grid[4]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });
});

describe('local time zone (Europe/Istanbul in tests)', () => {
  test('toLocalDate uses the local day', () => {
    expect(toLocalDate(new Date('2026-12-31T21:30:00Z'))).toBe('2027-01-01');
  });

  test('localTime formats hours and minutes', () => {
    expect(localTime(new Date('2026-12-19T16:00:00Z'))).toBe('19:00');
    expect(localTime(new Date('2026-12-31T21:05:00Z'))).toBe('00:05');
  });

  test('atLocalTime builds a local moment', () => {
    expect(atLocalTime('2026-12-17', '20:00').toISOString()).toBe('2026-12-17T17:00:00.000Z');
  });
});

describe('Turkish formatting', () => {
  test('formatLongDate', () => {
    expect(formatLongDate('2026-12-16')).toBe('16 Aralık 2026 · Çarşamba');
  });

  test('formatShortDate', () => {
    expect(formatShortDate('2026-12-19')).toBe('19 Aralık Cumartesi');
  });

  test('weekday labels start on Monday', () => {
    expect(WEEKDAY_SHORT).toEqual(['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']);
  });
});

describe('isLocalDate', () => {
  test('accepts a real YYYY-MM-DD day', () => {
    expect(isLocalDate('2026-12-24')).toBe(true);
    expect(isLocalDate('2028-02-29')).toBe(true);
  });

  test('rejects anything else', () => {
    expect(isLocalDate(undefined)).toBe(false);
    expect(isLocalDate('2026-12')).toBe(false);
    expect(isLocalDate('2026-13-01')).toBe(false);
    expect(isLocalDate('2027-02-29')).toBe(false);
    expect(isLocalDate(['2026-12-24'])).toBe(false);
  });
});
