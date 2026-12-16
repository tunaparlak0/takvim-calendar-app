import type { SQLiteDatabase } from 'expo-sqlite';
import { setLastSync } from '@/data/db';
import { getHolidays, getHolidaysFetchedAt, saveHolidays } from '@/data/holidaysRepo';
import { deleteMatchesExcept, getMatches, replaceTeamMatches } from '@/data/matchesRepo';
import { getOverrides } from '@/data/overridesRepo';
import { getSettings } from '@/data/settingsRepo';
import { listUserEvents } from '@/data/userEventsRepo';
import { addDays, toLocalDate } from '@/domain/dates';
import { NOTIFICATION_WINDOW_DAYS, planNotifications } from '@/domain/notificationPlan';
import { buildOccurrences, type OccurrenceInput } from '@/domain/occurrences';
import { followedTeams } from '@/domain/teams';
import { fetchFixtures, fetchHolidays } from './api';
import { applyNotificationPlan, showNow } from './notifications';
import { syncAll, type SyncDeps, type SyncResult } from './sync';

/** Everything the calendar is built from, read from SQLite. */
export async function loadCalendarInput(db: SQLiteDatabase, now: Date): Promise<OccurrenceInput> {
  const settings = await getSettings(db);
  const year = now.getFullYear();
  const [userEvents, holidays, matches, overrides] = await Promise.all([
    listUserEvents(db),
    getHolidays(db, [year - 1, year, year + 1]),
    getMatches(db, followedTeams(settings)),
    getOverrides(db),
  ]);
  return { userEvents, holidays, matches, overrides, settings };
}

/** Rebuilds every scheduled notification from the current data. */
export async function rescheduleFromDb(db: SQLiteDatabase, now: Date): Promise<void> {
  const input = await loadCalendarInput(db, now);
  const today = toLocalDate(now);
  const occurrences = buildOccurrences(input, today, addDays(today, NOTIFICATION_WINDOW_DAYS));
  await applyNotificationPlan(planNotifications(occurrences, input.settings, now));
}

export function createSyncDeps(db: SQLiteDatabase): SyncDeps {
  return {
    store: {
      getSettings: () => getSettings(db),
      getMatches: (teams) => getMatches(db, teams),
      replaceTeamMatches: (team, matches, changes, now) => replaceTeamMatches(db, team, matches, changes, now),
      deleteMatchesExcept: (teams) => deleteMatchesExcept(db, teams),
      getHolidaysFetchedAt: (year) => getHolidaysFetchedAt(db, year),
      saveHolidays: (doc, at) => saveHolidays(db, doc, at),
      setLastSync: (at) => setLastSync(db, at),
    },
    api: { fetchFixtures, fetchHolidays },
    notifyNow: showNow,
    reschedule: () => rescheduleFromDb(db, new Date()),
  };
}

export function runSync(db: SQLiteDatabase, now: Date): Promise<SyncResult> {
  return syncAll(createSyncDeps(db), now);
}
