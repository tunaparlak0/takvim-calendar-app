# Takvim

A personal calendar app for Android and iPhone. It shows friends' birthdays, your own special days, Turkish public and religious holidays, and the fixtures of one football team (Galatasaray, Fenerbahçe, Beşiktaş or Trabzonspor) plus the Turkey national team. Fixtures stay up to date on their own, and notifications go out only for important events.

The app UI is in Turkish.

## How it is built

- **App:** Expo (SDK 58) with Expo Router and TypeScript. User data stays on the device in SQLite.
- **Server:** a small Cloudflare Worker in [`server/`](server/). Every 2 hours it collects fixtures and serves them, together with holidays, as JSON.
- **Shared contract:** [`shared/contract.ts`](shared/contract.ts) defines the data both sides exchange.

The design and the implementation plan are in [`docs/superpowers/`](docs/superpowers/).

## Running it

```bash
npm install
cp .env.example .env.local     # points the app at the local Worker
npm start                      # Expo dev server
npm test                       # unit tests
```

For the Worker:

```bash
cd server
npm install
npx wrangler dev               # http://localhost:8787
npx vitest run                 # Worker tests
```

## Data sources

- Football fixtures and results: ESPN's public site API.
- Turkish public holidays: [Nager.Date](https://date.nager.at).

This data is fetched at run time and is not part of the repository.

## License

All rights reserved: the source code is public for viewing only, and you may not use, copy, modify or distribute it without written permission. Third-party data and the Expo template code stay under their own terms; see [LICENSE](LICENSE).
