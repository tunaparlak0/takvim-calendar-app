import type { Match } from '@shared/contract';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { getLastSync } from '@/data/db';
import { type ChangeBadges, getChangeBadges } from '@/data/matchesRepo';
import { setOverride } from '@/data/overridesRepo';
import { saveSettings } from '@/data/settingsRepo';
import { deleteUserEvent, upsertUserEvent } from '@/data/userEventsRepo';
import type { LocalDate } from '@/domain/dates';
import { buildOccurrences, type OccurrenceInput } from '@/domain/occurrences';
import { DEFAULT_SETTINGS, type Occurrence, type Settings, type UserEvent } from '@/domain/types';
import { configureNotifications } from '@/services/notifications';
import { shouldSyncOnForeground } from '@/services/sync';
import { createSyncQueue } from '@/services/syncQueue';
import { loadCalendarInput, rescheduleFromDb, runSync } from '@/services/syncRunner';

export interface AppData {
  ready: boolean;
  settings: Settings;
  userEvents: UserEvent[];
  /** Matches of the followed teams. */
  matches: Match[];
  updateSettings(patch: Partial<Settings>): Promise<void>;
  occurrencesBetween(from: LocalDate, to: LocalDate): Occurrence[];
  badges: ChangeBadges;
  lastSync: string | null;
  syncing: boolean;
  refresh(): Promise<void>;
  saveEvent(e: UserEvent): Promise<void>;
  removeEvent(id: string): Promise<void>;
  setDayImportance(key: string, important: boolean): Promise<void>;
}

const AppDataContext = createContext<AppData | null>(null);

const EMPTY_INPUT: OccurrenceInput = {
  userEvents: [],
  holidays: [],
  matches: [],
  overrides: {},
  settings: DEFAULT_SETTINGS,
};

/** Settings whose change needs fresh fixtures right away. */
const MATCH_KEYS: (keyof Settings)[] = ['matchesEnabled', 'team', 'nationalTeam'];

export function AppDataProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  const [input, setInput] = useState<OccurrenceInput>(EMPTY_INPUT);
  const [badges, setBadges] = useState<ChangeBadges>({});
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  // One sync at a time; a request during a sync queues exactly one more (see syncQueue).
  const [queue] = useState(() =>
    createSyncQueue(async () => void (await runSync(db, new Date())), setSyncing),
  );

  const reload = useCallback(async (): Promise<OccurrenceInput> => {
    const now = new Date();
    const [nextInput, nextBadges, nextLastSync] = await Promise.all([
      loadCalendarInput(db, now),
      getChangeBadges(db),
      getLastSync(db),
    ]);
    setInput(nextInput);
    setBadges(nextBadges);
    setLastSync(nextLastSync);
    return nextInput;
  }, [db]);

  const refresh = useCallback(async () => {
    await queue.request();
    await reload().catch((error) => console.warn('Reload failed:', error));
  }, [queue, reload]);

  const afterWrite = useCallback(async () => {
    await reload();
    await rescheduleFromDb(db, new Date());
  }, [db, reload]);

  // First load, then a sync when onboarding is already done (otherwise updateSettings starts it).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await configureNotifications().catch((error) => console.warn('Notification setup failed:', error));
      const loaded = await reload().catch((error) => {
        console.warn('Loading data failed:', error);
        return EMPTY_INPUT;
      });
      if (cancelled) return;
      setReady(true);
      if (loaded.settings.onboardingDone) void refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [reload, refresh]);

  // Sync again when the app returns to the foreground after a while.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (state) => {
      if (state !== 'active') return;
      if (shouldSyncOnForeground(await getLastSync(db), new Date())) void refresh();
      else void reload();
    });
    return () => subscription.remove();
  }, [db, refresh, reload]);

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const before = input.settings;
      const after = await saveSettings(db, patch);
      const matchChange = MATCH_KEYS.some((k) => before[k] !== after[k]);
      const justOnboarded = !before.onboardingDone && after.onboardingDone;
      if ((matchChange || justOnboarded) && after.onboardingDone) {
        await reload();
        await refresh();
      } else {
        await afterWrite();
      }
    },
    [db, input.settings, reload, refresh, afterWrite],
  );

  const saveEvent = useCallback(
    async (e: UserEvent) => {
      await upsertUserEvent(db, e);
      await afterWrite();
    },
    [db, afterWrite],
  );

  const removeEvent = useCallback(
    async (id: string) => {
      await deleteUserEvent(db, id);
      await afterWrite();
    },
    [db, afterWrite],
  );

  const setDayImportance = useCallback(
    async (key: string, important: boolean) => {
      await setOverride(db, key, important);
      await afterWrite();
    },
    [db, afterWrite],
  );

  const occurrencesBetween = useCallback(
    (from: LocalDate, to: LocalDate) => buildOccurrences(input, from, to),
    [input],
  );

  const value: AppData = {
    ready,
    settings: input.settings,
    userEvents: input.userEvents,
    matches: input.matches,
    updateSettings,
    occurrencesBetween,
    badges,
    lastSync,
    syncing,
    refresh,
    saveEvent,
    removeEvent,
    setDayImportance,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider');
  return value;
}
