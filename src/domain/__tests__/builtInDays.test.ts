import type { Holiday } from '@shared/contract';
import { holidayDays, wellKnownDays } from '../builtInDays';

const day = (year: number, key: string) => wellKnownDays(year).find((d) => d.key === key)!;

describe('wellKnownDays', () => {
  test('Mother’s Day is the second Sunday of May', () => {
    expect(day(2027, 'anneler-gunu').date).toBe('2027-05-09');
    expect(day(2026, 'anneler-gunu').date).toBe('2026-05-10');
  });

  test('Father’s Day is the third Sunday of June', () => {
    expect(day(2027, 'babalar-gunu').date).toBe('2027-06-20');
  });

  test('fixed days', () => {
    expect(day(2027, 'sevgililer-gunu')).toEqual({
      key: 'sevgililer-gunu',
      date: '2027-02-14',
      name: 'Sevgililer Günü',
      kind: 'wellKnown',
      halfDay: false,
    });
    expect(day(2027, 'ogretmenler-gunu').date).toBe('2027-11-24');
    expect(day(2027, '10-kasim')).toMatchObject({ date: '2027-11-10', name: "Atatürk'ü Anma Günü" });
  });

  test('five days a year', () => {
    expect(wellKnownDays(2027)).toHaveLength(5);
  });
});

describe('holidayDays', () => {
  test('maps server holidays to built-in days', () => {
    const holiday: Holiday = {
      key: 'yilbasi',
      date: '2027-01-01',
      name: 'Yılbaşı',
      kind: 'public',
      tentative: false,
      halfDay: false,
    };
    expect(holidayDays([holiday])[0]).toEqual({
      key: 'yilbasi',
      date: '2027-01-01',
      name: 'Yılbaşı',
      kind: 'holiday',
      halfDay: false,
    });
  });
});
