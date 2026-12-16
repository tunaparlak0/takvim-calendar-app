import type { SQLiteDatabase } from 'expo-sqlite';
import type { Match, TeamKey } from '@shared/contract';
import { isBadgeActive } from '@/domain/fixtureDiff';
import type { FixtureChange, FixtureChangeKind } from '@/domain/types';

export type ChangeBadges = Record<string, { kind: FixtureChangeKind; changedAt: string }>;

interface MatchRow {
  team: string;
  id: string;
  data: string;
  change_kind: string | null;
  changed_at: string | null;
}

const placeholders = (n: number) => Array(n).fill('?').join(', ');

export async function getMatches(db: SQLiteDatabase, teams: TeamKey[]): Promise<Match[]> {
  if (teams.length === 0) return [];
  const rows = await db.getAllAsync<MatchRow>(
    `SELECT * FROM matches WHERE team IN (${placeholders(teams.length)})`,
    ...teams,
  );
  return rows.map((r) => JSON.parse(r.data) as Match).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
}

export async function getChangeBadges(db: SQLiteDatabase): Promise<ChangeBadges> {
  const rows = await db.getAllAsync<MatchRow>('SELECT * FROM matches WHERE change_kind IS NOT NULL');
  const badges: ChangeBadges = {};
  for (const r of rows) {
    if (r.change_kind && r.changed_at) {
      badges[r.id] = { kind: r.change_kind as FixtureChangeKind, changedAt: r.changed_at };
    }
  }
  return badges;
}

/** Replaces a team's matches in one transaction, keeping change badges that are still active. */
export async function replaceTeamMatches(
  db: SQLiteDatabase,
  team: TeamKey,
  matches: Match[],
  changes: FixtureChange[],
  now: Date,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const old = await db.getAllAsync<MatchRow>(
      'SELECT * FROM matches WHERE team = ? AND change_kind IS NOT NULL',
      team,
    );
    const kept = new Map(
      old
        .filter((r) => r.changed_at && isBadgeActive(r.changed_at, now))
        .map((r) => [r.id, { kind: r.change_kind, changedAt: r.changed_at }]),
    );
    for (const c of changes) kept.set(c.matchId, { kind: c.kind, changedAt: now.toISOString() });

    await db.runAsync('DELETE FROM matches WHERE team = ?', team);
    for (const m of matches) {
      const badge = kept.get(m.id);
      await db.runAsync(
        'INSERT INTO matches (team, id, data, change_kind, changed_at) VALUES (?, ?, ?, ?, ?)',
        team,
        m.id,
        JSON.stringify(m),
        badge?.kind ?? null,
        badge?.changedAt ?? null,
      );
    }
  });
}

export async function deleteMatchesExcept(db: SQLiteDatabase, teams: TeamKey[]): Promise<void> {
  if (teams.length === 0) {
    await db.runAsync('DELETE FROM matches');
    return;
  }
  await db.runAsync(`DELETE FROM matches WHERE team NOT IN (${placeholders(teams.length)})`, ...teams);
}
