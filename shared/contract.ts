// Data contract between the Takvim Worker (server/) and the app.
// Both sides import these types; change them in one place only.

export type ClubKey = 'gs' | 'fb' | 'bjk' | 'ts';
export type TeamKey = ClubKey | 'tr';

export type CompetitionKey =
  | 'super-lig'
  | 'champions-league'
  | 'europa-league'
  | 'conference-league'
  | 'national';

export type MatchStatus = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled';

export interface Match {
  /** ESPN event id; stable across updates. */
  id: string;
  /** The followed team this match belongs to. */
  team: TeamKey;
  competition: CompetitionKey;
  /** Turkish display name, e.g. "Şampiyonlar Ligi Elemeleri". */
  competitionName: string;
  /** Turkish stage name such as "Lig Aşaması", or null when unknown. */
  stage: string | null;
  homeTeam: string;
  awayTeam: string;
  isHome: boolean;
  /** Set when the opponent is one of the other big clubs (a derby). */
  opponentKey: ClubKey | null;
  /** ISO 8601 in UTC. */
  kickoff: string;
  /** False while the kick-off time is a placeholder. */
  timeConfirmed: boolean;
  status: MatchStatus;
  score: { home: number; away: number } | null;
  venue: string | null;
}

export interface FixturesDocument {
  team: TeamKey;
  generatedAt: string;
  matches: Match[];
}

export interface Holiday {
  /** Stable key shared by every day of the same holiday, e.g. "ramazan-bayrami". */
  key: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  name: string;
  kind: 'public' | 'religious';
  tentative: boolean;
  halfDay: boolean;
}

export interface HolidaysDocument {
  year: number;
  generatedAt: string;
  holidays: Holiday[];
}
