import type { HolidaysDocument, Match, TeamKey } from '@shared/contract';
import { diffFixtures } from '@/domain/fixtureDiff';
import { matchImportance } from '@/domain/importance';
import { matchChangeNotification } from '@/domain/notificationPlan';
import { matchOccurrence } from '@/domain/occurrences';
import { followedTeams } from '@/domain/teams';
import type { FixtureChange, PlannedNotification, Settings } from '@/domain/types';
import type { fetchFixtures, fetchHolidays } from './api';

export interface SyncStore {
  getSettings(): Promise<Settings>;
  getMatches(teams: TeamKey[]): Promise<Match[]>;
  replaceTeamMatches(team: TeamKey, matches: Match[], changes: FixtureChange[], now: Date): Promise<void>;
  deleteMatchesExcept(teams: TeamKey[]): Promise<void>;
  getHolidaysFetchedAt(year: number): Promise<string | null>;
  saveHolidays(doc: HolidaysDocument, fetchedAt: Date): Promise<void>;
  setLastSync(at: Date): Promise<void>;
}

export interface SyncDeps {
  store: SyncStore;
  api: { fetchFixtures: typeof fetchFixtures; fetchHolidays: typeof fetchHolidays };
  notifyNow(n: PlannedNotification): Promise<void>;
  reschedule(): Promise<void>;
}

export interface SyncResult {
  failedTeams: TeamKey[];
  holidaysFailed: boolean;
}

export const FOREGROUND_SYNC_MS = 60 * 60 * 1000;
const HOLIDAY_REFRESH_MS = 24 * 60 * 60 * 1000;
const CHANGE_NOTICE_MS = 7 * 24 * 60 * 60 * 1000;

export function shouldSyncOnForeground(lastSync: string | null, now: Date): boolean {
  return lastSync === null || now.getTime() - Date.parse(lastSync) > FOREGROUND_SYNC_MS;
}

function changeNotices(changes: FixtureChange[], matches: Match[], settings: Settings, now: Date): PlannedNotification[] {
  if (!settings.notificationsEnabled || !settings.notifyMatches) return [];
  const byId = new Map(matches.map((m) => [m.id, m]));
  return changes.flatMap((c) => {
    const m = byId.get(c.matchId);
    const soon = Date.parse(c.kickoff) - now.getTime() <= CHANGE_NOTICE_MS;
    if (c.kind !== 'timeChanged' || !m || !soon || !matchImportance(m)) return [];
    return [matchChangeNotification(c, matchOccurrence(m))];
  });
}

/** Stores a team's fresh fixtures; returns the change notices it would send, or null on failure. */
async function syncTeam(
  deps: SyncDeps,
  team: TeamKey,
  settings: Settings,
  now: Date,
): Promise<{ team: TeamKey; notices: PlannedNotification[] } | null> {
  try {
    const doc = await deps.api.fetchFixtures(team);
    const previous = await deps.store.getMatches([team]);
    const changes = diffFixtures(previous, doc.matches, now);
    await deps.store.replaceTeamMatches(team, doc.matches, changes, now);
    return { team, notices: changeNotices(changes, doc.matches, settings, now) };
  } catch {
    return null;
  }
}

async function syncHolidays(deps: SyncDeps, now: Date): Promise<boolean> {
  const year = now.getFullYear();
  let ok = true;
  for (const y of [year, year + 1]) {
    const fetchedAt = await deps.store.getHolidaysFetchedAt(y);
    if (fetchedAt && now.getTime() - Date.parse(fetchedAt) < HOLIDAY_REFRESH_MS) continue;
    try {
      await deps.store.saveHolidays(await deps.api.fetchHolidays(y), now);
    } catch {
      ok = false;
    }
  }
  return ok;
}

/** One full sync: fixtures of the followed teams, holidays, then notifications. */
export async function syncAll(deps: SyncDeps, now: Date): Promise<SyncResult> {
  const settings = await deps.store.getSettings();
  const teams = followedTeams(settings);
  await deps.store.deleteMatchesExcept(teams);

  const failedTeams: TeamKey[] = [];
  const synced: { team: TeamKey; notices: PlannedNotification[] }[] = [];
  for (const team of teams) {
    const result = await syncTeam(deps, team, settings, now);
    if (result) synced.push(result);
    else failedTeams.push(team);
  }

  // The user may have changed teams or turned matches off while we were fetching.
  const latest = await deps.store.getSettings();
  const stillFollowed = followedTeams(latest);
  await deps.store.deleteMatchesExcept(stillFollowed);
  if (latest.notificationsEnabled && latest.notifyMatches) {
    for (const { team, notices } of synced) {
      if (!stillFollowed.includes(team)) continue;
      for (const notice of notices) await deps.notifyNow(notice);
    }
  }

  const holidaysFailed = !(await syncHolidays(deps, now));
  if (failedTeams.length === 0) await deps.store.setLastSync(now);
  await deps.reschedule();
  return { failedTeams, holidaysFailed };
}
