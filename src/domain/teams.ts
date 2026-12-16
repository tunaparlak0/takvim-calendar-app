import type { ClubKey, TeamKey } from '@shared/contract';
import type { Settings } from './types';

export const CLUB_KEYS: readonly ClubKey[] = ['gs', 'fb', 'bjk', 'ts'];

/** Clubs are shown by name and colours only, never by crest. */
export const CLUBS: Record<ClubKey, { name: string; colors: [string, string] }> = {
  gs: { name: 'Galatasaray', colors: ['#A51C30', '#F4B400'] },
  fb: { name: 'Fenerbahçe', colors: ['#002D72', '#FFD200'] },
  bjk: { name: 'Beşiktaş', colors: ['#111111', '#FFFFFF'] },
  ts: { name: 'Trabzonspor', colors: ['#7B1E3A', '#5FA8D3'] },
};

export const NATIONAL_COLORS: [string, string] = ['#E30A17', '#FFFFFF'];

export function teamColors(team: TeamKey): [string, string] {
  return team === 'tr' ? NATIONAL_COLORS : CLUBS[team].colors;
}

/** Teams whose fixtures the app shows and syncs. */
export function followedTeams(s: Settings): TeamKey[] {
  if (!s.matchesEnabled) return [];
  const teams: TeamKey[] = [];
  if (s.team) teams.push(s.team);
  if (s.nationalTeam) teams.push('tr');
  return teams;
}
