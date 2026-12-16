# Takvim — design

Date: 2026-12-16
Status: draft, waiting for the owner's approval

A personal calendar app for Android and iOS. It shows the days that matter to the user: friends' birthdays, their own special days, public and religious holidays, and the matches of the football team they support. It is built with the same technologies as the owner's other app (`C:\projeler\mobil-uygulama`): Expo, Expo Router and TypeScript.

Notation: **(owner)** marks something the owner decided. **(my call)** marks a decision made while writing this document, which the owner can still change. Anything unmarked follows directly from an owner decision.

---

## 1. Intent

The owner wants to open one app in the morning and see at a glance what is happening today, what is coming this week, and when their team plays next. They do not want to miss a friend's birthday or a big match. They also do not want a noisy app that sends a notification for everything.

Match fixtures change often: kick-off times are set only a few weeks ahead, and European games move league games. The app must pick up these changes on its own, without the user doing anything.

### What success looks like
- On opening the app, the user sees today's events, this week's events and the next match without scrolling or tapping. **(owner)**
- When a match is moved or its time is confirmed, the app shows the new time the next time it syncs. The user never has to re-add or refresh anything by hand.
- The user gets a notification only for important events that are coming up soon. **(owner)**

---

## 2. Goals, non-goals, anti-goals

### Goals (version 1)
1. Home screen with a week strip, today's events, the next match, this week's events and upcoming important events. **(owner)**
2. A full calendar that can be browsed month by month, opened from a button on the home screen. **(owner)**
3. User-entered birthdays and special days.
4. Built-in Turkish public holidays, religious holidays and well-known special days.
5. The fixtures of ONE selected team: Galatasaray, Fenerbahçe, Beşiktaş or Trabzonspor. The user picks one, never several at once. **(owner)**
6. Turkey national team matches. **(owner)**
7. Matches are optional across the whole app. **(owner)**
8. The first launch asks whether the user wants matches, and which team. **(owner)**
9. Fixtures update automatically when the source changes them.
10. Local notifications for important events only. **(owner)**

### Non-goals (not in version 1)
- Turkish Cup (Ziraat Türkiye Kupası) matches. **(owner)** Kept out of the first phase, but the data model must make adding it later a small change.
- Teams other than the four above.
- Showing more than one club at a time. **(owner)**
- Live scores during a match. Final scores of finished matches are shown. **(my call)**
- Accounts, cloud backup or sync between devices. All user data stays on the phone. **(my call)**
- Importing birthdays from the phone's contacts. **(my call)** This is a likely version 2 feature.
- Writing to or reading from the phone's own calendar app (Google Calendar, Apple Calendar). **(my call)**
- Server-sent push notifications. All notifications in version 1 are local, scheduled by the app. **(my call)**
- Kandil nights. **(my call)** Their dates need a separate source. This is a likely version 2 feature.
- Home screen widgets, a web version, and any language other than Turkish in the UI. **(my call)**

### Anti-goals (failure even if it technically works)
- **Notification spam.** If the user starts muting the app, it has failed. Normal events never send a notification.
- **Showing a guessed time as if it were final.** When the source says a kick-off time is not confirmed yet, the app must say "Saat belli değil" instead of showing a placeholder time.
- **Matches appearing when the user turned them off.** With matches off, no match may appear anywhere: not on the home screen, not in the calendar and not in notifications.
- **An app that is empty without internet.** Everything already synced stays visible offline.
- **Club crests or trademarks.** Teams are shown by name and colours only, never by their logos.

---

## 3. Screens

The UI is in Turkish. The mockups made during brainstorming are the reference for layout, density and palette, not for pixel-exact styling. They are in `docs/superpowers/mockups/`:
- `ana-ekran.html` shows the three home screen options. The owner chose **A**.
- `ana-ekran-v2.html` shows the approved direction: the home screen with the week strip, the month view and the match settings.

### 3.1 First launch (onboarding) **(owner: ask about the team on first launch)**
1. A short welcome.
2. "Hangi takımı tutuyorsun?" Options: the four teams, or "Kulüp maçı istemiyorum".
3. "Türkiye milli takımının maçları da görünsün mü?" (yes/no). This question is always asked, whatever the answer to step 2. **(owner: a user can follow only the national team)**
4. A notification permission request. This step explains first that the app notifies only for important events, and then shows the system prompt. **(my call)**

When the user picks no team and says no to the national team, the app starts with matches off. All of these can be changed later in Settings.

### 3.2 Home screen ("Bugün") **(owner)**
From top to bottom:
1. **Header:** today's date and weekday, the title "Bugün", and a "Takvim" button that opens the full calendar.
2. **Week strip:** Monday to Sunday of the current week. Today is highlighted, and each day shows coloured dots for the kinds of events on it. Tapping a day opens the full calendar with that day selected. **(my call)**
3. **Today:** cards for today's events. When there is nothing today, this section shows a single quiet line ("Bugün bir şey yok") rather than disappearing. **(my call)**
4. **Next match ("Sıradaki maç"):** a large card in the selected team's colours, with the competition, both teams, the date, the kick-off time or "Saat belli değil", home or away, and a countdown ("3 gün kaldı"). It is hidden when matches are off. When the next match is a national team match, the card uses red and white. **(my call)**
5. **This week ("Bu hafta"):** events in the rest of the current week, after today.
6. **Upcoming important ("Yaklaşan önemli"):** important events after this week, up to 30 days ahead. **(my call: 30 days)**

**Ordering (owner: events are ordered by importance).** Inside "Today" and "This week", important events come first and then the rest, and each group is sorted by date and time. "Upcoming important" holds only important events, so it is sorted by date. **(my call on the exact rule)**

A "+" button adds a new event. **(my call)**

### 3.3 Full calendar ("Takvim") **(owner)**
- A month grid, Monday first. The user moves between months with arrows or a swipe. A button jumps back to today. **(my call)**
- Each day shows coloured dots by event kind: birthday, special day, holiday and match. A legend explains the colours.
- Tapping a day lists that day's events below the grid, ordered the same way as on the home screen.
- Past days are dimmed. Finished matches show their final score. **(my call)**

### 3.4 Event details and editing
- **Match:** competition, round or stage when the source gives one, both teams, date, kick-off time or "Saat belli değil", venue when known, and the score when finished. A "Saat değişti" badge appears when the time changed recently (see 5.4). Matches are read-only.
- **Birthday:** the person's name, the date, and their age when the birth year is known ("27 yaşına giriyor"). It can be edited or deleted.
- **Special day:** title, date, yearly or one-time, an optional note, and an importance toggle. It can be edited or deleted.
- **Holiday:** read-only, plus an importance toggle for that named day (see 4.2).

### 3.5 Settings
- **Maçlar:**
  - A master switch, "Maçları takvimde göster". **(owner: matches optional)**
  - The team choice: one of the four teams, or "Takım yok", as radio buttons. **(owner: one team at a time)**
  - The "Türkiye milli takımı" switch, which works on its own. So a user can follow only the national team, with "Takım yok" and the switch on. **(owner)**

  When the master switch is off, the team list and the national team switch are disabled but keep their values. Then no match data is shown or notified, and fixture sync stops. **(my call)** With only the national team followed, the app accent is neutral, and the next-match card uses red and white. **(my call)**
- **Bildirimler:** a master switch, plus one switch per kind: birthdays, special days, holidays, matches. **(my call)**
- **Hakkında:** the data sources, as the license section requires (see 7).

---

## 4. Events and importance

### 4.1 Event kinds
| Kind | Source | Repeats | Editable |
|---|---|---|---|
| Birthday | user | every year | yes |
| Special day | user | yearly or once | yes |
| Public holiday | backend (from Nager.Date) | per year | importance only |
| Religious holiday (Ramazan and Kurban Bayramı, and their arife) | backend (from Nager.Date) | per year | importance only |
| Well-known day (Sevgililer Günü, Anneler Günü, Babalar Günü, Öğretmenler Günü, 10 Kasım) | rules inside the app | every year | importance only |
| Club match | backend (from ESPN) | — | no |
| National team match | backend (from ESPN) | — | no |

Notes:
- Birthdays on 29 February are shown on 28 February in non-leap years. **(my call)**
- An arife is the day before the first day of Ramazan or Kurban Bayramı. It is derived from the holiday dates, not fetched. **(my call)**
- Religious holiday dates for future years are marked "tentative" by the source. The app shows them normally and replaces them when the backend data changes.

### 4.2 Importance
Every event is either **important** or **normal**. **(owner: ordering by importance; notifications only for important events)** **(my call: two levels, not a scale)**

| Kind | Default |
|---|---|
| Birthday | important |
| Special day (user) | important; the user can switch it off when adding the day |
| Public holiday | important |
| Religious holiday | important |
| Arife | normal |
| Sevgililer, Anneler and Babalar Günü | important |
| Öğretmenler Günü, 10 Kasım | normal |
| Club match | important when it is a European match or a derby against one of the other three big clubs; normal otherwise |
| National team match | important |

**(my call: all defaults in this table)** The user can change importance for their own events per event. For built-in days, they can change it per named day, and the setting applies every year. For example, marking Öğretmenler Günü important makes every Öğretmenler Günü important.

### 4.3 Notifications
- Only important events schedule notifications. **(owner)**
- Times **(my call)**:
  - Birthday: the evening before at 20:00 ("Yarın Ayşe'nin doğum günü") and on the day at 09:00.
  - Other all-day important events: on the day at 09:00.
  - Match: one hour before kick-off, and only when the kick-off time is confirmed.
- When an important match within the next 7 days changes time, a sync sends one local notification: "Maç saati değişti: …". **(my call)**
- Notifications are rescheduled after every sync and after every change to events or settings. The app keeps the number of scheduled notifications under the iOS limit of 64 by scheduling only the nearest ones (about the next 60 days). **(my call)**

---

## 5. Match data and automatic updates

### 5.1 Source
Fixture data comes from ESPN's public site API (`site.api.espn.com`). It is free and needs no key. On 2026-12-16 it returned:
- the whole remaining Süper Lig season for all four clubs;
- Champions League matches for Galatasaray and Fenerbahçe, Europa League matches for Beşiktaş, and Conference League matches for Trabzonspor;
- Turkey's 2027 EURO qualifiers, and past Nations League, World Cup and friendly matches.

It also says whether a kick-off time is final, through the `timeValid` field.

Other sources were tested and rejected:
- TheSportsDB's free tier gives only the next match per team and rate-limits quickly.
- football-data.org's free tier lacks the Süper Lig and national team competitions.

**Risk:** the ESPN API is not official or documented. It can change without notice, and its terms may not allow commercial use. In phase one the app is personal, used by the owner and their friends, and not commercial. All ESPN-specific code lives in one adapter inside the backend, so a change in the source means changing one place, not shipping a new app.

Known ESPN identifiers (verified on 2026-12-16):
- Teams: Galatasaray `432`, Fenerbahçe `436`, Beşiktaş `1895`, Trabzonspor `997`, Turkey `465`.
- Competition slugs: `tur.1` (Süper Lig), `uefa.champions`, `uefa.europa`, `uefa.europa.conf`, `uefa.euroq`, `uefa.nations`, `fifa.friendly`, `fifa.world`.
- Endpoint pattern: `/apis/site/v2/sports/soccer/{slug}/teams/{id}/schedule`. Add `?fixture=true` for upcoming matches; leave it off for finished ones.
- With the slug `all` (`/soccer/all/teams/{id}/schedule`), one call returns every competition the team plays in. That is two calls per team: upcoming and finished.
  - The response also contains competitions the app does not show, such as club friendlies and the Turkish Cup. The backend keeps only the allowed slugs.
  - Allowed for clubs: `tur.1`, `uefa.champions`, `uefa.europa`, `uefa.europa.conf`, and the qualifying rounds `uefa.champions_qual`, `uefa.europa_qual` and `uefa.europa.conf_qual`.
  - Allowed for Turkey: `uefa.euroq`, `uefa.nations`, `fifa.friendly`, `fifa.world`, `fifa.worldq.uefa` and `uefa.euro`.
  - All of these slugs were verified on 2026-12-16.
- A finished match's score is in `competitors[].score.value`. The other fields of that object point to ESPN's internal hosts and are ignored.

### 5.2 Backend **(my call)**
A small Cloudflare Worker on the free plan, with a cron trigger and Workers KV storage.
- **Cron, every 2 hours:** fetch the five teams' schedules with the `all` endpoint and normalise them into one match format (see 5.3). That is 10 requests a run, well under the free plan's limit of 50 outside requests per invocation. Write one JSON document per team to KV, with the time it was generated.
- `GET /v1/fixtures/{team}`, where team is `gs`, `fb`, `bjk`, `ts` or `tr`: returns that document. It covers the current season, both past and upcoming matches.
- `GET /v1/holidays/{year}`: Nager.Date's Turkish public holidays for that year, plus a small override file in the repository for corrections. Cached in KV for a day.
- If a fetch fails, the Worker keeps serving the last good document. Each document carries `generatedAt`, so the app can tell when the data is stale.

Why a backend even though ESPN needs no key:
- It is one place to fix when ESPN changes.
- It is polite to ESPN: one server makes the requests, not every phone.
- It keeps the app free of ESPN's data format.

**(owner: the backend is approved; the owner creates the free Cloudflare account, and the deployment is done together, step by step.)** Development runs the Worker locally with `wrangler dev`. The app reads the server address from its config, so a development build can point at the local Worker and a release build at the deployed one.

Team names are normalised to Turkish spelling in the backend, for example "Besiktas" to "Beşiktaş" and "Caykur Rizespor" to "Çaykur Rizespor". Countries get Turkish names, for example "Slovakia" to "Slovakya". The backend keeps a mapping table, and a name missing from the table is passed through unchanged.

### 5.3 Match format (what the app receives)
```
id               ESPN event id (stable key)
competition      super-lig | champions-league | europa-league | conference-league | national
competitionName  Turkish display name, e.g. "Şampiyonlar Ligi Elemeleri", "EURO Elemeleri"
stage            Turkish stage name when known (e.g. "Lig Aşaması"), else null
homeTeam, awayTeam   display names in Turkish ("Belli değil" for an undecided opponent)
isHome           whether the followed team plays at home
opponentKey      gs | fb | bjk | ts when the opponent is one of the other big clubs, else null (for derbies)
kickoff          ISO 8601 in UTC
timeConfirmed    boolean (ESPN timeValid)
status           scheduled | live | finished | postponed | cancelled
score            { home, away } when finished
venue            when available
```
The exact TypeScript contract is in the implementation plan, in `shared/contract.ts`.

### 5.4 Sync in the app
- The app fetches fixtures for the selected team, and for `tr` when the national team switch is on, in these cases:
  - on start;
  - on return to the foreground, when the last sync is more than 1 hour old;
  - on pull-to-refresh;
  - from a background task, which the OS runs when it chooses.
- New data replaces the stored copy. Before replacing, the app compares each upcoming match with the stored version:
  - If the kick-off time changed, or `timeConfirmed` went from false to true, the match gets a "Saat değişti" or "Saat belli oldu" badge for 3 days. **(my call)**
  - When the change is important (see 4.3), the app sends a local notification.
- Notifications are rescheduled after every sync.
- When the user changes team, the old team's matches are removed and the new team's are fetched at once.
- Offline, the app shows the stored data, plus a small "Son güncelleme: …" line when that data is older than a day.

---

## 6. Look and feel
- Light and dark mode follow the system.
- The base palette is calm and neutral, as in the mockups. The selected team's colours are used as the accent: on the next-match card, the selected day in the calendar and the team option in Settings. With matches off, the accent is neutral. **(my call)**
- Turkish dates and weekday names throughout. Weeks start on Monday.
- Event kinds have fixed colours and icons that are the same everywhere: birthday pink, match amber, holiday green, special day a fourth colour chosen by the builder.

---

## 7. Constraints
- **Free to run:** ESPN (no key), Nager.Date (free), and the Cloudflare Workers free plan. The one paid item is the Apple Developer membership that iPhone builds need, which the owner accepts.
- **Platforms and distribution (owner):**
  - Android and iPhone, both in version 1.
  - Phase one is personal: the owner and their friends install the app.
    - Android: EAS internal distribution builds.
    - iPhone: TestFlight **(my call over ad hoc builds, which need every friend's device registered)**.
  - The owner works on Windows, so every iOS build runs on EAS in the cloud.
  - A store release may come later. It is not part of version 1, but nothing in version 1 may block it. Before a store release: protect the Worker endpoints against abuse (rate limiting), write a privacy policy, and review the ESPN dependency again.
- **Stack:** Expo with Expo Router and TypeScript, the same as `mobil-uygulama`, which is on Expo SDK 58. Follow that project's `AGENTS.md` rules:
  - Install packages with `npx expo install`.
  - Routes live in `src/app/`.
  - Never hand-edit `ios/` or `android/`.
  - Read the docs for the installed SDK version before using any Expo API.
  - Run lint and typecheck before finishing a task.
- **Language:** the UI is in Turkish. Code, comments, commit messages and docs are in English.
- **Repository:** a new folder `C:\projeler\takvim-uygulamasi` with its own git repository **(my call: folder name)**. The backend lives in the same repository under `server/`. **(my call)**
- **License:** use the owner's "all rights reserved" text.
  - Keep the Expo template's MIT notice at the end of the license, as in `mobil-uygulama`.
  - Add a "Third-party data" section that names ESPN (fixtures) and Nager.Date (holidays). It must say their data is not included in the repository and remains under the terms of its original publishers.
  - Credit both sources in the README and on the in-app "Hakkında" screen.
- **Builds:** notifications and background tasks need a development build, not Expo Go.

---

## 8. Left to the builder
- Local storage. SQLite through `expo-sqlite` is the expected choice, but the schema is up to the builder.
- How state is managed and how screens are split into components.
- Exact visual styling, spacing and animations, within section 6.
- Choice of Expo modules for notifications and background tasks, from the versioned Expo docs.
- How the Worker is structured, tested and deployed.
- The order of work, as long as each step leaves a runnable app.
