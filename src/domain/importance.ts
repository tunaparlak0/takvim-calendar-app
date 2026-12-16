import type { Match } from '@shared/contract';
import type { BuiltInDay } from './types';

const IMPORTANT_WELL_KNOWN = new Set(['sevgililer-gunu', 'anneler-gunu', 'babalar-gunu']);

/** Defaults from spec 4.2: holidays yes (arife no), a few well-known days yes. */
export function defaultDayImportance(day: BuiltInDay): boolean {
  if (day.kind === 'holiday') return !day.key.endsWith('-arifesi');
  return IMPORTANT_WELL_KNOWN.has(day.key);
}

/** The user's choice for a named day applies every year. */
export function resolveDayImportance(day: BuiltInDay, overrides: Record<string, boolean>): boolean {
  return overrides[day.key] ?? defaultDayImportance(day);
}

/** European, national team and derby matches are important; other league matches are not. */
export function matchImportance(m: Match): boolean {
  return m.competition !== 'super-lig' || m.opponentKey !== null;
}
