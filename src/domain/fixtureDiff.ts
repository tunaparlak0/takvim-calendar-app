import type { Match } from '@shared/contract';
import { toLocalDate } from './dates';
import type { FixtureChange, FixtureChangeKind } from './types';

export const BADGE_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Kick-off changes between the stored and the fresh fixtures, for matches that
 * exist in both and have not started. A newly confirmed time counts as
 * `timeConfirmed` even if the time also moved.
 */
export function diffFixtures(previous: Match[], next: Match[], now: Date): FixtureChange[] {
  const before = new Map(previous.map((m) => [m.id, m]));
  const changes: FixtureChange[] = [];
  for (const m of next) {
    const old = before.get(m.id);
    if (!old || Date.parse(m.kickoff) <= now.getTime()) continue;
    let kind: FixtureChangeKind | null = null;
    if (!old.timeConfirmed && m.timeConfirmed) kind = 'timeConfirmed';
    else if (!old.timeConfirmed && !m.timeConfirmed) {
      // Both times are placeholders: only a move to another day matters.
      if (toLocalDate(new Date(old.kickoff)) !== toLocalDate(new Date(m.kickoff))) kind = 'timeChanged';
    } else if (old.kickoff !== m.kickoff) kind = 'timeChanged';
    if (kind) changes.push({ matchId: m.id, kind, previousKickoff: old.kickoff, kickoff: m.kickoff });
  }
  return changes;
}

export function isBadgeActive(changedAt: string, now: Date): boolean {
  return now.getTime() - Date.parse(changedAt) < BADGE_DAYS * DAY_MS;
}

export function badgeLabel(kind: FixtureChangeKind): string {
  return kind === 'timeChanged' ? 'Saat değişti' : 'Saat belli oldu';
}
