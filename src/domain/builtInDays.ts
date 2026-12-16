import type { Holiday } from '@shared/contract';
import { makeLocalDate, weekdayIndex, type LocalDate } from './dates';
import type { BuiltInDay } from './types';

/** The n-th Sunday (1-based) of a month. */
function nthSunday(year: number, month: number, n: number): LocalDate {
  const first = makeLocalDate(year, month, 1);
  const firstSunday = 1 + ((6 - weekdayIndex(first) + 7) % 7);
  return makeLocalDate(year, month, firstSunday + (n - 1) * 7);
}

const wellKnown = (key: string, date: LocalDate, name: string): BuiltInDay => ({
  key,
  date,
  name,
  kind: 'wellKnown',
  halfDay: false,
});

/** Special days computed in the app, not fetched (spec 4.1). */
export function wellKnownDays(year: number): BuiltInDay[] {
  return [
    wellKnown('sevgililer-gunu', makeLocalDate(year, 2, 14), 'Sevgililer Günü'),
    wellKnown('anneler-gunu', nthSunday(year, 5, 2), 'Anneler Günü'),
    wellKnown('babalar-gunu', nthSunday(year, 6, 3), 'Babalar Günü'),
    wellKnown('10-kasim', makeLocalDate(year, 11, 10), "Atatürk'ü Anma Günü"),
    wellKnown('ogretmenler-gunu', makeLocalDate(year, 11, 24), 'Öğretmenler Günü'),
  ];
}

export function holidayDays(holidays: Holiday[]): BuiltInDay[] {
  return holidays.map((h) => ({ key: h.key, date: h.date, name: h.name, kind: 'holiday', halfDay: h.halfDay }));
}
