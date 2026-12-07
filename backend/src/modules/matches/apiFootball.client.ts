import { MatchStatus } from '@prisma/client';
import { env } from '../../config/env';

export interface ApiFootballFixture {
  fixture: {
    id: number;
    date: string;
    venue?: { name?: string | null } | null;
    status: {
      short: string;
      elapsed: number | null;
    };
  };
  league: {
    id: number;
    name: string;
    logo?: string | null;
    season?: number | null;
    round?: string | null;
  };
  teams: {
    home: { name: string; logo?: string | null };
    away: { name: string; logo?: string | null };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
}

export function mapApiFootballStatus(shortStatus: string | null | undefined): MatchStatus {
  const s = (shortStatus || '').toUpperCase();
  if (s === 'NS' || s === 'TBD') return 'SCHEDULED';
  if (['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP'].includes(s)) return 'LIVE';
  if (['FT', 'AET', 'PEN'].includes(s)) return 'FINISHED';
  if (s === 'PST') return 'POSTPONED';
  if (['CANC', 'ABD', 'AWD', 'WO'].includes(s)) return 'CANCELLED';
  return 'UNKNOWN';
}

export async function fetchFixturesForLeague(params: {
  leagueId: number;
  season: number;
  from: string;
  to: string;
}): Promise<ApiFootballFixture[]> {
  const url = new URL('https://v3.football.api-sports.io/fixtures');
  url.searchParams.set('league', String(params.leagueId));
  url.searchParams.set('season', String(params.season));
  url.searchParams.set('from', params.from);
  url.searchParams.set('to', params.to);

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'x-apisports-key': env.API_FOOTBALL_KEY,
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`API-Football HTTP ${response.status}`);
  }

  const json = (await response.json()) as {
    response?: ApiFootballFixture[];
    errors?: Record<string, string> | string[];
  };

  if (json.errors && Object.keys(json.errors).length > 0) {
    throw new Error(`API-Football error: ${JSON.stringify(json.errors)}`);
  }

  return Array.isArray(json.response) ? json.response : [];
}
