import { createExecutionContext, createScheduledController, waitOnExecutionContext } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import type { FixturesDocument, HolidaysDocument } from '../../shared/contract';
import worker from '../src/index';
import club from './fixtures/espn-club.json';
import national from './fixtures/espn-national.json';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const nager = [
  { date: '2027-01-01', localName: 'Yılbaşı', name: "New Year's Day", types: ['Public'] },
  { date: '2027-10-29', localName: 'Cumhuriyet Bayramı', name: 'Republic Day', types: ['Public'] },
];

let fetchSpy: MockInstance<typeof fetch>;

function mockUpstream(handler: (url: string) => Response) {
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    return handler(url);
  });
}

const upstreamCalls = (fragment: string) =>
  fetchSpy.mock.calls.filter(([input]) => String(input instanceof Request ? input.url : input).includes(fragment)).length;

async function get(path: string): Promise<Response> {
  const ctx = createExecutionContext();
  const response = await worker.fetch(new Request(`https://api.test${path}`), env, ctx);
  await waitOnExecutionContext(ctx);
  return response;
}

async function runCron(): Promise<void> {
  const ctx = createExecutionContext();
  await worker.scheduled(createScheduledController({ cron: '0 */2 * * *' }), env, ctx);
  await waitOnExecutionContext(ctx);
}

beforeEach(async () => {
  const { keys } = await env.DATA.list();
  await Promise.all(keys.map((k) => env.DATA.delete(k.name)));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('cron', () => {
  it('scheduled run stores fixtures for every team', async () => {
    mockUpstream((url) => (url.includes('espn.com') ? json(club) : json({}, 404)));
    await runCron();
    for (const team of ['gs', 'fb', 'bjk', 'ts', 'tr']) {
      const doc = await env.DATA.get<FixturesDocument>(`fixtures:${team}`, 'json');
      expect(doc?.team).toBe(team);
      expect(doc?.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    }
    const gs = await env.DATA.get<FixturesDocument>('fixtures:gs', 'json');
    expect(gs?.matches.map((m) => m.id)).toEqual(['1005', '1002', '1001', '1004', '1003']);
    // 4 clubs × 2 calls, plus Turkey: 1 upcoming call and 6 finished calls.
    expect(upstreamCalls('espn.com')).toBe(15);
  });

  it('espn failure keeps last good document', async () => {
    const good: FixturesDocument = { team: 'gs', generatedAt: '2026-12-01T00:00:00.000Z', matches: [] };
    await env.DATA.put('fixtures:gs', JSON.stringify(good));
    mockUpstream(() => json({ error: 'down' }, 500));
    await runCron();
    expect(await env.DATA.get('fixtures:gs', 'json')).toEqual(good);
  });

  it('an empty response does not wipe stored matches', async () => {
    mockUpstream((url) => (url.includes('espn.com') ? json(club) : json({}, 404)));
    await runCron();
    const before = await env.DATA.get<FixturesDocument>('fixtures:gs', 'json');
    mockUpstream(() => json({ events: [] }));
    await runCron();
    expect(await env.DATA.get('fixtures:gs', 'json')).toEqual(before);
  });
});

describe('partial ESPN failures', () => {
  it('a failing finished competition does not block the national team', async () => {
    mockUpstream((url) => {
      if (!url.includes('espn.com')) return json({}, 404);
      if (url.includes('fixture=true')) return json(national);
      if (url.includes('/fifa.friendly/')) return json({}, 500);
      return json({ events: [] });
    });
    await runCron();
    const tr = await env.DATA.get<FixturesDocument>('fixtures:tr', 'json');
    expect(tr?.matches.map((m) => m.id)).toEqual(['2001']);
  });

  it('an empty upcoming answer keeps the stored upcoming matches', async () => {
    mockUpstream((url) => (url.includes('espn.com') ? json(club) : json({}, 404)));
    await runCron();
    const before = await env.DATA.get<FixturesDocument>('fixtures:gs', 'json');
    mockUpstream((url) => (url.includes('fixture=true') ? json({ events: [] }) : json(club)));
    await runCron();
    expect(await env.DATA.get('fixtures:gs', 'json')).toEqual(before);
  });

  it('a failing finished call keeps the stored past matches', async () => {
    mockUpstream((url) => (url.includes('espn.com') ? json(club) : json({}, 404)));
    await runCron();
    mockUpstream((url) => (url.includes('fixture=true') ? json(club) : json({}, 500)));
    await runCron();
    const gs = await env.DATA.get<FixturesDocument>('fixtures:gs', 'json');
    expect(gs?.matches.map((m) => m.id)).toEqual(expect.arrayContaining(['1002', '1005']));
  });
});

describe('GET /v1/fixtures/:team', () => {
  it('serves fixtures with json and cors headers', async () => {
    const doc: FixturesDocument = { team: 'bjk', generatedAt: '2026-12-16T00:00:00.000Z', matches: [] };
    await env.DATA.put('fixtures:bjk', JSON.stringify(doc));
    const response = await get('/v1/fixtures/bjk');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('cache-control')).toBe('public, max-age=300');
    expect(await response.json()).toEqual(doc);
  });

  it('unknown team is 404', async () => {
    const response = await get('/v1/fixtures/xx');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'unknown-team' });
  });

  it('empty kv refreshes inline', async () => {
    mockUpstream((url) => (url.includes('espn.com') ? json(club) : json({}, 404)));
    const response = await get('/v1/fixtures/gs');
    expect(response.status).toBe(200);
    const doc = (await response.json()) as FixturesDocument;
    expect(doc.matches).toHaveLength(5);
    expect(await env.DATA.get('fixtures:gs')).not.toBeNull();
  });

  it('empty kv and failing espn is 502', async () => {
    mockUpstream(() => json({}, 500));
    const response = await get('/v1/fixtures/ts');
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'unavailable' });
  });
});

describe('GET /v1/holidays/:year', () => {
  it('holidays are fetched once and cached', async () => {
    mockUpstream((url) => (url.includes('date.nager.at') ? json(nager) : json({}, 404)));
    const first = await get('/v1/holidays/2027');
    const second = await get('/v1/holidays/2027');
    expect(first.status).toBe(200);
    const doc = (await second.json()) as HolidaysDocument;
    expect(doc.year).toBe(2027);
    expect(doc.holidays.map((h) => h.key)).toEqual(['yilbasi', 'cumhuriyet-bayrami']);
    expect(upstreamCalls('date.nager.at')).toBe(1);
  });

  it('holiday year out of range is 400', async () => {
    const response = await get('/v1/holidays/1990');
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'bad-year' });
  });

  it('nager failure with nothing cached is 502', async () => {
    mockUpstream(() => json({}, 500));
    const response = await get('/v1/holidays/2027');
    expect(response.status).toBe(502);
  });
});

describe('other paths', () => {
  it('unknown path is 404', async () => {
    expect((await get('/nope')).status).toBe(404);
  });
});
