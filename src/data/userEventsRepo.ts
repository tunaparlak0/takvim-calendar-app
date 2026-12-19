import type { SQLiteDatabase } from 'expo-sqlite';
import { isReminderOffset, isUserEventKind } from '@/domain/eventKinds';
import type { ReminderOffset, UserEvent } from '@/domain/types';

export interface UserEventRow {
  id: string;
  kind: string;
  title: string;
  month: number;
  day: number;
  year: number | null;
  time: string | null;
  repeat: string;
  important: number;
  /** JSON array of reminder offsets. */
  reminders: string;
  note: string | null;
}

function parseReminders(json: string): ReminderOffset[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? value.filter(isReminderOffset) : [];
  } catch {
    return [];
  }
}

export function userEventToRow(e: UserEvent): UserEventRow {
  return {
    id: e.id,
    kind: e.kind,
    title: e.title,
    month: e.month,
    day: e.day,
    year: e.year,
    time: e.time,
    repeat: e.repeat,
    important: e.important ? 1 : 0,
    reminders: JSON.stringify(e.reminders),
    note: e.note,
  };
}

export function rowToUserEvent(r: UserEventRow): UserEvent {
  return {
    id: r.id,
    // Rows from before event types existed say 'special'; those become 'other'.
    kind: isUserEventKind(r.kind) ? r.kind : 'other',
    title: r.title,
    month: r.month,
    day: r.day,
    year: r.year ?? null,
    time: r.time ?? null,
    repeat: r.repeat === 'once' ? 'once' : 'yearly',
    important: r.important === 1,
    reminders: parseReminders(r.reminders ?? '[]'),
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
    `INSERT OR REPLACE INTO user_events (id, kind, title, month, day, year, time, repeat, important, reminders, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    r.id,
    r.kind,
    r.title,
    r.month,
    r.day,
    r.year,
    r.time,
    r.repeat,
    r.important,
    r.reminders,
    r.note,
  );
}

export async function deleteUserEvent(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM user_events WHERE id = ?', id);
}
