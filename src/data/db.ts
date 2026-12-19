import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'takvim.db';
const DATABASE_VERSION = 2;

/** Creates or upgrades the schema, tracked with PRAGMA user_version. */
export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
PRAGMA journal_mode = 'wal';
CREATE TABLE IF NOT EXISTS user_events (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  month INTEGER NOT NULL,
  day INTEGER NOT NULL,
  year INTEGER,
  repeat TEXT NOT NULL,
  important INTEGER NOT NULL,
  note TEXT
);
CREATE TABLE IF NOT EXISTS matches (
  team TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  change_kind TEXT,
  changed_at TEXT,
  PRIMARY KEY (team, id)
);
CREATE TABLE IF NOT EXISTS holidays (
  year INTEGER PRIMARY KEY NOT NULL,
  data TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS importance_overrides (
  key TEXT PRIMARY KEY NOT NULL,
  important INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`);
    version = 1;
  }

  if (version === 1) {
    // Event types, times and per-event reminders. Old 'special' days become 'other';
    // important old events keep the reminders they used to get.
    // One transaction with the version bump, so a crash cannot leave half a migration.
    await db.execAsync(`
BEGIN;
ALTER TABLE user_events ADD COLUMN time TEXT;
ALTER TABLE user_events ADD COLUMN reminders TEXT NOT NULL DEFAULT '[]';
UPDATE user_events SET kind = 'other' WHERE kind = 'special';
UPDATE user_events SET reminders = '["day1","atTime"]' WHERE kind = 'birthday' AND important = 1;
UPDATE user_events SET reminders = '["atTime"]' WHERE kind = 'other' AND important = 1;
PRAGMA user_version = 2;
COMMIT;
`);
    version = 2;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

export async function getKv(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setKv(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
}

export async function getLastSync(db: SQLiteDatabase): Promise<string | null> {
  return getKv(db, 'lastSync');
}

export async function setLastSync(db: SQLiteDatabase, at: Date): Promise<void> {
  await setKv(db, 'lastSync', at.toISOString());
}
