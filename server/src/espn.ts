import type { Match, MatchStatus, TeamKey } from '../../shared/contract';
import { turkishStageName, turkishTeamName } from './names';
import { CLUB_SLUGS, COMPETITIONS, ESPN_ID_TO_CLUB, ESPN_TEAM_IDS, NATIONAL_SLUGS } from './teams';

const BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';

const teamSchedule = (slug: string, team: TeamKey) => `${BASE}/${slug}/teams/${ESPN_TEAM_IDS[team]}/schedule`;

/**
 * Where a team's matches come from. Upcoming matches use ESPN's all-competitions
 * endpoint. For the national team that endpoint answers finished matches with an
 * empty body, so finished matches are asked per competition instead.
 */
export function scheduleUrls(team: TeamKey): { upcoming: string; finished: string[] } {
  const all = teamSchedule('all', team);
  const finished = team === 'tr' ? [...NATIONAL_SLUGS].map((slug) => teamSchedule(slug, team)) : [all];
  return { upcoming: `${all}?fixture=true`, finished };
}

type Obj = Record<string, unknown>;

const asObj = (v: unknown): Obj | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null;
const asStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const asNum = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function mapStatus(type: Obj | null): MatchStatus | null {
  const name = asStr(type?.name) ?? '';
  if (name.includes('POSTPONED')) return 'postponed';
  if (/CANCEL+ED|ABANDONED/.test(name)) return 'cancelled';
  switch (asStr(type?.state)) {
    case 'pre':
      return 'scheduled';
    case 'in':
      return 'live';
    case 'post':
      return 'finished';
    default:
      return null;
  }
}

interface Side {
  id: string;
  name: string;
  score: number | null;
}

function readSide(competitors: unknown[], homeAway: 'home' | 'away'): Side | null {
  const c = competitors.map(asObj).find((x) => x?.homeAway === homeAway);
  const team = asObj(c?.team);
  const id = asStr(team?.id);
  const name = asStr(team?.displayName);
  if (!id || !name) return null;
  return { id, name, score: asNum(asObj(c?.score)?.value) };
}

function parseEvent(raw: unknown, team: TeamKey, allowed: ReadonlySet<string>): Match | null {
  const ev = asObj(raw);
  const slug = asStr(asObj(ev?.league)?.slug);
  if (!ev || !slug || !allowed.has(slug)) return null;

  const id = asStr(ev.id);
  const date = asStr(ev.date);
  const competitions = Array.isArray(ev.competitions) ? ev.competitions : [];
  const comp = asObj(competitions[0]);
  const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
  if (!id || !date || !comp) return null;

  const kickoff = new Date(date);
  if (Number.isNaN(kickoff.getTime())) return null;

  const home = readSide(competitors, 'home');
  const away = readSide(competitors, 'away');
  const status = mapStatus(asObj(asObj(comp.status)?.type));
  if (!home || !away || !status) return null;

  const isHome = home.id === ESPN_TEAM_IDS[team];
  const opponent = isHome ? away : home;
  const opponentClub = team === 'tr' ? undefined : ESPN_ID_TO_CLUB[opponent.id];
  const competition = COMPETITIONS[slug];
  const hasScore = status === 'finished' && home.score !== null && away.score !== null;

  return {
    id,
    team,
    competition: competition.key,
    competitionName: competition.name,
    stage: turkishStageName(asStr(asObj(ev.seasonType)?.name) ?? undefined),
    homeTeam: turkishTeamName(home.name),
    awayTeam: turkishTeamName(away.name),
    isHome,
    opponentKey: opponentClub && opponentClub !== team ? opponentClub : null,
    kickoff: kickoff.toISOString(),
    timeConfirmed: Boolean(ev.timeValid ?? comp.timeValid),
    status,
    score: hasScore ? { home: home.score!, away: away.score! } : null,
    venue: asStr(asObj(comp.venue)?.fullName),
  };
}

/** Normalises an ESPN team schedule. Never throws; unusable events are skipped. */
export function parseEspnSchedule(json: unknown, team: TeamKey): Match[] {
  const events = asObj(json)?.events;
  if (!Array.isArray(events)) return [];
  const allowed = team === 'tr' ? NATIONAL_SLUGS : CLUB_SLUGS;
  return events
    .map((ev) => parseEvent(ev, team, allowed))
    .filter((m): m is Match => m !== null);
}

/** Combines match lists; a later list wins for the same id. Sorted by kick-off. */
export function mergeMatches(...lists: Match[][]): Match[] {
  const byId = new Map<string, Match>();
  for (const list of lists) for (const m of list) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.kickoff.localeCompare(b.kickoff));
}
