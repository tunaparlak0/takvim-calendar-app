import type { SQLiteDatabase } from 'expo-sqlite';
import type { Holiday, HolidaysDocument } from '@shared/contract';

export async function getHolidays(db: SQLiteDatabase, years: number[]): Promise<Holiday[]> {
  if (years.length === 0) return [];
  const rows = await db.getAllAsync<{ data: string }>(
    `SELECT data FROM holidays WHERE year IN (${years.map(() => '?').join(', ')})`,
    ...years,
  );
  return rows.flatMap((r) => JSON.parse(r.data) as Holiday[]);
}

export async function getHolidaysFetchedAt(db: SQLiteDatabase, year: number): Promise<string | null> {
  const row = await db.getFirstAsync<{ fetched_at: string }>('SELECT fetched_at FROM holidays WHERE year = ?', year);
  return row?.fetched_at ?? null;
}

export async function saveHolidays(db: SQLiteDatabase, doc: HolidaysDocument, fetchedAt: Date): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO holidays (year, data, fetched_at) VALUES (?, ?, ?)',
    doc.year,
    JSON.stringify(doc.holidays),
    fetchedAt.toISOString(),
  );
}
