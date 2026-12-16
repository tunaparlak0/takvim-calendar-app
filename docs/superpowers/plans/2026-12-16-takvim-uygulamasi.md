# Takvim Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build "Takvim", an Android and iPhone calendar app with:
- birthdays, special days and Turkish holidays;
- the fixtures of one chosen club (GS, FB, BJK or TS) and of the Turkey national team, kept up to date by a small Cloudflare Worker.

**Architecture:** The repository has two parts:
- an Expo app at the root (Expo Router, TypeScript, SQLite on the device);
- a Cloudflare Worker in `server/` that polls ESPN every 2 hours, proxies Nager.Date holidays, and serves normalised JSON.

Both parts share one contract file, `shared/contract.ts`. All calendar logic is pure, tested TypeScript in `src/domain/`. Storage, network, notifications and background work are thin services around it, and screens only render what the domain produces.

**Tech Stack:**
- App: Expo SDK 58, Expo Router, TypeScript, `expo-sqlite`, `expo-notifications`, `expo-background-task`, `expo-task-manager`, `expo-crypto`, Jest with `jest-expo`.
- Worker: Cloudflare Workers with KV and Cron Triggers, `wrangler`, Vitest with `@cloudflare/vitest-pool-workers`.

**Spec:** `docs/superpowers/specs/2026-12-16-takvim-uygulamasi-design.md`. Read it before any task; section numbers below refer to it.

## Global Constraints

- **Expo SDK 58**, the same as `C:\projeler\mobil-uygulama`.
  - Read `https://docs.expo.dev/versions/v58.0.0/sdk/<module>.md` before using any Expo API.
  - Install packages with `npx expo install` only.
  - Use npm (there is no `bun.lock`).
- Routes live in `src/app/` only. Components, hooks and other non-route code live outside `src/app/`. Never create or edit `ios/` or `android/`.
- **Language:**
  - All UI text is Turkish.
  - Code, identifiers, comments, commit messages and docs are English.
- **Commits:** no `Co-Authored-By` line and no other Claude attribution. Conventional commit prefixes (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- **Weeks start on Monday.** Dates are shown in Turkish ("16 Aralık 2026 · Çarşamba").
- **Kick-off times:** when `timeConfirmed` is false, show "Saat belli değil", never a time.
- **Matches off means everywhere** (spec 2, anti-goals). With matches off, no match appears on any screen, in any notification, or in sync.
- **Teams appear by name and colours only.** Never use club crests or logos.
- **Notifications** go only to important events. At most 60 are scheduled at a time.
- **Before a task is done:** run `npx expo lint`, `npx tsc --noEmit` and `npx jest` at the root. For `server/` changes, also run `npx tsc --noEmit` and `npx vitest run` inside `server/`.
- **Tests run in the `Europe/Istanbul` time zone.** Jest sets this in `jest.global-setup.js`. Domain functions take `now` or `today` as parameters and never read the clock themselves.

## Review Focus

1. **Day boundaries in time zones.** A match at 00:30 Istanbul time is 21:30 UTC the day before. It must appear on the Istanbul date. Test: Task 6, `match after local midnight lands on the next day`.
2. **Year rollover and 29 February.** A Dec–Jan range must contain January birthdays. A 29 February birthday shows on 28 February in non-leap years. Tests: Task 6, `yearly birthday across new year` and `feb 29 birthday`. Task 7, `upcoming important crosses new year`.
3. **Undecided matches.** A match can have an unconfirmed time, a "TBD" opponent, or the status postponed. It must show "Saat belli değil" or "Belli değil" and never schedule a kick-off reminder. Tests: Task 2, `tbd opponent` and `postponed`. Task 8, `unconfirmed kickoff gets no reminder`.
4. **Stale matches after a settings change.** After switching team or turning matches off, no match of the old team may remain in storage, on screen or in notifications. Tests: Task 11, `switching team deletes old team matches` and `matches off deletes all matches`.
5. **Source failure.** When ESPN or the Worker fails, the last good data stays: in KV on the server and in SQLite on the device. The app shows "Son güncelleme: …". Tests: Task 4, `espn failure keeps last good document`. Task 11, `api failure keeps cached matches`.

---

## File Structure

```
shared/contract.ts                 # types shared by app and Worker
server/
  wrangler.jsonc                   # KV binding DATA, cron "0 */2 * * *"
  src/index.ts                     # fetch + scheduled handlers, routes
  src/espn.ts                      # ESPN URL building, parsing, merging
  src/teams.ts                     # ESPN ids, allowed slugs, competition names
  src/names.ts                     # Turkish team and stage names
  src/holidays.ts                  # Nager.Date normalisation + overrides
  src/holiday-overrides.json       # manual corrections (starts as [])
  test/*.test.ts, test/fixtures/*.json
src/domain/                        # pure logic, fully unit tested
  types.ts dates.ts text.ts teams.ts builtInDays.ts importance.ts
  occurrences.ts home.ts notificationPlan.ts fixtureDiff.ts
src/data/                          # SQLite schema and repositories
  db.ts settingsRepo.ts userEventsRepo.ts matchesRepo.ts holidaysRepo.ts overridesRepo.ts
src/services/                      # side effects around the domain
  api.ts sync.ts syncRunner.ts notifications.ts backgroundSync.ts
src/state/AppDataProvider.tsx      # loads data, triggers sync, exposes hooks
src/theme/colors.ts                # kind colours, team accent, light/dark
src/components/                    # WeekStrip, EventCard, NextMatchCard, Section, MonthGrid, TeamPicker, KindDot
src/app/                           # routes
  _layout.tsx index.tsx onboarding.tsx calendar.tsx
  events/new.tsx events/[id].tsx matches/[id].tsx days/[key].tsx
  settings/index.tsx settings/matches.tsx settings/notifications.tsx settings/about.tsx
```

---

### Task 1: Project scaffold, shared contract, date and text helpers

**Files:**
- Create: the Expo project at `C:\projeler\takvim-uygulamasi`, `shared/contract.ts`, `src/domain/dates.ts`, `src/domain/text.ts`, `jest.global-setup.js`, `metro.config.js`, `LICENSE`, `README.md`, `.env.example`
- Test: `src/domain/__tests__/dates.test.ts`, `src/domain/__tests__/text.test.ts`

**Interfaces:**
- Produces, in `shared/contract.ts` (exact):
```ts
export type ClubKey = 'gs' | 'fb' | 'bjk' | 'ts';
export type TeamKey = ClubKey | 'tr';
export type CompetitionKey = 'super-lig' | 'champions-league' | 'europa-league' | 'conference-league' | 'national';
export type MatchStatus = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled';
export interface Match {
  id: string; team: TeamKey; competition: CompetitionKey; competitionName: string; stage: string | null;
  homeTeam: string; awayTeam: string; isHome: boolean; opponentKey: ClubKey | null;
  kickoff: string; timeConfirmed: boolean; status: MatchStatus;
  score: { home: number; away: number } | null; venue: string | null;
}
export interface FixturesDocument { team: TeamKey; generatedAt: string; matches: Match[] }
export interface Holiday { key: string; date: string; name: string; kind: 'public' | 'religious'; tentative: boolean; halfDay: boolean }
export interface HolidaysDocument { year: number; generatedAt: string; holidays: Holiday[] }
```
- Produces, in `src/domain/dates.ts`:
  - `type LocalDate = string` ('YYYY-MM-DD')
  - `toLocalDate(d: Date): LocalDate`, `localTime(d: Date): string` ('HH:mm')
  - `addDays(d: LocalDate, n: number): LocalDate`, `daysBetween(a: LocalDate, b: LocalDate): number`
  - `startOfWeek(d: LocalDate): LocalDate` (Monday), `endOfWeek(d: LocalDate): LocalDate` (Sunday)
  - `monthGrid(year: number, month: number): (LocalDate | null)[][]` (month is 1–12)
  - `isLeapYear(y: number): boolean`, `atLocalTime(d: LocalDate, hhmm: string): Date`
  - `formatLongDate(d: LocalDate): string`, `formatShortDate(d: LocalDate): string` ("19 Aralık Cumartesi")
  - `WEEKDAY_SHORT: string[]` (`['Pzt','Sal','Çar','Per','Cum','Cmt','Paz']`), `MONTH_NAMES: string[]`
- Produces, in `src/domain/text.ts`: `genitive(name: string): string`, `countdownLabel(days: number): string`

- [ ] **Step 1: Create the app.** Run `npx create-expo-app@latest takvim-tmp --template default@sdk-58` in `C:\projeler`. Move its contents into `C:\projeler\takvim-uygulamasi`, which already holds `docs/`, then delete `takvim-tmp`. Run `npm run reset-project` and delete the example folder it produces.
- [ ] **Step 2: Configure it.**
  - In `app.json`: name `Takvim`, slug `takvim`, scheme `takvim`, `userInterfaceStyle: "automatic"`.
  - Install with `npx expo install expo-sqlite expo-notifications expo-background-task expo-task-manager expo-crypto` and `npx expo install jest-expo jest @types/jest "--" --dev`.
  - In `package.json`, add the script `"test": "jest"` and `"jest": { "preset": "jest-expo", "globalSetup": "./jest.global-setup.js" }`.
  - `jest.global-setup.js` sets `process.env.TZ = 'Europe/Istanbul'`.
  - In `metro.config.js`, add the web SQLite setup from the SDK 58 `sqlite.md` "Web setup" section: the `wasm` asset extension and the COEP/COOP headers.
  - In `tsconfig.json`, include `shared/**/*`.
  - `.env.example` holds `EXPO_PUBLIC_API_URL=http://localhost:8787`.
- [ ] **Step 3: Write `LICENSE`.** Use the owner's all-rights-reserved text with the year 2026. After it, add a section with the Expo template's MIT notice. Then add a `Third-party data` section that:
  - says the license covers only the owner's own code;
  - names ESPN's public site API (fixtures) and Nager.Date, https://date.nager.at (holidays);
  - says their data is not included in the repository and remains under the terms of its original publishers.

  Write `README.md` in English: what the app does, how to run the app and the Worker, data sources, and a final `## License` section of two sentences that links `LICENSE`.
- [ ] **Step 4: Write the failing tests** in `dates.test.ts` and `text.test.ts`:
```ts
expect(startOfWeek('2026-12-16')).toBe('2026-12-14'); expect(endOfWeek('2026-12-16')).toBe('2026-12-20');
expect(addDays('2026-12-31', 1)).toBe('2027-01-01'); expect(daysBetween('2026-12-16', '2027-01-01')).toBe(16);
expect(monthGrid(2026, 12)[0]).toEqual([null,'2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05','2026-12-06']);
expect(monthGrid(2026, 12)).toHaveLength(5);
expect(toLocalDate(new Date('2026-12-31T21:30:00Z'))).toBe('2027-01-01');
expect(localTime(new Date('2026-12-19T16:00:00Z'))).toBe('19:00');
expect(atLocalTime('2026-12-17', '20:00').toISOString()).toBe('2026-12-17T17:00:00.000Z');
expect(formatLongDate('2026-12-16')).toBe('16 Aralık 2026 · Çarşamba');
expect(formatShortDate('2026-12-19')).toBe('19 Aralık Cumartesi');
// text.test.ts
expect(genitive('Ayşe')).toBe("Ayşe'nin"); expect(genitive('Can')).toBe("Can'ın"); expect(genitive('Mert')).toBe("Mert'in");
expect(genitive('Doğu')).toBe("Doğu'nun"); expect(genitive('Gül')).toBe("Gül'ün"); expect(genitive('Işık')).toBe("Işık'ın");
expect(countdownLabel(0)).toBe('Bugün'); expect(countdownLabel(1)).toBe('Yarın'); expect(countdownLabel(16)).toBe('16 gün');
```
- [ ] **Step 5: Run the tests to see them fail.** Run `npx jest src/domain`. Expected: FAIL, modules not found.
- [ ] **Step 6: Implement `dates.ts` and `text.ts`.**
  - Do LocalDate arithmetic on UTC-noon `Date` objects, so daylight saving time never shifts a day.
  - `toLocalDate` and `localTime` read the device's local fields.
  - `genitive` takes the last vowel after `toLocaleLowerCase('tr')`: a or ı gives ı, e or i gives i, o or u gives u, ö or ü gives ü. It adds `n` after a final vowel, and the apostrophe always.
- [ ] **Step 7: Run the tests and checks.** Run `npx jest src/domain`, `npx expo lint` and `npx tsc --noEmit`. Expected: all pass.
- [ ] **Step 8: Commit.** Run `git init`, then commit everything with the message `chore: scaffold Expo app, shared contract and date helpers`.

---

### Task 2: Worker — ESPN parsing

**Files:**
- Create: `server/package.json`, `server/tsconfig.json`, `server/vitest.config.ts`, `server/src/teams.ts`, `server/src/names.ts`, `server/src/espn.ts`
- Test: `server/test/espn.test.ts`, `server/test/fixtures/espn-club.json`, `server/test/fixtures/espn-national.json`

**Interfaces:**
- Consumes: `Match`, `TeamKey`, `ClubKey` from `shared/contract.ts`.
- Produces:
  - `teams.ts`:
    - `ESPN_TEAM_IDS: Record<TeamKey, string>` = `{ gs:'432', fb:'436', bjk:'1895', ts:'997', tr:'465' }`
    - `CLUB_SLUGS` and `NATIONAL_SLUGS: ReadonlySet<string>` (spec 5.1)
    - `COMPETITIONS: Record<string, { key: CompetitionKey; name: string }>`
  - `names.ts`: `turkishTeamName(espnName: string): string`, `turkishStageName(espnName: string | undefined): string | null`
  - `espn.ts`: `scheduleUrls(team: TeamKey): [upcoming: string, finished: string]`, `parseEspnSchedule(json: unknown, team: TeamKey): Match[]`, `mergeMatches(...lists: Match[][]): Match[]`

Values to pin:
- `COMPETITIONS`:
  - `tur.1` → super-lig, "Süper Lig"
  - `uefa.champions` → champions-league, "Şampiyonlar Ligi"; `uefa.champions_qual` → champions-league, "Şampiyonlar Ligi Elemeleri"
  - `uefa.europa` → europa-league, "Avrupa Ligi"; `uefa.europa_qual` → europa-league, "Avrupa Ligi Elemeleri"
  - `uefa.europa.conf` → conference-league, "Konferans Ligi"; `uefa.europa.conf_qual` → conference-league, "Konferans Ligi Elemeleri"
  - Competition key national:
    - `uefa.euroq` → "EURO Elemeleri"
    - `uefa.euro` → "EURO"
    - `uefa.nations` → "Uluslar Ligi"
    - `fifa.friendly` → "Hazırlık Maçı"
    - `fifa.world` → "Dünya Kupası"
    - `fifa.worldq.uefa` → "Dünya Kupası Elemeleri"
- Stage names: "League Phase" → "Lig Aşaması", "Group Stage" → "Grup Aşaması", "Knockout Round Playoffs" → "Play-off", "Round of 16" → "Son 16", "Quarterfinals" → "Çeyrek Final", "Semifinals" → "Yarı Final", "Final" → "Final". Anything else gives null.
- Team names:
  - Besiktas → Beşiktaş, Fenerbahce → Fenerbahçe, Eyupspor → Eyüpspor, Genclerbirligi → Gençlerbirliği, Goztepe → Göztepe, Istanbul Basaksehir → İstanbul Başakşehir, Kasimpasa → Kasımpaşa, Caykur Rizespor → Çaykur Rizespor.
  - Any name starting with "TBD" becomes "Belli değil".
  - Add Turkish names for the European national teams Turkey plays, for example Slovakia → Slovakya. Any unknown name passes through unchanged.
- ESPN field paths:
  - `events[].league.slug`, `events[].date`, `events[].timeValid`
  - `events[].competitions[0].competitors[]`, with `homeAway`, `team.id`, `team.displayName` and `score.value`
  - `competitions[0].status.type`, with `state` (pre, in or post) and `name`
  - `competitions[0].venue.fullName`, `events[].seasonType.name`
- Status mapping:
  - A `name` containing POSTPONED gives postponed.
  - A `name` containing CANCELED, CANCELLED or ABANDONED gives cancelled.
  - Otherwise the state decides: pre → scheduled, in → live, post → finished.

- [ ] **Step 1: Set up `server/`.**
  - Run `npm init -y`, then `npm i -D wrangler typescript vitest @cloudflare/vitest-pool-workers @cloudflare/workers-types`.
  - `tsconfig.json` includes `../shared`.
  - Follow Cloudflare's current "Vitest integration" docs for `vitest.config.ts`.
- [ ] **Step 2: Write the fixtures by hand.** Use the ESPN shape above, with invented data. Do not copy real ESPN responses into the repository.
  - `espn-club.json` (team gs) holds:
    - an upcoming `tur.1` match at home against Alanyaspor: `date` `2026-12-19T16:00Z`, `timeValid` false;
    - a finished `uefa.champions` away match with score 3–3 and `seasonType.name` "League Phase";
    - a `tur.1` match against team id `436`, displayName "Fenerbahce";
    - a match with a "TBD Away" opponent;
    - a `STATUS_POSTPONED` match;
    - a `club.friendly` match and a `tur.cup` match.
  - `espn-national.json` (team tr) holds a `fifa.friendly` match and a `club.friendly` match.
- [ ] **Step 3: Write the failing tests** in `espn.test.ts`:
```ts
test('keeps only allowed competitions')        // club.friendly and tur.cup absent; 5 matches remain
test('maps an upcoming league match')          // toMatchObject({ competition:'super-lig', competitionName:'Süper Lig', homeTeam:'Galatasaray', awayTeam:'Alanyaspor', isHome:true, kickoff:'2026-12-19T16:00:00.000Z', timeConfirmed:false, status:'scheduled', score:null, opponentKey:null, stage:null, team:'gs' })
test('maps a finished european away match')    // isHome:false, score:{home:3,away:3}, status:'finished', competition:'champions-league', stage:'Lig Aşaması'
test('marks derbies')                          // awayTeam or homeTeam 'Fenerbahçe', opponentKey:'fb'
test('tbd opponent')                           // 'Belli değil'
test('postponed')                              // status:'postponed'
test('national team keeps fifa.friendly only') // one match, competition:'national', competitionName:'Hazırlık Maçı'
test('malformed input returns empty list')     // parseEspnSchedule(null,'gs') and ({},'gs') → []
test('mergeMatches dedupes by id, last wins, sorted by kickoff')
test('scheduleUrls')                           // ['https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/432/schedule?fixture=true', '…/432/schedule']
```
- [ ] **Step 4: Run the tests to see them fail.** Run `cd server && npx vitest run test/espn.test.ts`. Expected: FAIL.
- [ ] **Step 5: Implement `teams.ts`, `names.ts` and `espn.ts`** with the signatures and values above. `parseEspnSchedule` never throws: it skips any event that lacks the fields it needs.
- [ ] **Step 6: Run the tests and the typecheck.** Run `npx vitest run test/espn.test.ts` and `npx tsc --noEmit` in `server/`. Expected: PASS.
- [ ] **Step 7: Commit.** Message: `feat(server): parse ESPN schedules into the shared match format`.

---

### Task 3: Worker — holidays

**Files:**
- Create: `server/src/holidays.ts`, `server/src/holiday-overrides.json` (`[]`)
- Test: `server/test/holidays.test.ts`

**Interfaces:**
- Consumes: `Holiday` from `shared/contract.ts`.
- Produces:
  - `holidayKey(localName: string): string`
  - `normalizeNagerHolidays(raw: unknown, overrides: HolidayOverride[]): Holiday[]`
  - `interface HolidayOverride { date: string; key: string; name?: string; kind?: Holiday['kind']; remove?: boolean }`
  - `nagerUrl(year: number): string` = `https://date.nager.at/api/v3/PublicHolidays/${year}/TR`

Rules:
- Remove " (Tentative Date)" from the name, and set `tentative: true` when it was there.
- `kind` is `religious` when the name starts with "Ramazan Bayramı" or "Kurban Bayramı"; otherwise `public`.
- `holidayKey` drops a trailing "N. Gün", lowercases with `tr`, maps ç→c, ğ→g, ı→i, ö→o, ş→s and ü→u, and turns every run of other characters into "-".
- **Arife:** for each religious group, add a holiday on the day before its first date. Its key is `<group>-arifesi`, its name "Ramazan Bayramı Arifesi" or "Kurban Bayramı Arifesi", and it has `halfDay: true` and the group's `tentative` value.
- **Overrides** apply last:
  - An override whose `date` and `key` match an existing holiday replaces its fields.
  - `remove: true` deletes the holiday.
  - An override with no match adds a new holiday.
- The output is sorted by date.

- [ ] **Step 1: Write the failing tests**, using an inline Nager sample in the API's shape (`date`, `localName`, `name`, `types`):
```ts
expect(holidayKey('Ulusal Egemenlik ve Çocuk Bayramı')).toBe('ulusal-egemenlik-ve-cocuk-bayrami');
expect(holidayKey('Ramazan Bayramı 1. Gün')).toBe('ramazan-bayrami');
test('cleans tentative religious days')   // { key:'ramazan-bayrami', name:'Ramazan Bayramı 1. Gün', kind:'religious', tentative:true, halfDay:false }
test('adds arife the day before')         // 2027-03-10 first day → { date:'2027-03-09', key:'ramazan-bayrami-arifesi', name:'Ramazan Bayramı Arifesi', halfDay:true, tentative:true }
test('public holiday')                    // Yılbaşı → { key:'yilbasi', kind:'public', tentative:false }
test('override replaces, removes and adds')
test('sorted by date')
```
- [ ] **Step 2: Run the tests to see them fail.** Run `npx vitest run test/holidays.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `holidays.ts`.**
- [ ] **Step 4: Run the tests to see them pass.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat(server): normalise Turkish holidays with arife days and overrides`.

---

### Task 4: Worker — routes, cron and KV

**Files:**
- Create: `server/wrangler.jsonc`, `server/src/index.ts`
- Test: `server/test/worker.test.ts`

**Interfaces:**
- Consumes: `scheduleUrls`, `parseEspnSchedule` and `mergeMatches` (Task 2); `nagerUrl` and `normalizeNagerHolidays` (Task 3).
- Produces (the HTTP contract the app uses):
  - `GET /v1/fixtures/{team}`: 200 with a `FixturesDocument`; 404 `{ "error": "unknown-team" }`.
  - `GET /v1/holidays/{year}`: 200 with a `HolidaysDocument`. 400 `{ "error": "bad-year" }` outside [current year − 1, current year + 2]. 502 `{ "error": "unavailable" }` when Nager fails and nothing is cached.
  - Every response carries `content-type: application/json; charset=utf-8`, `access-control-allow-origin: *` and `cache-control: public, max-age=300`.
  - `refreshTeam(env: Env, team: TeamKey): Promise<FixturesDocument>`
  - `interface Env { DATA: KVNamespace }`
  - KV keys are `fixtures:{team}` and `holidays:{year}`. The holidays document's `generatedAt` drives the 24-hour refresh.

Behaviour:
- `scheduled` runs `refreshTeam` for all five teams with `Promise.allSettled`. Each team makes two ESPN calls, and the two lists are merged.
- If either call fails or returns a non-2xx status, `refreshTeam` throws and does not write. The last good document stays.
- `GET /v1/fixtures/{team}` with nothing in KV calls `refreshTeam` inline and returns the result.
- `wrangler.jsonc` has a `DATA` KV binding and `"triggers": { "crons": ["0 */2 * * *"] }`.

- [ ] **Step 1: Write the failing tests**, using `SELF.fetch`, `env.DATA` and the pool's outbound fetch mocking:
```ts
test('scheduled run stores fixtures for every team')        // fixtures:gs exists, has generatedAt and merged matches
test('espn failure keeps last good document')               // seed fixtures:gs; mock 500; run scheduled; value unchanged
test('serves fixtures with json and cors headers')
test('unknown team is 404')                                 // /v1/fixtures/xx
test('empty kv refreshes inline')                           // /v1/fixtures/fb → 200 with matches
test('holidays are fetched once and cached')                // two GETs of /v1/holidays/2027 → one Nager call
test('holiday year out of range is 400')                    // /v1/holidays/1990
```
- [ ] **Step 2: Run the tests to see them fail.** Run `npx vitest run test/worker.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `index.ts` and `wrangler.jsonc`.**
- [ ] **Step 4: Run all server checks.** Run `npx vitest run` and `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Check the Worker by hand.** Run `npx wrangler dev --test-scheduled`, then open `http://localhost:8787/__scheduled?cron=0+*/2+*+*+*`. Then `curl http://localhost:8787/v1/fixtures/gs` must return real Süper Lig matches, and `/v1/holidays/2027` must return 2027 holidays.
- [ ] **Step 6: Commit.** Message: `feat(server): serve fixtures and holidays from KV with a 2-hour cron`.

---

### Task 5: App domain — types, teams, built-in days, importance

**Files:**
- Create: `src/domain/types.ts`, `src/domain/teams.ts`, `src/domain/builtInDays.ts`, `src/domain/importance.ts`
- Test: `src/domain/__tests__/builtInDays.test.ts`, `src/domain/__tests__/importance.test.ts`

**Interfaces:**
- Produces, in `types.ts`:
```ts
export interface Settings {
  onboardingDone: boolean; matchesEnabled: boolean; team: ClubKey | null; nationalTeam: boolean;
  notificationsEnabled: boolean; notifyBirthdays: boolean; notifySpecialDays: boolean; notifyHolidays: boolean; notifyMatches: boolean;
}
export const DEFAULT_SETTINGS: Settings; // onboardingDone false, matchesEnabled false, team null, nationalTeam false, all notify* true
export interface UserEvent { id: string; kind: 'birthday' | 'special'; title: string; month: number; day: number; year: number | null; repeat: 'yearly' | 'once'; important: boolean; note: string | null }
export type OccurrenceKind = 'birthday' | 'special' | 'holiday' | 'wellKnown' | 'match';
export interface Occurrence { id: string; sourceId: string; kind: OccurrenceKind; date: LocalDate; time: string | null; title: string; subtitle: string | null; important: boolean; age: number | null; match: Match | null }
export interface BuiltInDay { key: string; date: LocalDate; name: string; kind: 'holiday' | 'wellKnown'; halfDay: boolean }
export interface PlannedNotification { id: string; date: Date; title: string; body: string }
export type FixtureChangeKind = 'timeChanged' | 'timeConfirmed';
export interface FixtureChange { matchId: string; kind: FixtureChangeKind; previousKickoff: string; kickoff: string }
```
- `teams.ts`:
  - `CLUBS: Record<ClubKey, { name: string; colors: [string, string] }>`. The colours are GS `#A51C30`/`#F4B400`, FB `#002D72`/`#FFD200`, BJK `#111111`/`#FFFFFF` and TS `#7B1E3A`/`#5FA8D3`.
  - `NATIONAL_COLORS: [string, string]` = `['#E30A17', '#FFFFFF']`
  - `followedTeams(s: Settings): TeamKey[]`
- `builtInDays.ts`:
  - `wellKnownDays(year: number): BuiltInDay[]`
  - `holidayDays(holidays: Holiday[]): BuiltInDay[]`
- `importance.ts`:
  - `defaultDayImportance(day: BuiltInDay): boolean`
  - `matchImportance(m: Match): boolean`
  - `resolveDayImportance(day: BuiltInDay, overrides: Record<string, boolean>): boolean`

Values to pin (spec 4.1 and 4.2):
- Well-known days, all with kind `wellKnown`:
  - `sevgililer-gunu`: 14 February, "Sevgililer Günü"
  - `anneler-gunu`: the 2nd Sunday of May, "Anneler Günü"
  - `babalar-gunu`: the 3rd Sunday of June, "Babalar Günü"
  - `ogretmenler-gunu`: 24 November, "Öğretmenler Günü"
  - `10-kasim`: 10 November, "Atatürk'ü Anma Günü"
- Default importance:
  - Important: every `holiday` day except the `*-arifesi` keys; `sevgililer-gunu`; `anneler-gunu`; `babalar-gunu`.
  - Normal: `ogretmenler-gunu`, `10-kasim` and the arife days.
  - Matches are important when the competition is not `super-lig`, or when `opponentKey !== null`.

- [ ] **Step 1: Write the failing tests:**
```ts
expect(wellKnownDays(2027).find(d => d.key === 'anneler-gunu')!.date).toBe('2027-05-09');
expect(wellKnownDays(2027).find(d => d.key === 'babalar-gunu')!.date).toBe('2027-06-20');
expect(holidayDays([{ key:'yilbasi', date:'2027-01-01', name:'Yılbaşı', kind:'public', tentative:false, halfDay:false }])[0]).toEqual({ key:'yilbasi', date:'2027-01-01', name:'Yılbaşı', kind:'holiday', halfDay:false });
// importance.test.ts
test('holiday important, arife normal, ogretmenler normal, anneler important')
test('override wins')                // resolveDayImportance(ogretmenler, { 'ogretmenler-gunu': true }) === true
test('match importance')             // super-lig no opponentKey → false; super-lig opponentKey 'fb' → true; europa-league → true; national → true
test('followedTeams')                // matches off → []; team 'gs' + nationalTeam → ['gs','tr']; team null + nationalTeam → ['tr']
```
- [ ] **Step 2: Run the tests to see them fail.** Run `npx jest src/domain`. Expected: FAIL.
- [ ] **Step 3: Implement the four files.**
- [ ] **Step 4: Run the tests to see them pass.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: add built-in days, team config and importance rules`.

---

### Task 6: App domain — occurrences

**Files:**
- Create: `src/domain/occurrences.ts`
- Test: `src/domain/__tests__/occurrences.test.ts`

**Interfaces:**
- Consumes: Task 5 types, `followedTeams`, `wellKnownDays`, `holidayDays`, `resolveDayImportance` and `matchImportance`; Task 1 date helpers.
- Produces:
  - `interface OccurrenceInput { userEvents: UserEvent[]; holidays: Holiday[]; matches: Match[]; overrides: Record<string, boolean>; settings: Settings }`
  - `buildOccurrences(input: OccurrenceInput, from: LocalDate, to: LocalDate): Occurrence[]`, with both ends inclusive and the result sorted by date, then time (null first)
  - `matchOccurrence(m: Match): Occurrence`: one match as an occurrence. `buildOccurrences` uses it, and so does the sync's change notification in Task 11.

Rules:
- `id` is `${kind}:${sourceId}:${date}`.
- **Birthdays:** title is the person's name. `age` is the occurrence year minus the birth year, or null. Birthdays always repeat yearly.
- **29 February:** in a non-leap year the occurrence is on 28 February.
- **Special days:** with `repeat: 'once'`, they appear only in `year`.
- **Matches:** only for `followedTeams(settings)`.
  - `date` is `toLocalDate(kickoff)`.
  - `time` is `localTime(kickoff)` when `timeConfirmed`, otherwise null.
  - `title` is `${homeTeam} – ${awayTeam}` (en dash).
  - `subtitle` is `competitionName`, followed by ` · ${stage}` when there is a stage.
  - `important` comes from `matchImportance`.
- **Built-in days:** from `holidayDays(input.holidays)` plus `wellKnownDays` for every year in the range.

- [ ] **Step 1: Write the failing tests:**
```ts
test('birthday with age')                        // Dec 18, 1999 in 2026-12-14..20 → date '2026-12-18', age 27, important true
test('feb 29 birthday')                          // in 2027 → '2027-02-28'; in 2028 → '2028-02-29'
test('yearly birthday across new year')          // range '2026-12-25'..'2027-01-10', birthday Jan 2 → '2027-01-02'
test('once special day only in its year')
test('match after local midnight lands on the next day') // kickoff '2026-12-31T21:30:00.000Z' → date '2027-01-01', time '00:30'
test('unconfirmed kickoff has no time')
test('only followed teams')                      // settings team 'fb'; a 'gs' match → excluded; matchesEnabled false → no matches
test('importance override applies to built-in days')
test('sorted by date then time')
```
- [ ] **Step 2: Run the tests to see them fail.** Run `npx jest src/domain/__tests__/occurrences.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `buildOccurrences`.**
- [ ] **Step 4: Run the tests to see them pass.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: expand events, holidays and matches into calendar occurrences`.

---

### Task 7: App domain — home sections and ordering

**Files:**
- Create: `src/domain/home.ts`
- Test: `src/domain/__tests__/home.test.ts`

**Interfaces:**
- Consumes: `Occurrence` and the date helpers.
- Produces:
  - `compareOccurrences(a: Occurrence, b: Occurrence): number`: important first, then date, then time with null first, then title.
  - `interface HomeSections { today: Occurrence[]; nextMatch: Occurrence | null; thisWeek: Occurrence[]; upcomingImportant: Occurrence[] }`
  - `buildHomeSections(occurrences: Occurrence[], now: Date): HomeSections`
  - `UPCOMING_DAYS = 30`

Rules (spec 3.2):
- `today` is today's occurrences.
- `nextMatch` is the earliest match whose status is live, or scheduled with a kick-off later than `now`. It is removed from every other section.
- `thisWeek` runs from tomorrow to Sunday of this week.
- `today` and `thisWeek` are sorted with `compareOccurrences`.
- `upcomingImportant` holds only important events after Sunday and up to today + 30 days, sorted by date.

- [ ] **Step 1: Write the failing tests.** Use `now = new Date('2026-12-16T07:00:00Z')`, which is a Wednesday:
```ts
test('today: important first then time')
test('nextMatch is earliest upcoming and not repeated')   // finished match skipped; next match absent from thisWeek
test('thisWeek is tomorrow through sunday')                // 2026-12-17..2026-12-20 only
test('upcoming important is after this week, within 30 days, important only')  // ≤ 2027-01-15
test('upcoming important crosses new year')                // Yılbaşı 2027-01-01 included
test('sunday has empty thisWeek')                          // now 2026-12-20T07:00:00Z
```
- [ ] **Step 2: Run the tests to see them fail.** Expected: FAIL.
- [ ] **Step 3: Implement `home.ts`.**
- [ ] **Step 4: Run the tests to see them pass.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: build home screen sections ordered by importance`.

---

### Task 8: App domain — notification plan

**Files:**
- Create: `src/domain/notificationPlan.ts`
- Test: `src/domain/__tests__/notificationPlan.test.ts`

**Interfaces:**
- Consumes: `Occurrence`, `Settings`, `PlannedNotification`, `FixtureChange`, `atLocalTime`, `genitive` and `formatShortDate`.
- Produces:
  - `NOTIFICATION_LIMIT = 60`, `NOTIFICATION_WINDOW_DAYS = 60`
  - `planNotifications(occurrences: Occurrence[], settings: Settings, now: Date): PlannedNotification[]`
  - `matchChangeNotification(change: FixtureChange, occurrence: Occurrence): PlannedNotification`

Exact copy and times (spec 4.3):

| Case | id suffix | time | title | body |
|---|---|---|---|---|
| Birthday, eve | `:eve` | day before, 20:00 | `Yarın doğum günü` | `Yarın ${genitive(title)} doğum günü.` |
| Birthday, day | `:day` | 09:00 | `Bugün doğum günü` | `Bugün ${genitive(title)} doğum günü.`, plus ` ${age} yaşına giriyor.` when there is an age |
| Other all-day | `:day` | 09:00 | `title` | `Bugün` |
| Match | `:kickoff` | kick-off − 60 min, only when `time !== null` and status is scheduled | `title` | `1 saat sonra başlıyor · ${competitionName}` |
| Time changed | `:changed` | right away | `Maç saati değişti` | `${title}: ${formatShortDate} ${time}` |

Rules:
- Only `important` occurrences get notifications.
- Each kind has its own switch:
  - `birthday` → `notifyBirthdays`
  - `special` → `notifySpecialDays`
  - `holiday` and `wellKnown` → `notifyHolidays`
  - `match` → `notifyMatches`
- With `notificationsEnabled` false, nothing is planned.
- Triggers earlier than `now` are dropped.
- The result is sorted by date and cut to the first 60.

- [ ] **Step 1: Write the failing tests.** Use `now = 2026-12-16T07:00:00Z`:
```ts
test('birthday gets eve and day reminders')    // dates 2026-12-17T17:00:00.000Z and 2026-12-18T06:00:00.000Z; bodies "Yarın Ayşe'nin doğum günü." / "Bugün Ayşe'nin doğum günü. 27 yaşına giriyor."
test('normal events get nothing')
test('confirmed match reminder one hour before')  // kickoff 2026-12-19T16:00:00.000Z → 2026-12-19T15:00:00.000Z
test('unconfirmed kickoff gets no reminder')
test('past triggers dropped')                    // today's 09:00 reminder at now=10:00 → absent
test('master and per-kind switches')
test('capped at 60, earliest first')
test('match change copy')                        // title 'Maç saati değişti', body 'Galatasaray – Alanyaspor: 19 Aralık Cumartesi 20:00'
```
- [ ] **Step 2: Run the tests to see them fail.** Expected: FAIL.
- [ ] **Step 3: Implement `notificationPlan.ts`.**
- [ ] **Step 4: Run the tests to see them pass.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: plan local notifications for important events`.

---

### Task 9: App domain — fixture changes

**Files:**
- Create: `src/domain/fixtureDiff.ts`
- Test: `src/domain/__tests__/fixtureDiff.test.ts`

**Interfaces:**
- Consumes: `Match` and `FixtureChange`.
- Produces:
  - `diffFixtures(previous: Match[], next: Match[], now: Date): FixtureChange[]`
  - `BADGE_DAYS = 3`, `isBadgeActive(changedAt: string, now: Date): boolean`
  - `badgeLabel(kind: FixtureChangeKind): string`: `timeChanged` gives "Saat değişti" and `timeConfirmed` gives "Saat belli oldu".

Rules:
- Only matches that are in both lists and whose new kick-off is later than `now` count.
- `timeConfirmed` going from false to true gives `timeConfirmed`, even if the kick-off also changed.
- Otherwise, a different `kickoff` gives `timeChanged`.
- Only `timeChanged` triggers the change notification (Task 11). `timeConfirmed` only shows a badge, and the normal kick-off reminder covers it.

- [ ] **Step 1: Write the failing tests:**
```ts
test('changed kickoff')        // → [{ matchId:'1', kind:'timeChanged', previousKickoff, kickoff }]
test('confirmed time')         // timeConfirmed false→true with a new kickoff → kind 'timeConfirmed'
test('new and past matches ignored')
test('badge lasts three days') // isBadgeActive at +2 days true, at +4 days false
```
- [ ] **Step 2: Run the tests to see them fail.** Expected: FAIL.
- [ ] **Step 3: Implement `fixtureDiff.ts`.**
- [ ] **Step 4: Run the tests to see them pass.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: detect fixture time changes`.

---

### Task 10: App data — SQLite schema and repositories

**Files:**
- Create: `src/data/db.ts`, `src/data/settingsRepo.ts`, `src/data/userEventsRepo.ts`, `src/data/matchesRepo.ts`, `src/data/holidaysRepo.ts`, `src/data/overridesRepo.ts`
- Test: `src/data/__tests__/rows.test.ts`

**Interfaces:**
- Consumes: `SQLiteDatabase` from `expo-sqlite`, plus the domain types.
- Produces:
  - `DB_NAME = 'takvim.db'`, `migrateDb(db: SQLiteDatabase): Promise<void>`
  - `getSettings(db): Promise<Settings>` (`DEFAULT_SETTINGS` merged with the stored values), `saveSettings(db, patch: Partial<Settings>): Promise<Settings>`
  - `listUserEvents(db): Promise<UserEvent[]>`, `getUserEvent(db, id): Promise<UserEvent | null>`, `upsertUserEvent(db, e: UserEvent): Promise<void>`, `deleteUserEvent(db, id): Promise<void>`
  - `getMatches(db, teams: TeamKey[]): Promise<Match[]>`, `getChangeBadges(db): Promise<Record<string, { kind: FixtureChangeKind; changedAt: string }>>`
  - `replaceTeamMatches(db, team: TeamKey, matches: Match[], changes: FixtureChange[], now: Date): Promise<void>`: one transaction, which keeps existing badges that are still active
  - `deleteMatchesExcept(db, teams: TeamKey[]): Promise<void>`
  - `getHolidays(db, years: number[]): Promise<Holiday[]>`, `getHolidaysFetchedAt(db, year): Promise<string | null>`, `saveHolidays(db, doc: HolidaysDocument, fetchedAt: Date): Promise<void>`
  - `getOverrides(db): Promise<Record<string, boolean>>`, `setOverride(db, key: string, important: boolean): Promise<void>`
  - `getLastSync(db): Promise<string | null>`, `setLastSync(db, at: Date): Promise<void>`
  - Pure row mappers `userEventToRow` and `rowToUserEvent`

Schema, migration version 1, applied with `PRAGMA user_version` as in the SDK 58 `sqlite.md` example:
```sql
CREATE TABLE user_events (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, month INTEGER NOT NULL, day INTEGER NOT NULL, year INTEGER, repeat TEXT NOT NULL, important INTEGER NOT NULL, note TEXT);
CREATE TABLE matches (team TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, change_kind TEXT, changed_at TEXT, PRIMARY KEY (team, id));
CREATE TABLE holidays (year INTEGER PRIMARY KEY, data TEXT NOT NULL, fetched_at TEXT NOT NULL);
CREATE TABLE importance_overrides (key TEXT PRIMARY KEY, important INTEGER NOT NULL);
CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL); -- 'settings' (JSON), 'lastSync' (ISO)
```

- [ ] **Step 1: Write the failing test.** `rows.test.ts` checks that `rowToUserEvent(userEventToRow(e))` equals `e`, for a birthday without a year and for a one-time special day with a note.
- [ ] **Step 2: Run the test to see it fail.** Expected: FAIL.
- [ ] **Step 3: Implement `db.ts` and the repositories.** Use `runAsync`, `getAllAsync`, `getFirstAsync` and `withTransactionAsync`.
- [ ] **Step 4: Run the tests and the typecheck.** Run `npx jest src/data` and `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: add SQLite schema and repositories`.

---

### Task 11: App services — API client and sync

**Files:**
- Create: `src/services/api.ts`, `src/services/sync.ts`
- Test: `src/services/__tests__/sync.test.ts`

**Interfaces:**
- Consumes: `diffFixtures` (Task 9), `matchImportance` (Task 5), `matchOccurrence` (Task 6) and `matchChangeNotification` (Task 8).
- Produces:
  - `api.ts`:
    - `API_URL = process.env.EXPO_PUBLIC_API_URL`, written with dot notation so Expo inlines it
    - `fetchFixtures(team: TeamKey): Promise<FixturesDocument>`, `fetchHolidays(year: number): Promise<HolidaysDocument>`
    - Both throw on a non-2xx status and time out after 15 seconds.
  - `sync.ts`:
```ts
export interface SyncStore {
  getSettings(): Promise<Settings>; getMatches(teams: TeamKey[]): Promise<Match[]>;
  replaceTeamMatches(team: TeamKey, matches: Match[], changes: FixtureChange[], now: Date): Promise<void>;
  deleteMatchesExcept(teams: TeamKey[]): Promise<void>;
  getHolidaysFetchedAt(year: number): Promise<string | null>; saveHolidays(doc: HolidaysDocument, fetchedAt: Date): Promise<void>;
  setLastSync(at: Date): Promise<void>;
}
export interface SyncDeps { store: SyncStore; api: { fetchFixtures: typeof fetchFixtures; fetchHolidays: typeof fetchHolidays }; notifyNow(n: PlannedNotification): Promise<void>; reschedule(): Promise<void> }
export interface SyncResult { failedTeams: TeamKey[]; holidaysFailed: boolean }
export function syncAll(deps: SyncDeps, now: Date): Promise<SyncResult>;
export const FOREGROUND_SYNC_MS = 60 * 60 * 1000;
export function shouldSyncOnForeground(lastSync: string | null, now: Date): boolean;
```

Order inside `syncAll`:
1. Read the settings and work out the followed teams.
2. Run `deleteMatchesExcept(teams)`.
3. For each team, fetch its fixtures:
   - Diff them against the stored matches, then call `replaceTeamMatches`.
   - Send one notification for each `timeChanged` match that is important, kicks off within the next 7 days, and is allowed by `notificationsEnabled` and `notifyMatches`.
   - On failure, add the team to `failedTeams` and leave its data untouched.
4. Fetch holidays for the current and the next year, but only when stored data is missing or older than 24 hours.
5. Call `setLastSync(now)` when no team failed.
6. Always call `reschedule()`.

- [ ] **Step 1: Write the failing tests**, with an in-memory fake `SyncStore` and a fake API:
```ts
test('first sync stores matches without notifications')
test('time change of an important match within 7 days notifies once')     // derby moved → notifyNow called once, title 'Maç saati değişti'
test('time change of a normal league match does not notify')
test('api failure keeps cached matches')                                   // failedTeams ['gs']; stored matches unchanged; setLastSync not called
test('switching team deletes old team matches')                            // settings team 'fb' → gs matches gone
test('matches off deletes all matches and fetches nothing')
test('holidays refreshed at most daily')
test('reschedule always called')
test('shouldSyncOnForeground')                                             // null → true; 59 min → false; 61 min → true
```
- [ ] **Step 2: Run the tests to see them fail.** Expected: FAIL.
- [ ] **Step 3: Implement `api.ts` and `sync.ts`.**
- [ ] **Step 4: Run the tests to see them pass.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: sync fixtures and holidays with change detection`.

---

### Task 12: App services — notifications, background sync, data provider

**Files:**
- Create: `src/services/notifications.ts`, `src/services/syncRunner.ts`, `src/services/backgroundSync.ts`, `src/state/AppDataProvider.tsx`
- Test: `src/services/__tests__/notifications.test.ts`

**Interfaces:**
- Consumes: `planNotifications`, `buildOccurrences`, `syncAll`, `shouldSyncOnForeground` and all repositories.
- Produces:
  - `notifications.ts`:
    - `IMPORTANT_CHANNEL_ID = 'important'`
    - `configureNotifications(): Promise<void>`: sets the handler (`shouldShowBanner`, `shouldShowList` and `shouldPlaySound` all true) and creates the Android channel, named "Önemli etkinlikler"
    - `requestNotificationPermission(): Promise<boolean>`
    - `applyNotificationPlan(plan: PlannedNotification[]): Promise<void>`: `cancelAllScheduledNotificationsAsync`, then one `scheduleNotificationAsync` per item, with `identifier: id` and a trigger of `{ type: SchedulableTriggerInputTypes.DATE, date, channelId }`
    - `showNow(n: PlannedNotification): Promise<void>`: trigger null
    - All four do nothing when `Platform.OS === 'web'`.
  - `syncRunner.ts`:
    - `createSyncDeps(db: SQLiteDatabase): SyncDeps`
    - `rescheduleFromDb(db, now: Date): Promise<void>`: builds the occurrences for today through today + 60 days, then plans and applies the notifications.
    - `runSync(db, now: Date): Promise<SyncResult>`
  - `backgroundSync.ts`:
    - `BACKGROUND_SYNC_TASK = 'takvim-background-sync'`
    - `TaskManager.defineTask` at module scope opens `DB_NAME`, migrates it and calls `runSync`.
    - `registerBackgroundSync()` uses `minimumInterval: 120`.
  - `AppDataProvider.tsx`:
    - `useAppData(): { settings; updateSettings(patch): Promise<void>; occurrencesBetween(from, to): Occurrence[]; badges; lastSync: string | null; syncing: boolean; refresh(): Promise<void>; saveEvent(e: UserEvent): Promise<void>; removeEvent(id: string): Promise<void>; setDayImportance(key: string, important: boolean): Promise<void> }`
    - It loads everything from SQLite through the `SQLiteProvider` context.
    - It syncs on mount, and on the `AppState` change to `active` when `shouldSyncOnForeground` allows it.
    - After every write it reloads and calls `rescheduleFromDb`.
    - Changing `team`, `nationalTeam` or `matchesEnabled` runs a sync right away.

- [ ] **Step 1: Write the failing tests** in `notifications.test.ts`, with `jest.mock('expo-notifications')`:
```ts
test('applyNotificationPlan cancels then schedules each item with a date trigger on the important channel')
```
- [ ] **Step 2: Run the test to see it fail.** Expected: FAIL.
- [ ] **Step 3: Implement the four files.** Read the SDK 58 docs for `notifications.md`, `background-task.md` and `task-manager.md` first.
- [ ] **Step 4: Run all checks.** Run `npx jest`, `npx expo lint` and `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: wire notifications, background sync and app data provider`.

---

### Task 13: UI — root layout, theme and onboarding

**Files:**
- Create: `src/theme/colors.ts`, `src/components/TeamPicker.tsx`, `src/app/onboarding.tsx`, `.claude/launch.json`
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Consumes: `useAppData`, `CLUBS`, `NATIONAL_COLORS`, `requestNotificationPermission` and `registerBackgroundSync`.
- Produces:
  - `KIND_COLORS: Record<OccurrenceKind, string>`: birthday `#E0567D`, match `#F4B400`, holiday and wellKnown `#3F9B56`, special `#6C63FF`
  - `accentFor(settings: Settings): string`: the club's first colour, or neutral `#1D1D1F` in light mode and `#F2F2F7` in dark mode
  - `useThemeColors()` for light and dark mode
  - `<TeamPicker value={ClubKey | null} onChange={(v) => void} allowNone noneLabel={string} />`

Behaviour:
- `_layout.tsx` wraps a `Stack` in `SQLiteProvider` (`databaseName={DB_NAME}`, `onInit={migrateDb}`) and `AppDataProvider`. It imports `backgroundSync` at module scope.
- While `settings.onboardingDone` is false, it redirects to `/onboarding`.
- **Onboarding** has 4 steps (spec 3.1):
  1. Welcome.
  2. "Hangi takımı tutuyorsun?": the four clubs and "Kulüp maçı istemiyorum".
  3. "Türkiye milli takımının maçları da görünsün mü?" (Evet / Hayır).
  4. The notification explanation, "Sadece önemli etkinlikler için bildirim gönderiyoruz.", followed by the system prompt.
- Finishing onboarding saves `{ team, nationalTeam, matchesEnabled: team !== null || nationalTeam, onboardingDone: true }`, registers the background sync and replaces the route with `/`.
- `.claude/launch.json` defines `web` (`npx expo start --web --port 8081`) and `worker` (`npx wrangler dev` in `server/`, port 8787).

- [ ] **Step 1: Implement the files.**
- [ ] **Step 2: Verify in the browser.** Start `worker` and `web` with preview_start. A fresh browser profile lands on onboarding. Picking Galatasaray, then Evet, then finishing shows `/`, and after a reload onboarding does not appear again. Read the console for errors.
- [ ] **Step 3: Run the checks.** Run lint, typecheck and jest. Expected: PASS.
- [ ] **Step 4: Commit.** Message: `feat: add theme, root layout and onboarding`.

---

### Task 14: UI — home screen

**Files:**
- Create: `src/components/WeekStrip.tsx`, `src/components/EventCard.tsx`, `src/components/NextMatchCard.tsx`, `src/components/Section.tsx`, `src/components/KindDot.tsx`
- Modify: `src/app/index.tsx`

**Interfaces:**
- Consumes: `buildHomeSections`, `useAppData`, `KIND_COLORS`, `accentFor`, `countdownLabel`, `formatLongDate`, `isBadgeActive` and `badgeLabel`.
- Produces:
  - `<WeekStrip weekOf={LocalDate} today={LocalDate} kindsByDate={Record<LocalDate, OccurrenceKind[]>} onPressDay={(d) => void} />`
  - `<EventCard occurrence={Occurrence} today={LocalDate} badge={string | null} onPress />`
  - `<NextMatchCard occurrence={Occurrence} today={LocalDate} colors={[string, string]} badge={string | null} />`

Layout (spec 3.2, mockup `docs/superpowers/mockups/ana-ekran-v2.html`, screen 1):
- **Header:** `formatLongDate(today)`, the title "Bugün" and a "Takvim" button that opens `/calendar`.
- **Week strip:** tapping a day opens `/calendar?day=YYYY-MM-DD`.
- **Today:** the today section, or the line "Bugün bir şey yok".
- **"Sıradaki maç":** shown only when there is a `nextMatch`.
  - It shows the competition, the teams, `formatShortDate`, and the time or "Saat belli değil".
  - It says "İç saha" or "Deplasman", and shows the countdown "N gün kaldı", "Yarın" or "Bugün HH:mm".
  - Its colours come from `CLUBS[team].colors`, or `NATIONAL_COLORS` for `tr`.
- **"Bu hafta"** and **"Yaklaşan önemli"** are hidden when empty.
- A "+" button opens `/events/new`.
- Pull-to-refresh calls `refresh()`.
- The line "Son güncelleme: {formatShortDate} {HH:mm}" appears when `lastSync` is older than 24 hours.

- [ ] **Step 1: Implement the components and the screen.**
- [ ] **Step 2: Verify in the browser.** With Galatasaray followed, the next-match card shows the next real Süper Lig match in red and yellow. Add a birthday for tomorrow through `/events/new` once Task 16 exists; until then, insert it in the console with `upsertUserEvent`. Then check that it appears under "Bu hafta". Take a screenshot.
- [ ] **Step 3: Run the checks, then commit.** Message: `feat: add home screen with week strip and next match`.

---

### Task 15: UI — month calendar

**Files:**
- Create: `src/components/MonthGrid.tsx`
- Modify: `src/app/calendar.tsx`

**Interfaces:**
- Consumes: `monthGrid`, `occurrencesBetween`, `compareOccurrences`, `EventCard` and `KindDot`.
- Produces: `<MonthGrid year month today selected kindsByDate onSelect />`

Behaviour (spec 3.3, mockup screen 2):
- The `day` search param picks the starting month and selected day. Without it, today is used.
- The "‹" and "›" arrows and a horizontal swipe change the month. A "Bugün" button jumps back.
- Past days are dimmed, and each day shows dots by kind with a legend below the grid.
- The selected day's events are listed under the grid, sorted with `compareOccurrences`. Finished matches show the score as "Galatasaray 2 – 2 Çorum FK".
- Tapping an event opens its detail route.

- [ ] **Step 1: Implement the grid and the screen.**
- [ ] **Step 2: Verify in the browser.** Open it from the home screen's "Takvim" button. Move to January 2027: Yılbaşı shows on the 1st, with a green dot. Tapping a match day lists the match.
- [ ] **Step 3: Run the checks, then commit.** Message: `feat: add month calendar`.

---

### Task 16: UI — event screens

**Files:**
- Create: `src/app/events/new.tsx`, `src/app/events/[id].tsx`, `src/app/matches/[id].tsx`, `src/app/days/[key].tsx`, `src/components/EventForm.tsx`

**Interfaces:**
- Consumes: `saveEvent`, `removeEvent`, `setDayImportance`, `getUserEvent`, `badgeLabel` and `randomUUID` from `expo-crypto`.
- Produces: `<EventForm initial={UserEvent | null} onSubmit={(e: UserEvent) => Promise<void>} />`

Behaviour (spec 3.4):
- **New event:** choose "Doğum günü" or "Özel gün".
  - Birthday fields: name, day and month, and an optional birth year.
  - Special day fields: title, date, "Her yıl" or "Bir kez", note, and the "Önemli" switch. The switch defaults to on (spec 4.2).
  - Invalid dates are blocked, for example 31 April, or 29 February with a non-leap birth year.
- **`events/[id]`:** the detail view, with "Düzenle" (the same form) and "Sil" (confirm with "Silinsin mi?").
- **`matches/[id]`:** read-only. Shows the competition, stage, teams, date, time or "Saat belli değil", venue, score and change badge.
- **`days/[key]`:** read-only. Shows the name, dates this year and "Yarım gün" for arife. It has an "Önemli" switch that calls `setDayImportance(key, …)` and applies to that day in every year.

- [ ] **Step 1: Implement the form and the screens.**
- [ ] **Step 2: Verify in the browser.**
  - Add a birthday with a birth year; its card shows "N yaşına giriyor".
  - Edit it, then delete it.
  - Mark Öğretmenler Günü as important: it appears under "Yaklaşan önemli" when it is within 30 days. Otherwise, check that the switch value persists after a reload.
- [ ] **Step 3: Run the checks, then commit.** Message: `feat: add event, match and day screens`.

---

### Task 17: UI — settings

**Files:**
- Create: `src/app/settings/index.tsx`, `src/app/settings/matches.tsx`, `src/app/settings/notifications.tsx`, `src/app/settings/about.tsx`
- Modify: `src/app/index.tsx` (adds a settings entry in the header)

**Behaviour (spec 3.5, mockup screen 3):**
- **Maçlar:**
  - The "Maçları takvimde göster" switch.
  - The `TeamPicker` with "Takım yok".
  - The "Türkiye milli takımı" switch, with the line "Elemeler, Uluslar Ligi, turnuvalar".
  - The note "Süper Lig ve Avrupa kupası maçları gösterilir."
  - When the master switch is off, the picker and the national team switch are disabled but keep their values.
- **Bildirimler:**
  - A master switch, plus the four per-kind switches: "Doğum günleri", "Özel günler", "Tatiller ve bayramlar" and "Maçlar".
  - Turning the master switch on asks for permission when it is not granted yet.
- **Hakkında:**
  - The line "Maç verileri: ESPN · Tatil verileri: Nager.Date", with links.
  - The app version from `expo-constants`.

- [ ] **Step 1: Implement the screens.**
- [ ] **Step 2: Verify in the browser.**
  - Switching the team to Fenerbahçe: the next-match card turns navy and yellow and shows a Fenerbahçe match.
  - Turning matches off: no match card on the home screen and no match dots in the calendar.
  - Choosing "Takım yok" with the national team on: the card shows a Turkey match in red and white.
- [ ] **Step 3: Run the checks, then commit.** Message: `feat: add settings screens`.

---

### Task 18: Release — deploy the Worker and build the apps (with the owner)

This task has steps only the owner can do: signing in, accepting terms and paying Apple. Stop at each of them and ask the owner.

- [ ] **Step 1: Owner — create the Cloudflare account.** The owner creates a free Cloudflare account and runs `npx wrangler login` in `server/`.
- [ ] **Step 2: Deploy the Worker.**
  - Run `npx wrangler kv namespace create DATA` and put the returned id into `wrangler.jsonc`.
  - Run `npx wrangler deploy`.
  - Trigger the first refresh: wait for the cron, or call `/v1/fixtures/gs`, which refreshes inline.
  - Check `curl https://<worker>.workers.dev/v1/fixtures/gs`.
- [ ] **Step 3: Owner — choose the app identifiers.** The owner chooses the Android `package` and the iOS `bundleIdentifier`; write them into `app.json`.
- [ ] **Step 4: Configure the EAS builds.**
  - Run `npx eas-cli@latest init`.
  - Add `eas.json` profiles:
    - `development`: development client, internal distribution;
    - `preview`: internal distribution; Android `buildType: "apk"`;
    - `production`.
  - Set `EXPO_PUBLIC_API_URL` to the Worker URL for the `preview` and `production` environments with `npx eas-cli@latest env:create`.
- [ ] **Step 5: Android.** Run `npx eas-cli@latest build -p android --profile preview` and install the APK on the owner's phone. Then check on a real device:
  - onboarding;
  - the home screen with real fixtures;
  - a test birthday for tomorrow schedules the 20:00 reminder: list it with `getAllScheduledNotificationsAsync` in a dev build, or wait for it.
- [ ] **Step 6: Owner — set up Apple.** The owner joins the Apple Developer Program.
- [ ] **Step 7: iPhone.** Run `npx eas-cli@latest build -p ios --profile production`, then `npx eas-cli@latest submit -p ios` to TestFlight. The owner invites friends in App Store Connect.
- [ ] **Step 8: Commit.** Message: `chore: add EAS build profiles and production API URL`. Push to GitHub only when the owner asks. The repository is then public, with a description and 5–8 topics, per the owner's global rules.
