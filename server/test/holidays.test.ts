import { describe, expect, it } from 'vitest';
import { holidayKey, nagerUrl, normalizeNagerHolidays } from '../src/holidays';

// Shaped like Nager.Date's /PublicHolidays response; invented subset.
const nager = [
  { date: '2027-01-01', localName: 'Yılbaşı', name: "New Year's Day", types: ['Public'] },
  {
    date: '2027-03-10',
    localName: 'Ramazan Bayramı 1. Gün (Tentative Date)',
    name: 'Eid al-Fitr First Day (Tentative Date)',
    types: ['Public'],
  },
  {
    date: '2027-03-11',
    localName: 'Ramazan Bayramı 2. Gün (Tentative Date)',
    name: 'Eid al-Fitr Second Day (Tentative Date)',
    types: ['Public'],
  },
  {
    date: '2027-04-23',
    localName: 'Ulusal Egemenlik ve Çocuk Bayramı',
    name: "National Independence & Children's Day",
    types: ['Public'],
  },
];

describe('holidayKey', () => {
  it('slugifies Turkish names', () => {
    expect(holidayKey('Ulusal Egemenlik ve Çocuk Bayramı')).toBe('ulusal-egemenlik-ve-cocuk-bayrami');
    expect(holidayKey("Atatürk'ü Anma, Gençlik ve Spor Bayramı")).toBe('ataturk-u-anma-genclik-ve-spor-bayrami');
    expect(holidayKey('Demokrasi ve Millî Birlik Günü')).toBe('demokrasi-ve-milli-birlik-gunu');
  });

  it('drops the day number so every day of a holiday shares one key', () => {
    expect(holidayKey('Ramazan Bayramı 1. Gün')).toBe('ramazan-bayrami');
    expect(holidayKey('Kurban Bayramı 4. Gün')).toBe('kurban-bayrami');
  });
});

describe('normalizeNagerHolidays', () => {
  const holidays = normalizeNagerHolidays(nager, []);

  it('cleans tentative religious days', () => {
    expect(holidays.find((h) => h.date === '2027-03-10')).toEqual({
      key: 'ramazan-bayrami',
      date: '2027-03-10',
      name: 'Ramazan Bayramı 1. Gün',
      kind: 'religious',
      tentative: true,
      halfDay: false,
    });
  });

  it('adds arife the day before', () => {
    expect(holidays.find((h) => h.key === 'ramazan-bayrami-arifesi')).toEqual({
      key: 'ramazan-bayrami-arifesi',
      date: '2027-03-09',
      name: 'Ramazan Bayramı Arifesi',
      kind: 'religious',
      tentative: true,
      halfDay: true,
    });
    expect(holidays.filter((h) => h.key.endsWith('-arifesi'))).toHaveLength(1);
  });

  it('public holiday', () => {
    expect(holidays.find((h) => h.date === '2027-01-01')).toEqual({
      key: 'yilbasi',
      date: '2027-01-01',
      name: 'Yılbaşı',
      kind: 'public',
      tentative: false,
      halfDay: false,
    });
  });

  it('override replaces, removes and adds', () => {
    const result = normalizeNagerHolidays(nager, [
      { date: '2027-03-10', key: 'ramazan-bayrami', name: 'Ramazan Bayramı 1. Gün (kesin)' },
      { date: '2027-01-01', key: 'yilbasi', remove: true },
      { date: '2027-03-12', key: 'ramazan-bayrami', name: 'Ramazan Bayramı 3. Gün', kind: 'religious' },
    ]);
    expect(result.find((h) => h.date === '2027-03-10')?.name).toBe('Ramazan Bayramı 1. Gün (kesin)');
    expect(result.find((h) => h.key === 'yilbasi')).toBeUndefined();
    expect(result.find((h) => h.date === '2027-03-12')).toEqual({
      key: 'ramazan-bayrami',
      date: '2027-03-12',
      name: 'Ramazan Bayramı 3. Gün',
      kind: 'religious',
      tentative: false,
      halfDay: false,
    });
  });

  it('sorted by date', () => {
    const dates = holidays.map((h) => h.date);
    expect(dates).toEqual([...dates].sort());
  });

  it('malformed input gives an empty list', () => {
    expect(normalizeNagerHolidays(null, [])).toEqual([]);
    expect(normalizeNagerHolidays([{ date: 5 }], [])).toEqual([]);
  });
});

describe('nagerUrl', () => {
  it('points at the Turkish holidays of a year', () => {
    expect(nagerUrl(2027)).toBe('https://date.nager.at/api/v3/PublicHolidays/2027/TR');
  });
});
