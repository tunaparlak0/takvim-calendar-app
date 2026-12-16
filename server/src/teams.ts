import type { ClubKey, CompetitionKey, TeamKey } from '../../shared/contract';

/** ESPN team ids, verified on 2026-12-16. */
export const ESPN_TEAM_IDS: Record<TeamKey, string> = {
  gs: '432',
  fb: '436',
  bjk: '1895',
  ts: '997',
  tr: '465',
};

/** Reverse lookup used to spot derbies between the four big clubs. */
export const ESPN_ID_TO_CLUB: Record<string, ClubKey> = {
  '432': 'gs',
  '436': 'fb',
  '1895': 'bjk',
  '997': 'ts',
};

/** Competitions shown for clubs: Süper Lig and the three UEFA cups with their qualifiers. */
export const CLUB_SLUGS: ReadonlySet<string> = new Set([
  'tur.1',
  'uefa.champions',
  'uefa.champions_qual',
  'uefa.europa',
  'uefa.europa_qual',
  'uefa.europa.conf',
  'uefa.europa.conf_qual',
]);

/** Competitions shown for the Turkey national team. */
export const NATIONAL_SLUGS: ReadonlySet<string> = new Set([
  'uefa.euroq',
  'uefa.euro',
  'uefa.nations',
  'fifa.friendly',
  'fifa.world',
  'fifa.worldq.uefa',
]);

export const COMPETITIONS: Record<string, { key: CompetitionKey; name: string }> = {
  'tur.1': { key: 'super-lig', name: 'Süper Lig' },
  'uefa.champions': { key: 'champions-league', name: 'Şampiyonlar Ligi' },
  'uefa.champions_qual': { key: 'champions-league', name: 'Şampiyonlar Ligi Elemeleri' },
  'uefa.europa': { key: 'europa-league', name: 'Avrupa Ligi' },
  'uefa.europa_qual': { key: 'europa-league', name: 'Avrupa Ligi Elemeleri' },
  'uefa.europa.conf': { key: 'conference-league', name: 'Konferans Ligi' },
  'uefa.europa.conf_qual': { key: 'conference-league', name: 'Konferans Ligi Elemeleri' },
  'uefa.euroq': { key: 'national', name: 'EURO Elemeleri' },
  'uefa.euro': { key: 'national', name: 'EURO' },
  'uefa.nations': { key: 'national', name: 'Uluslar Ligi' },
  'fifa.friendly': { key: 'national', name: 'Hazırlık Maçı' },
  'fifa.world': { key: 'national', name: 'Dünya Kupası' },
  'fifa.worldq.uefa': { key: 'national', name: 'Dünya Kupası Elemeleri' },
};

export const TEAM_KEYS: readonly TeamKey[] = ['gs', 'fb', 'bjk', 'ts', 'tr'];

export function isTeamKey(value: string): value is TeamKey {
  return (TEAM_KEYS as readonly string[]).includes(value);
}
