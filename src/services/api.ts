import type { FixturesDocument, HolidaysDocument, TeamKey } from '@shared/contract';

/** The Takvim Worker; must be read with dot notation so Expo inlines it. */
export const API_URL = process.env.EXPO_PUBLIC_API_URL;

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
