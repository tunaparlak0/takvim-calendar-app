/** A calendar day in the device's time zone, written as YYYY-MM-DD. */
export type LocalDate = string;

const DAY_MS = 24 * 60 * 60 * 1000;

export const MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

/** Monday first. */
export const WEEKDAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** Monday first. */
export const WEEKDAY_LONG = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

const pad2 = (n: number) => String(n).padStart(2, '0');

export function makeLocalDate(year: number, month: number, day: number): LocalDate {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseLocalDate(d: LocalDate): { year: number; month: number; day: number } {
  const [year, month, day] = d.split('-').map(Number);
  return { year, month, day };
}

// Calendar arithmetic runs on UTC noon so daylight saving never moves a day.
function toUtcNoon(d: LocalDate): number {
  const { year, month, day } = parseLocalDate(d);
  return Date.UTC(year, month - 1, day, 12);
}

function fromUtc(ms: number): LocalDate {
  const date = new Date(ms);
  return makeLocalDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function toLocalDate(d: Date): LocalDate {
  return makeLocalDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function localTime(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** The moment `hhmm` happens on day `d` in the device's time zone. */
export function atLocalTime(d: LocalDate, hhmm: string): Date {
  const { year, month, day } = parseLocalDate(d);
  const [hours, minutes] = hhmm.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

export function addDays(d: LocalDate, n: number): LocalDate {
  return fromUtc(toUtcNoon(d) + n * DAY_MS);
}

/** Whole calendar days from `a` to `b`; negative when `b` is earlier. */
export function daysBetween(a: LocalDate, b: LocalDate): number {
  return Math.round((toUtcNoon(b) - toUtcNoon(a)) / DAY_MS);
}

/** 0 for Monday through 6 for Sunday. */
export function weekdayIndex(d: LocalDate): number {
  return (new Date(toUtcNoon(d)).getUTCDay() + 6) % 7;
}

export function startOfWeek(d: LocalDate): LocalDate {
  return addDays(d, -weekdayIndex(d));
}

export function endOfWeek(d: LocalDate): LocalDate {
  return addDays(startOfWeek(d), 6);
}

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** True for a real calendar day written as "YYYY-MM-DD", e.g. from a route param. */
export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { year, month, day } = parseLocalDate(value);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Weeks of the month, Monday first; days outside the month are null. */
export function monthGrid(year: number, month: number): (LocalDate | null)[][] {
  const first = makeLocalDate(year, month, 1);
  const cells: (LocalDate | null)[] = Array(weekdayIndex(first)).fill(null);
  for (let day = 1; day <= daysInMonth(year, month); day++) {
    cells.push(makeLocalDate(year, month, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (LocalDate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** "16 Aralık 2026 · Çarşamba" */
export function formatLongDate(d: LocalDate): string {
  const { year, month, day } = parseLocalDate(d);
  return `${day} ${MONTH_NAMES[month - 1]} ${year} · ${WEEKDAY_LONG[weekdayIndex(d)]}`;
}

/** "19 Aralık Cumartesi" */
export function formatShortDate(d: LocalDate): string {
  const { month, day } = parseLocalDate(d);
  return `${day} ${MONTH_NAMES[month - 1]} ${WEEKDAY_LONG[weekdayIndex(d)]}`;
}
