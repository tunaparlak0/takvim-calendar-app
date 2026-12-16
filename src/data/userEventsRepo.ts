import type { SQLiteDatabase } from 'expo-sqlite';
import type { UserEvent } from '@/domain/types';

export interface UserEventRow {
  id: string;
  kind: string;
  title: string;
  month: number;
  day: number;
  year: number | null;
  repeat: string;
  important: number;
  note: string | null;
}

export function userEventToRow(e: UserEvent): UserEventRow {
  return {
    id: e.id,
    kind: e.kind,
    title: e.title,
    month: e.month,
    day: e.day,
    year: e.year,
    repeat: e.repeat,
    important: e.important ? 1 : 0,
    note: e.note,
  };
}

export function rowToUserEvent(r: UserEventRow): UserEvent {
  return {
    id: r.id,
    kind: r.kind === 'special' ? 'special' : 'birthday',
    title: r.title,
    month: r.month,
    day: r.day,
    year: r.year ?? null,
    repeat: r.repeat === 'once' ? 'once' : 'yearly',
    important: r.important === 1,
    note: r.note ?? null,
  };
}

export async function listUserEvents(db: SQLiteDatabase): Promise<UserEvent[]> {
  const rows = await db.getAllAsync<UserEventRow>('SELECT * FROM user_events ORDER BY month, day, title');
  return rows.map(rowToUserEvent);
}

export async function getUserEvent(db: SQLiteDatabase, id: string): Promise<UserEvent | null> {
  const row = await db.getFirstAsync<UserEventRow>('SELECT * FROM user_events WHERE id = ?', id);
  return row ? rowToUserEvent(row) : null;
}

export async function upsertUserEvent(db: SQLiteDatabase, e: UserEvent): Promise<void> {
  const r = userEventToRow(e);
  await db.runAsync(
    `INSERT OR REPLACE INTO user_events (id, kind, title, month, day, year, repeat, important, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    r.id,
    r.kind,
    r.title,
    r.month,
    r.day,
    r.year,
    r.repeat,
    r.important,
    r.note,
  );
}

export async function deleteUserEvent(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM user_events WHERE id = ?', id);
}
