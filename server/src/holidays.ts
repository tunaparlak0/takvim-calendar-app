import type { Holiday } from '../../shared/contract';

export interface HolidayOverride {
  date: string;
  key: string;
  name?: string;
  kind?: Holiday['kind'];
  remove?: boolean;
}

export function nagerUrl(year: number): string {
  return `https://date.nager.at/api/v3/PublicHolidays/${year}/TR`;
}

const TENTATIVE = /\s*\(Tentative Date\)\s*/;
const DAY_NUMBER = /\s+\d+\.\s*Gün$/;
const RELIGIOUS = /^(Ramazan|Kurban) Bayramı/;

const ASCII: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

/** Stable key for a holiday; every day of a multi-day holiday shares it. */
export function holidayKey(localName: string): string {
  return localName
    .replace(TENTATIVE, '')
    .replace(DAY_NUMBER, '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (ch) => ASCII[ch])
    // Circumflex letters such as the î in "Millî".
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function dayBefore(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

function fromNager(raw: unknown): Holiday | null {
  if (raw === null || typeof raw !== 'object') return null;
  const { date, localName } = raw as Record<string, unknown>;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof localName !== 'string') return null;
  const name = localName.replace(TENTATIVE, '').trim();
  return {
    key: holidayKey(name),
    date,
    name,
    kind: RELIGIOUS.test(name) ? 'religious' : 'public',
    tentative: TENTATIVE.test(localName),
    halfDay: false,
  };
}

/** The half-day eve before each religious holiday, derived from its first day. */
function arifeDays(holidays: Holiday[]): Holiday[] {
  const firstDays = new Map<string, Holiday>();
  for (const h of holidays) {
    if (h.kind !== 'religious') continue;
    const seen = firstDays.get(h.key);
    if (!seen || h.date < seen.date) firstDays.set(h.key, h);
  }
  return [...firstDays.values()].map((first) => ({
    key: `${first.key}-arifesi`,
    date: dayBefore(first.date),
    name: `${first.name.replace(DAY_NUMBER, '')} Arifesi`,
    kind: 'religious',
    tentative: first.tentative,
    halfDay: true,
  }));
}

function applyOverrides(holidays: Holiday[], overrides: HolidayOverride[]): Holiday[] {
  const result = [...holidays];
  for (const o of overrides) {
    const index = result.findIndex((h) => h.date === o.date && h.key === o.key);
    if (o.remove) {
      if (index >= 0) result.splice(index, 1);
      continue;
    }
    if (index >= 0) {
      const current = result[index];
      result[index] = { ...current, name: o.name ?? current.name, kind: o.kind ?? current.kind };
    } else {
      result.push({
        key: o.key,
        date: o.date,
        name: o.name ?? o.key,
        kind: o.kind ?? 'public',
        tentative: false,
        halfDay: false,
      });
    }
  }
  return result;
}

/** Turns Nager.Date's response into the app's holidays, with arife days and manual overrides. */
export function normalizeNagerHolidays(raw: unknown, overrides: HolidayOverride[]): Holiday[] {
  if (!Array.isArray(raw)) return [];
  const base = raw.map(fromNager).filter((h): h is Holiday => h !== null);
  const all = applyOverrides([...base, ...arifeDays(base)], overrides);
  return all.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}
