import { Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { serviceUnavailable } from '../../lib/errors';
import { getCafeSettings } from '../settings/settings.service';
import { fetchFixturesForLeague, mapApiFootballStatus } from './apiFootball.client';

function getCurrentFootballSeason(now: DateTime): number {
  return now.month >= 7 ? now.year : now.year - 1;
}

export async function syncMatches(triggeredBy: string) {
  if (!env.API_FOOTBALL_KEY) {
    throw serviceUnavailable(
      'SPORTS_API_NOT_CONFIGURED',
      'La clé API-Football (API_FOOTBALL_KEY) n’est pas configurée.'
    );
  }

  const log = await prisma.sportsSyncLog.create({
    data: { triggeredBy },
  });

  try {
    const settings = await getCafeSettings();
    const tz = settings.timezone || 'Africa/Casablanca';
    const nowLocal = DateTime.now().setZone(tz);
    const fromDate = nowLocal.toFormat('yyyy-MM-dd');
    const toDate = nowLocal.plus({ days: env.SPORTS_SYNC_DAYS_AHEAD }).toFormat('yyyy-MM-dd');
    const season = getCurrentFootballSeason(nowLocal);

    const leagues = Array.isArray(settings.followedLeagues)
      ? (settings.followedLeagues as unknown[]).filter(
          (id): id is number => typeof id === 'number' && Number.isInteger(id)
        )
      : [];

    let fetched = 0;
    let upserted = 0;

    for (const leagueId of leagues) {
      const fixtures = await fetchFixturesForLeague({
        leagueId,
        season,
        from: fromDate,
        to: toDate,
      });
      fetched += fixtures.length;

      for (const f of fixtures) {
        const externalId = f.fixture.id;
        const statusShort = f.fixture.status?.short ?? null;
        const status = mapApiFootballStatus(statusShort);
        const kickoffAt = new Date(f.fixture.date);

        await prisma.match.upsert({
          where: { externalId },
          create: {
            externalId,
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
            lastSyncedAt: new Date(),
          },
          update: {
            // Never overwrite isFeatured, isHidden, announcement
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
            lastSyncedAt: new Date(),
          },
        });
        upserted++;
      }
    }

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
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  const count = await prisma.match.count({
    where: {
      isHidden: false,
      OR: [
        { status: 'LIVE' },
        {
          status: 'SCHEDULED',
          kickoffAt: { gte: now, lte: inOneHour },
        },
      ],
    },
  });
  return count > 0;
}
