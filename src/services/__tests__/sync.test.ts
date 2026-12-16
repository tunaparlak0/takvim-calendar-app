import type { FixturesDocument, HolidaysDocument, Match, TeamKey } from '@shared/contract';
import type { Settings } from '@/domain/types';
import { makeHoliday, makeMatch, makeSettings } from '@/test-utils/factories';
import { shouldSyncOnForeground, syncAll, type SyncDeps, type SyncStore } from '../sync';

const now = new Date('2026-12-16T07:00:00Z');

function setup(options: { settings?: Settings; stored?: Partial<Record<TeamKey, Match[]>>; fixtures?: Partial<Record<TeamKey, Match[] | Error>>; holidaysFetchedAt?: Record<number, string> } = {}) {
  const matches = new Map<TeamKey, Match[]>(Object.entries(options.stored ?? {}) as [TeamKey, Match[]][]);
  const holidaysFetchedAt = new Map<number, string>(
    Object.entries(options.holidaysFetchedAt ?? {}).map(([y, at]) => [Number(y), at]),
  );
  const savedHolidayYears: number[] = [];
  const store: SyncStore & { lastSync: Date | null } = {
    lastSync: null,
    getSettings: async () => options.settings ?? makeSettings(),
    getMatches: async (teams) => teams.flatMap((t) => matches.get(t) ?? []),
    replaceTeamMatches: async (team, list) => {
      matches.set(team, list);
    },
    deleteMatchesExcept: async (teams) => {
      for (const t of [...matches.keys()]) if (!teams.includes(t)) matches.delete(t);
    },
    getHolidaysFetchedAt: async (year) => holidaysFetchedAt.get(year) ?? null,
    saveHolidays: async (doc, at) => {
      savedHolidayYears.push(doc.year);
      holidaysFetchedAt.set(doc.year, at.toISOString());
    },
    setLastSync: async (at) => {
      store.lastSync = at;
    },
  };
  const fetchFixtures = jest.fn(async (team: TeamKey): Promise<FixturesDocument> => {
    const result = options.fixtures?.[team] ?? [];
    if (result instanceof Error) throw result;
    return { team, generatedAt: now.toISOString(), matches: result };
  });
  const fetchHolidays = jest.fn(
    async (year: number): Promise<HolidaysDocument> => ({ year, generatedAt: now.toISOString(), holidays: [makeHoliday()] }),
  );
  const deps: SyncDeps = {
    store,
    api: { fetchFixtures, fetchHolidays },
    notifyNow: jest.fn(async () => {}),
    reschedule: jest.fn(async () => {}),
  };
  return { deps, store, matches, fetchFixtures, fetchHolidays, savedHolidayYears };
}

const league = makeMatch({ id: 'league', kickoff: '2026-12-19T16:00:00.000Z' });
const derby = makeMatch({ id: 'derby', opponentKey: 'fb', kickoff: '2026-12-20T16:00:00.000Z' });

test('first sync stores matches without notifications', async () => {
  const { deps, matches, store } = setup({ fixtures: { gs: [league, derby] } });
  const result = await syncAll(deps, now);
  expect(result).toEqual({ failedTeams: [], holidaysFailed: false });
  expect(matches.get('gs')).toEqual([league, derby]);
  expect(deps.notifyNow).not.toHaveBeenCalled();
  expect(store.lastSync).toEqual(now);
});

test('time change of an important match within 7 days notifies once', async () => {
  const moved = { ...derby, kickoff: '2026-12-20T17:00:00.000Z' };
  const { deps } = setup({ stored: { gs: [league, derby] }, fixtures: { gs: [league, moved] } });
  await syncAll(deps, now);
  expect(deps.notifyNow).toHaveBeenCalledTimes(1);
  expect(deps.notifyNow).toHaveBeenCalledWith(expect.objectContaining({ title: 'Maç saati değişti' }));
});

test('time change of a normal league match does not notify', async () => {
  const moved = { ...league, kickoff: '2026-12-19T17:00:00.000Z' };
  const { deps } = setup({ stored: { gs: [league] }, fixtures: { gs: [moved] } });
  await syncAll(deps, now);
  expect(deps.notifyNow).not.toHaveBeenCalled();
});

test('time change more than 7 days ahead does not notify', async () => {
  const far = makeMatch({ id: 'far', opponentKey: 'bjk', kickoff: '2027-01-20T16:00:00.000Z' });
  const { deps } = setup({ stored: { gs: [far] }, fixtures: { gs: [{ ...far, kickoff: '2027-01-20T17:00:00.000Z' }] } });
  await syncAll(deps, now);
  expect(deps.notifyNow).not.toHaveBeenCalled();
});

test('time change does not notify when match notifications are off', async () => {
  const moved = { ...derby, kickoff: '2026-12-20T17:00:00.000Z' };
  const { deps } = setup({
    settings: makeSettings({ notifyMatches: false }),
    stored: { gs: [derby] },
    fixtures: { gs: [moved] },
  });
  await syncAll(deps, now);
  expect(deps.notifyNow).not.toHaveBeenCalled();
});

test('api failure keeps cached matches', async () => {
  const { deps, matches, store } = setup({ stored: { gs: [league] }, fixtures: { gs: new Error('offline') } });
  const result = await syncAll(deps, now);
  expect(result.failedTeams).toEqual(['gs']);
  expect(matches.get('gs')).toEqual([league]);
  expect(store.lastSync).toBeNull();
});

test('switching team deletes old team matches', async () => {
  const fbMatch = makeMatch({ id: 'fb1', team: 'fb' });
  const { deps, matches, fetchFixtures } = setup({
    settings: makeSettings({ team: 'fb' }),
    stored: { gs: [league] },
    fixtures: { fb: [fbMatch] },
  });
  await syncAll(deps, now);
  expect(matches.has('gs')).toBe(false);
  expect(matches.get('fb')).toEqual([fbMatch]);
  expect(fetchFixtures).toHaveBeenCalledWith('fb');
});

test('national team is synced when followed', async () => {
  const { deps, fetchFixtures } = setup({ settings: makeSettings({ team: null, nationalTeam: true }) });
  await syncAll(deps, now);
  expect(fetchFixtures.mock.calls.map(([t]) => t)).toEqual(['tr']);
});

test('matches off deletes all matches and fetches nothing', async () => {
  const { deps, matches, fetchFixtures, store } = setup({
    settings: makeSettings({ matchesEnabled: false, nationalTeam: true }),
    stored: { gs: [league], tr: [makeMatch({ id: 't', team: 'tr' })] },
  });
  await syncAll(deps, now);
  expect(matches.size).toBe(0);
  expect(fetchFixtures).not.toHaveBeenCalled();
  expect(store.lastSync).toEqual(now);
});

test('holidays refreshed at most daily', async () => {
  const fresh = setup({ holidaysFetchedAt: { 2026: '2026-12-16T01:00:00.000Z', 2027: '2026-12-14T01:00:00.000Z' } });
  await syncAll(fresh.deps, now);
  expect(fresh.fetchHolidays.mock.calls.map(([y]) => y)).toEqual([2027]);
  expect(fresh.savedHolidayYears).toEqual([2027]);
});

test('holiday failure is reported but does not stop the sync', async () => {
  const { deps, fetchHolidays, store } = setup();
  fetchHolidays.mockRejectedValue(new Error('offline'));
  const result = await syncAll(deps, now);
  expect(result).toEqual({ failedTeams: [], holidaysFailed: true });
  expect(store.lastSync).toEqual(now);
});

test('settings changed during the sync: the dropped team is removed and gets no notice', async () => {
  const moved = { ...derby, kickoff: '2026-12-20T17:00:00.000Z' };
  const { deps, matches } = setup({ stored: { gs: [derby] }, fixtures: { gs: [moved] } });
  // First read: following GS. By the time the fetch is done the user switched to Fenerbahçe.
  const settings = [makeSettings({ team: 'gs' }), makeSettings({ team: 'fb' })];
  deps.store.getSettings = jest.fn(async () => settings.shift() ?? makeSettings({ team: 'fb' }));
  await syncAll(deps, now);
  expect(matches.has('gs')).toBe(false);
  expect(deps.notifyNow).not.toHaveBeenCalled();
});

test('matches turned off during the sync: nothing is kept and nothing is notified', async () => {
  const moved = { ...derby, kickoff: '2026-12-20T17:00:00.000Z' };
  const { deps, matches } = setup({ stored: { gs: [derby] }, fixtures: { gs: [moved] } });
  const settings = [makeSettings(), makeSettings({ matchesEnabled: false })];
  deps.store.getSettings = jest.fn(async () => settings.shift() ?? makeSettings({ matchesEnabled: false }));
  await syncAll(deps, now);
  expect(matches.size).toBe(0);
  expect(deps.notifyNow).not.toHaveBeenCalled();
});

test('reschedule always called', async () => {
  const { deps } = setup({ fixtures: { gs: new Error('offline') } });
  await syncAll(deps, now);
  expect(deps.reschedule).toHaveBeenCalledTimes(1);
});

test('shouldSyncOnForeground', () => {
  expect(shouldSyncOnForeground(null, now)).toBe(true);
  expect(shouldSyncOnForeground('2026-12-16T06:01:00.000Z', now)).toBe(false);
  expect(shouldSyncOnForeground('2026-12-16T05:59:00.000Z', now)).toBe(true);
});
