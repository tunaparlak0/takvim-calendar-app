import type { FixturesDocument, HolidaysDocument, TeamKey } from '../../shared/contract';
import { mergeMatches, parseEspnSchedule, scheduleUrls } from './espn';
import overrides from './holiday-overrides.json';
import { type HolidayOverride, nagerUrl, normalizeNagerHolidays } from './holidays';
import { isTeamKey, TEAM_KEYS } from './teams';

const HOLIDAY_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'access-control-allow-origin': '*',
  'cache-control': 'public, max-age=300',
};

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'takvim-api' } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

/**
 * Fetches a team's upcoming and finished matches and stores them.
 * Throws without writing when ESPN fails, so the last good document stays.
 */
export async function refreshTeam(env: Env, team: TeamKey): Promise<FixturesDocument> {
  const urls = scheduleUrls(team);
  const [upcoming, ...finished] = await Promise.all([urls.upcoming, ...urls.finished].map(fetchJson));
  const matches = mergeMatches(
    ...finished.map((json) => parseEspnSchedule(json, team)),
    parseEspnSchedule(upcoming, team),
  );

  const key = `fixtures:${team}`;
  if (matches.length === 0) {
    const stored = await env.DATA.get<FixturesDocument>(key, 'json');
    if (stored && stored.matches.length > 0) throw new Error(`ESPN returned no matches for ${team}`);
  }

  const doc: FixturesDocument = { team, generatedAt: new Date().toISOString(), matches };
  await env.DATA.put(key, JSON.stringify(doc));
  return doc;
}

async function fixtures(env: Env, team: string): Promise<Response> {
  if (!isTeamKey(team)) return reply({ error: 'unknown-team' }, 404);
  const stored = await env.DATA.get<FixturesDocument>(`fixtures:${team}`, 'json');
  if (stored) return reply(stored);
  try {
    return reply(await refreshTeam(env, team));
  } catch {
    return reply({ error: 'unavailable' }, 502);
  }
}

async function holidays(env: Env, yearText: string): Promise<Response> {
  const year = Number(yearText);
  const current = new Date().getUTCFullYear();
  if (!Number.isInteger(year) || year < current - 1 || year > current + 2) {
    return reply({ error: 'bad-year' }, 400);
  }

  const key = `holidays:${year}`;
  const cached = await env.DATA.get<HolidaysDocument>(key, 'json');
  if (cached && Date.now() - Date.parse(cached.generatedAt) < HOLIDAY_MAX_AGE_MS) return reply(cached);

  try {
    const raw = await fetchJson(nagerUrl(year));
    const doc: HolidaysDocument = {
      year,
      generatedAt: new Date().toISOString(),
      holidays: normalizeNagerHolidays(raw, overrides as HolidayOverride[]),
    };
    await env.DATA.put(key, JSON.stringify(doc));
    return reply(doc);
  } catch {
    return cached ? reply(cached) : reply({ error: 'unavailable' }, 502);
  }
}

export default {
  async fetch(request, env, _ctx): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEADERS });
    if (request.method !== 'GET') return reply({ error: 'method-not-allowed' }, 405);

    const parts = new URL(request.url).pathname.split('/').filter(Boolean);
    if (parts.length === 3 && parts[0] === 'v1' && parts[1] === 'fixtures') return fixtures(env, parts[2]);
    if (parts.length === 3 && parts[0] === 'v1' && parts[1] === 'holidays') return holidays(env, parts[2]);
    return reply({ error: 'not-found' }, 404);
  },

  async scheduled(_controller, env, _ctx): Promise<void> {
    const results = await Promise.allSettled(TEAM_KEYS.map((team) => refreshTeam(env, team)));
    results.forEach((result, i) => {
      if (result.status === 'rejected') console.error(`refresh ${TEAM_KEYS[i]} failed:`, result.reason);
    });
  },
} satisfies ExportedHandler<Env>;
