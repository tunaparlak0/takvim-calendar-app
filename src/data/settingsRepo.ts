import type { SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_SETTINGS, type Settings } from '@/domain/types';
import { getKv, setKv } from './db';

const KEY = 'settings';

export async function getSettings(db: SQLiteDatabase): Promise<Settings> {
  const raw = await getKv(db, KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(db: SQLiteDatabase, patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings(db)), ...patch };
  await setKv(db, KEY, JSON.stringify(next));
  return next;
}
