import type { SQLiteDatabase } from 'expo-sqlite';

/** The user's importance choice per named built-in day, e.g. { 'ogretmenler-gunu': true }. */
export async function getOverrides(db: SQLiteDatabase): Promise<Record<string, boolean>> {
  const rows = await db.getAllAsync<{ key: string; important: number }>('SELECT * FROM importance_overrides');
  return Object.fromEntries(rows.map((r) => [r.key, r.important === 1]));
}

export async function setOverride(db: SQLiteDatabase, key: string, important: boolean): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO importance_overrides (key, important) VALUES (?, ?)', key, important ? 1 : 0);
}
