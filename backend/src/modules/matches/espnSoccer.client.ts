import { MatchStatus, Prisma } from '@prisma/client';
import { DateTime } from 'luxon';

export const ESPN_SOCCER_SLUGS = [
  'uefa.champions',
  'uefa.europa',
  'uefa.europa.conf',
  'eng.1',
  'esp.1',
  'fra.1',
  'ita.1',
  'ger.1',
  'por.1',
  'ned.1',
  'caf.champions',
  'caf.nations',
  'fifa.world',
  'conmebol.libertadores',
] as const;

interface EspnLogo {
  href?: string;
}

interface EspnCompetitor {
  homeAway?: 'home' | 'away' | string;
  score?: string | number | null;
  team?: {
    id?: string;
    displayName?: string;
    name?: string;
    logo?: string;
  };
}

interface EspnCompetition {
  competitors?: EspnCompetitor[];
  venue?: {
    fullName?: string;
  };
  notes?: Array<{ headline?: string }>;
}

interface EspnEvent {
  id: string;
  date: string;
  name?: string;
  season?: {
    year?: number;
  };
  week?: {
    text?: string;
  };
  competitions?: EspnCompetition[];
  status?: {
    clock?: number;
    displayClock?: string;
    type?: {
      name?: string;
      state?: string;
      completed?: boolean;
      shortDetail?: string;
    };
  };
}

interface EspnLeague {
  id?: string;
  name?: string;
  abbreviation?: string;
  slug?: string;
  logos?: EspnLogo[];
  season?: {
    year?: number;
  };
}

interface EspnScoreboardResponse {
  leagues?: EspnLeague[];
  events?: EspnEvent[];
}

export interface EspnMappedMatch {
  externalId: number;
  provider: 'espn';
  competition: string;
  competitionId: number | null;
  competitionLogo: string | null;
  season: number | null;
  round: string | null;
  homeTeam: string;
  homeTeamLogo: string | null;
  awayTeam: string;
  awayTeamLogo: string | null;
  kickoffAt: Date;
  status: MatchStatus;
  statusShort: string | null;
  elapsed: number | null;
  homeScore: number | null;
  awayScore: number | null;
  venue: string | null;
  rawPayload: Prisma.InputJsonValue;
}

/**
 * Converts an ESPN event ID string to a positive 32-bit signed integer suitable for Prisma Int.
 * Uses the numeric ID directly when it fits, or a deterministic positive 31-bit FNV-1a hash.
 */
export function toEspnExternalId(rawId: string | number): number {
  const str = String(rawId).trim();
  if (/^\d+$/.test(str)) {
    const parsed = Number(str);
    if (Number.isSafeInteger(parsed) && parsed > 0 && parsed <= 2_147_483_647) {
      return parsed;
    }
  }

  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const positive = hash & 0x7fffffff;
  return positive === 0 ? 1 : positive;
}

const ESPN_REQUEST_TIMEOUT_MS = 8000;
const ESPN_CONCURRENCY_BATCH_SIZE = 12;
const UPCOMING_GRACE_MS = 3 * 60 * 60 * 1000;

export function isUpcomingOrLiveMatch(
  match: { status: MatchStatus; kickoffAt: Date },
  now: Date = new Date()
): boolean {
  if (match.status !== 'SCHEDULED' && match.status !== 'LIVE') {
    return false;
  }
  const kickoffMs = match.kickoffAt.getTime();
  if (Number.isNaN(kickoffMs)) {
    return false;
  }
  return kickoffMs >= now.getTime() - UPCOMING_GRACE_MS;
}

export function mapEspnStatus(
  state: string | undefined,
  typeName?: string | undefined,
  completed?: boolean
): MatchStatus {
  const normalizedType = (typeName || '').toUpperCase();
  if (normalizedType.includes('POSTPONED')) return 'POSTPONED';
  if (normalizedType.includes('CANCELED') || normalizedType.includes('CANCELLED')) {
    return 'CANCELLED';
  }
  if (completed === true || normalizedType.includes('FINAL') || normalizedType.includes('FULL_TIME')) {
    return 'FINISHED';
  }

  const normalizedState = (state || '').toLowerCase();
  if (normalizedState === 'pre') return 'SCHEDULED';
  if (normalizedState === 'in') return 'LIVE';
  if (normalizedState === 'post') return 'FINISHED';
  return 'UNKNOWN';
}

function parseScore(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

function parseElapsed(displayClock: string | undefined, clock: number | undefined): number | null {
  if (typeof displayClock === 'string') {
    const match = displayClock.match(/^(\d+)/);
    if (match) {
      const mins = Number(match[1]);
      if (Number.isInteger(mins) && mins >= 0) return mins;
    }
  }
  if (typeof clock === 'number' && Number.isFinite(clock) && clock >= 0) {
    return Math.floor(clock / 60);
  }
  return null;
}

function mapEspnEvent(
  event: EspnEvent,
  league: EspnLeague | undefined,
  slug: string,
  fallbackSeason: number
): EspnMappedMatch | null {
  const competition = event.competitions?.[0];
  if (!competition || !Array.isArray(competition.competitors)) {
    return null;
  }

  const home = competition.competitors.find((c) => c.homeAway === 'home');
  const away = competition.competitors.find((c) => c.homeAway === 'away');
  const homeName = home?.team?.displayName || home?.team?.name;
  const awayName = away?.team?.displayName || away?.team?.name;

  if (!homeName || !awayName || !event.id || !event.date) {
    return null;
  }

  const kickoffAt = new Date(event.date);
  if (Number.isNaN(kickoffAt.getTime())) {
    return null;
  }

  const status = mapEspnStatus(
    event.status?.type?.state,
    event.status?.type?.name,
    event.status?.type?.completed
  );
  const isScheduled = status === 'SCHEDULED';

  const rawLeagueId = league?.id ? Number(league.id) : NaN;
  const competitionId =
    Number.isInteger(rawLeagueId) && rawLeagueId > 0 && rawLeagueId <= 2_147_483_647
      ? rawLeagueId
      : null;

  return {
    externalId: toEspnExternalId(event.id),
    provider: 'espn',
    competition: league?.name || slug,
    competitionId,
    competitionLogo: league?.logos?.[0]?.href ?? null,
    season: event.season?.year ?? league?.season?.year ?? fallbackSeason,
    round: competition.notes?.[0]?.headline ?? event.week?.text ?? null,
    homeTeam: homeName,
    homeTeamLogo: home?.team?.logo ?? null,
    awayTeam: awayName,
    awayTeamLogo: away?.team?.logo ?? null,
    kickoffAt,
    status,
    statusShort: event.status?.type?.shortDetail ?? event.status?.type?.state ?? null,
    elapsed: status === 'LIVE' ? parseElapsed(event.status?.displayClock, event.status?.clock) : null,
    homeScore: isScheduled ? null : parseScore(home?.score),
    awayScore: isScheduled ? null : parseScore(away?.score),
    venue: competition.venue?.fullName ?? null,
    rawPayload: event as unknown as Prisma.InputJsonValue,
  };
}

export async function fetchEspnMatchesForSlug(params: {
  slug: string;
  date: string;
  fallbackSeason: number;
}): Promise<EspnMappedMatch[]> {
  const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(
    params.slug
  )}/scoreboard?dates=${encodeURIComponent(params.date)}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(ESPN_REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[ESPN] Skipping league "${params.slug}" (${params.date}): HTTP ${response.status}`);
      return [];
    }

    const data = (await response.json()) as EspnScoreboardResponse;
    const league = data.leagues?.[0];
    const events = Array.isArray(data.events) ? data.events : [];

    const now = new Date();
    const mapped: EspnMappedMatch[] = [];
    for (const event of events) {
      const item = mapEspnEvent(event, league, params.slug, params.fallbackSeason);
      if (item && isUpcomingOrLiveMatch(item, now)) {
        mapped.push(item);
      }
    }
    return mapped;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`[ESPN] Skipping league "${params.slug}" (${params.date}) due to error: ${reason}`);
    return [];
  }
}

export async function fetchEspnSoccerMatches(params: {
  timezone: string;
  daysAhead?: number;
}): Promise<EspnMappedMatch[]> {
  const daysAhead = Math.max(0, Math.floor(params.daysAhead ?? 7));
  const nowLocal = DateTime.now().setZone(params.timezone);
  const fallbackSeason = nowLocal.month >= 7 ? nowLocal.year : nowLocal.year - 1;

  const dates: string[] = [];
  for (let offset = 0; offset <= daysAhead; offset++) {
    dates.push(nowLocal.plus({ days: offset }).toFormat('yyyyMMdd'));
  }

  const tasks: Array<{ slug: string; date: string }> = [];
  for (const date of dates) {
    for (const slug of ESPN_SOCCER_SLUGS) {
      tasks.push({ slug, date });
    }
  }

  const byExternalId = new Map<number, EspnMappedMatch>();
  for (let i = 0; i < tasks.length; i += ESPN_CONCURRENCY_BATCH_SIZE) {
    const batch = tasks.slice(i, i + ESPN_CONCURRENCY_BATCH_SIZE);
    const settled = await Promise.allSettled(
      batch.map(({ slug, date }) =>
        fetchEspnMatchesForSlug({
          slug,
          date,
          fallbackSeason,
        })
      )
    );

    for (const result of settled) {
      if (result.status !== 'fulfilled') continue;
      for (const match of result.value) {
        byExternalId.set(match.externalId, match);
      }
    }
  }

  const now = new Date();
  return Array.from(byExternalId.values())
    .filter((match) => isUpcomingOrLiveMatch(match, now))
    .sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime());
}
