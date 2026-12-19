import { daysInMonth } from './dates';
import { TIME_PATTERN } from './eventKinds';
import type { UserEvent } from './types';

const EARLIEST_BIRTH_YEAR = 1900;
/** A leap year, so 29 February is allowed when no year is given. */
const ANY_LEAP_YEAR = 2000;

/** The first problem with an event the user entered, or null when it can be saved. */
export function validateUserEvent(e: UserEvent, currentYear: number): string | null {
  if (!e.title.trim()) return e.kind === 'birthday' ? 'İsim gerekli.' : 'Başlık gerekli.';

  if (e.kind === 'birthday' && e.year !== null) {
    if (e.year > currentYear) return 'Doğum yılı gelecekte olamaz.';
    if (e.year < EARLIEST_BIRTH_YEAR) return 'Doğum yılı geçerli değil.';
  }
  if (e.kind === 'birthday' && e.repeat !== 'yearly') return 'Doğum günü her yıl tekrar eder.';
  if (e.kind !== 'birthday' && e.repeat === 'once' && e.year === null) return 'Bir kezlik etkinlik için yıl gerekli.';
  if (e.time !== null && !TIME_PATTERN.test(e.time)) return 'Saat geçerli değil.';

  const validMonth = Number.isInteger(e.month) && e.month >= 1 && e.month <= 12;
  const lastDay = validMonth ? daysInMonth(e.year ?? ANY_LEAP_YEAR, e.month) : 0;
  if (!validMonth || !Number.isInteger(e.day) || e.day < 1 || e.day > lastDay) return 'Bu tarih geçerli değil.';

  return null;
}
