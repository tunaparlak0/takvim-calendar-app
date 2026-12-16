# Takvim

A personal calendar app for Android and iPhone that keeps the days that matter in one place:

- friends' birthdays and your own special days;
- Turkish public holidays, religious holidays (with their *arife*) and well-known days such as Anneler Günü;
- the fixtures of one football team (Galatasaray, Fenerbahçe, Beşiktaş or Trabzonspor) in the Süper Lig and the three UEFA club competitions, plus the Turkey national team.

Fixtures update on their own when kick-off times are set or moved. Notifications go out only for important events. The app's interface is in Turkish.

## Features

- **Home screen ("Bugün"):**
  - a week strip;
  - today's events;
  - the next match in the team's colours, with a countdown;
  - the rest of this week;
  - important events in the next 30 days.

  Events are ordered by importance.
- **Month calendar:** browse month by month. Coloured dots mark birthdays, special days, holidays and matches. Finished matches show their score.
- **Birthdays and special days:**
  - add, edit and delete them;
  - give an optional birth year to show the age;
  - make a special day yearly or one-time;
  - mark an event important or not.
- **Matches are optional:**
  - pick one club, the national team, both, or nothing;
  - matches that are off never appear on any screen or in notifications.
- **Unconfirmed kick-offs** show "Saat belli değil" until the time is confirmed. A moved match gets a "Saat değişti" badge.
- **Local notifications** for important events only:
  - birthdays: the evening before and that morning;
  - holidays: the first morning;
  - derbies, European and national team matches: one hour before kick-off.
- **Works offline** with the last synced data.

## How it is built

| Part | What it does | Stack |
|---|---|---|
| App (repository root) | Screens, local storage, notifications, background sync | Expo SDK 58, Expo Router, TypeScript, `expo-sqlite`, `expo-notifications`, `expo-background-task` |
| Worker ([`server/`](server/)) | Collects fixtures every 2 hours, serves fixtures and holidays as JSON | Cloudflare Workers, KV, Cron Triggers |
| Contract ([`shared/contract.ts`](shared/contract.ts)) | The data types both sides exchange | TypeScript |

Inside the app:

- `src/domain/` holds all calendar logic as pure, unit-tested functions: dates, importance, occurrences, home sections, notification planning, fixture changes.
- `src/data/` is the SQLite schema and repositories.
- `src/services/` holds the side effects: API client, sync, notifications, background task.
- `src/app/` holds the routes.

The design document and the implementation plan are in [`docs/superpowers/`](docs/superpowers/).

## Getting started

Requirements: a current Node.js LTS release and npm.

```bash
npm install
cp .env.example .env.local     # points the app at the local Worker (http://localhost:8787)
npm start                      # Expo dev server; press w for the web preview
```

Start the Worker in a second terminal:

```bash
cd server
npm install
npx wrangler dev               # http://localhost:8787
```

Calendar data, holidays and fixtures work in the web preview and in Expo Go. Notifications and background sync need a development build on a phone: `npx eas-cli@latest build --profile development`.

## Tests and checks

```bash
npm test                       # app unit tests (Jest, run in the Europe/Istanbul time zone)
npx expo lint
npx tsc --noEmit
cd server && npx vitest run    # Worker tests (runs inside the Workers runtime)
```

## Status

Version 1 is feature-complete in code. Deploying the Worker to Cloudflare and building the Android and iOS apps with EAS are the remaining steps.

## Data sources

- **Fixtures and results:** ESPN's public site API (`site.api.espn.com`). It is not an official, documented API. All ESPN-specific code lives in the Worker, so a change on ESPN's side is fixed in one place.
- **Turkish public holidays:** [Nager.Date](https://date.nager.at).

The app fetches this data at run time. None of it is included in the repository, and it stays under the terms of its publishers.

## License

All rights reserved: the source code is public for viewing only, and you may not use, copy, modify or distribute it without written permission. The Expo template code and the third-party data stay under their own terms; see [LICENSE](LICENSE).
