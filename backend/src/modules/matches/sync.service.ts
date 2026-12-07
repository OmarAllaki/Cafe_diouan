import { MatchStatus, Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { getCafeSettings } from '../settings/settings.service';
import { fetchFixturesForLeague, mapApiFootballStatus } from './apiFootball.client';
import { fetchEspnSoccerMatches, isUpcomingOrLiveMatch } from './espnSoccer.client';

const UPCOMING_GRACE_MS = 3 * 60 * 60 * 1000;

function getCurrentFootballSeason(now: DateTime): number {
  return now.month >= 7 ? now.year : now.year - 1;
}

interface MatchUpsertPayload {
  externalId: number;
  provider: string;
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

async function upsertSyncedMatch(payload: MatchUpsertPayload): Promise<void> {
  const { externalId, ...fields } = payload;
  const now = new Date();

  await prisma.match.upsert({
    where: { externalId },
    create: {
      externalId,
      ...fields,
      lastSyncedAt: now,
    },
    update: {
      // Never overwrite isFeatured, isHidden, announcement
      ...fields,
      lastSyncedAt: now,
    },
  });
}

export async function syncMatches(triggeredBy: string) {
  const log = await prisma.sportsSyncLog.create({
    data: { triggeredBy },
  });

  try {
    const settings = await getCafeSettings();
    const tz = settings.timezone || 'Africa/Casablanca';
    const nowLocal = DateTime.now().setZone(tz);
    const season = getCurrentFootballSeason(nowLocal);

    let fetched = 0;
    let upserted = 0;

    if (env.API_FOOTBALL_KEY) {
      const fromDate = nowLocal.toFormat('yyyy-MM-dd');
      const toDate = nowLocal.plus({ days: env.SPORTS_SYNC_DAYS_AHEAD }).toFormat('yyyy-MM-dd');

      const leagues = Array.isArray(settings.followedLeagues)
        ? (settings.followedLeagues as unknown[]).filter(
            (id): id is number => typeof id === 'number' && Number.isInteger(id)
          )
        : [];

      for (const leagueId of leagues) {
        const fixtures = await fetchFixturesForLeague({
          leagueId,
          season,
          from: fromDate,
          to: toDate,
        });
        fetched += fixtures.length;

        const now = new Date();
        for (const f of fixtures) {
          const statusShort = f.fixture.status?.short ?? null;
          const status = mapApiFootballStatus(statusShort);
          const kickoffAt = new Date(f.fixture.date);
          if (!isUpcomingOrLiveMatch({ status, kickoffAt }, now)) {
            continue;
          }

          await upsertSyncedMatch({
            externalId: f.fixture.id,
            provider: 'api-football',
            competition: f.league.name,
            competitionId: f.league.id,
            competitionLogo: f.league.logo ?? null,
            season: f.league.season ?? season,
            round: f.league.round ?? null,
            homeTeam: f.teams.home.name,
            homeTeamLogo: f.teams.home.logo ?? null,
            awayTeam: f.teams.away.name,
            awayTeamLogo: f.teams.away.logo ?? null,
            kickoffAt,
            status,
            statusShort,
            elapsed: f.fixture.status?.elapsed ?? null,
            homeScore: f.goals?.home ?? null,
            awayScore: f.goals?.away ?? null,
            venue: f.fixture.venue?.name ?? null,
            rawPayload: f as unknown as Prisma.InputJsonValue,
          });
          upserted++;
        }
      }
    } else {
      const matches = await fetchEspnSoccerMatches({
        timezone: tz,
        daysAhead: env.SPORTS_SYNC_DAYS_AHEAD,
      });
      fetched = matches.length;

      const now = new Date();
      for (const m of matches) {
        if (!isUpcomingOrLiveMatch(m, now)) {
          continue;
        }
        await upsertSyncedMatch(m);
        upserted++;
      }
    }

    // Remove stale past/finished matches not referenced by historical orders,
    // and mark any order-linked past matches as FINISHED so they never show as live.
    const threeHoursAgo = new Date(Date.now() - UPCOMING_GRACE_MS);
    await prisma.match.deleteMany({
      where: {
        orders: { none: {} },
        OR: [
          { status: { notIn: ['SCHEDULED', 'LIVE'] } },
          { kickoffAt: { lt: threeHoursAgo } },
        ],
      },
    });
    await prisma.match.updateMany({
      where: {
        kickoffAt: { lt: threeHoursAgo },
        status: { in: ['SCHEDULED', 'LIVE'] },
      },
      data: { status: 'FINISHED' },
    });

    const updatedLog = await prisma.sportsSyncLog.update({
      where: { id: log.id },
      data: {
        finishedAt: new Date(),
        success: true,
        fetched,
        upserted,
      },
    });

    return updatedLog;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown sync error';
    await prisma.sportsSyncLog.update({
      where: { id: log.id },
      data: {
        finishedAt: new Date(),
        success: false,
        error: message,
      },
    });
    throw err;
  }
}

export async function hasLiveOrImminentMatch(): Promise<boolean> {
  const now = new Date();
  const threeHoursAgo = new Date(now.getTime() - UPCOMING_GRACE_MS);
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  const count = await prisma.match.count({
    where: {
      isHidden: false,
      OR: [
        { status: 'LIVE', kickoffAt: { gte: threeHoursAgo } },
        {
          status: 'SCHEDULED',
          kickoffAt: { gte: now, lte: inOneHour },
        },
      ],
    },
  });
  return count > 0;
}
