# Takvim Worker

A Cloudflare Worker that gives the Takvim app its fixtures and holidays.

- **Every 2 hours** (Cron Trigger `0 */2 * * *`) it fetches each team's schedule from ESPN's public site API. It keeps only the Süper Lig, the UEFA club competitions and the Turkey national team's competitions, and normalises the matches to the shared format in [`../shared/contract.ts`](../shared/contract.ts). One document per team is stored in Workers KV.
- **Holidays** come from [Nager.Date](https://date.nager.at). The Worker adds the *arife* before each religious holiday and applies the corrections in [`src/holiday-overrides.json`](src/holiday-overrides.json). The result is cached in KV for a day.
- **The last good data always stays.** If ESPN fails, or answers with no upcoming matches while some are stored, the stored document is kept.

## API

All responses are JSON and carry `access-control-allow-origin: *`.

| Request | Response |
|---|---|
| `GET /v1/fixtures/{team}`, where `team` is `gs`, `fb`, `bjk`, `ts` or `tr` | `FixturesDocument` (404 for an unknown team, 502 when nothing is stored and ESPN fails) |
| `GET /v1/holidays/{year}`, for the previous year up to two years ahead | `HolidaysDocument` (400 for a year out of range, 502 when Nager.Date fails and nothing is cached) |

## Development

```bash
npm install
npx wrangler dev --test-scheduled   # http://localhost:8787
# trigger the cron locally:
curl "http://localhost:8787/__scheduled?cron=0+*/2+*+*+*"
npx vitest run                      # tests
npx tsc --noEmit
```

## Deploying

1. Sign in: `npx wrangler login`.
2. Create the KV namespace with `npx wrangler kv namespace create DATA`, and put its id into [`wrangler.jsonc`](wrangler.jsonc).
3. Deploy with `npx wrangler deploy`.
4. Set the app's `EXPO_PUBLIC_API_URL` to the Worker's address.
