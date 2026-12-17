import type { FixturesDocument, HolidaysDocument, TeamKey } from '@shared/contract';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { resolveApiUrl } from './apiUrl';

/**
 * The Takvim Worker. The env var must be read with dot notation so Expo inlines it.
 * On a phone in development, a localhost address is pointed at the dev machine.
 */
export const API_URL = resolveApiUrl(
  process.env.EXPO_PUBLIC_API_URL,
  Platform.OS === 'web' ? undefined : Constants.expoConfig?.hostUri,
);

const TIMEOUT_MS = 15_000;

async function getJson<T>(path: string): Promise<T> {
  if (!API_URL) throw new Error('EXPO_PUBLIC_API_URL is not set');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export function fetchFixtures(team: TeamKey): Promise<FixturesDocument> {
  return getJson<FixturesDocument>(`/v1/fixtures/${team}`);
}

export function fetchHolidays(year: number): Promise<HolidaysDocument> {
  return getJson<HolidaysDocument>(`/v1/holidays/${year}`);
}
