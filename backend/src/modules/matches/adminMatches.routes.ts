import { Router } from 'express';
import { MatchStatus, Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { notFound } from '../../lib/errors';
import { validateBody } from '../../middlewares/validate';
import { toAdminMatch } from '../../serializers';
import { getCafeSettings } from '../settings/settings.service';
import { syncMatches } from './sync.service';

export const adminMatchesRouter = Router();

const listQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.nativeEnum(MatchStatus).optional(),
  competitionId: z.coerce.number().int().optional(),
  isHidden: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  isFeatured: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const patchMatchSchema = z.object({
  isFeatured: z.boolean().optional(),
  isHidden: z.boolean().optional(),
  announcement: z.string().trim().max(300).nullable().optional(),
});

adminMatchesRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const settings = await getCafeSettings();
    const tz = settings.timezone || 'Africa/Casablanca';
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);

    const kickoffFilter: Prisma.DateTimeFilter = {
      gte: threeHoursAgo,
    };
    if (query.from) {
      const fromDate = DateTime.fromISO(query.from, { zone: tz }).startOf('day').toUTC().toJSDate();
      kickoffFilter.gte = fromDate > threeHoursAgo ? fromDate : threeHoursAgo;
    }
    if (query.to) {
      kickoffFilter.lt = DateTime.fromISO(query.to, { zone: tz }).startOf('day').plus({ days: 1 }).toUTC().toJSDate();
    }

    const where: Prisma.MatchWhereInput = {
      status: query.status ? query.status : { in: ['SCHEDULED', 'LIVE'] },
      kickoffAt: kickoffFilter,
      ...(query.competitionId !== undefined ? { competitionId: query.competitionId } : {}),
      ...(query.isHidden !== undefined ? { isHidden: query.isHidden } : {}),
      ...(query.isFeatured !== undefined ? { isFeatured: query.isFeatured } : {}),
    };

    const [matches, total] = await Promise.all([
      prisma.match.findMany({
        where,
        orderBy: { kickoffAt: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.match.count({ where }),
    ]);

    res.json({
      items: matches.map((m) => toAdminMatch(m)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminMatchesRouter.post('/sync', async (req, res, next) => {
  try {
    const log = await syncMatches(req.user!.id);
    res.json({
      log: {
        id: log.id,
        fetched: log.fetched,
        upserted: log.upserted,
        success: log.success,
        startedAt: log.startedAt.toISOString(),
        finishedAt: log.finishedAt?.toISOString() ?? null,
      },
    });
  } catch (err) {
    next(err);
  }
});

adminMatchesRouter.patch('/:id', validateBody(patchMatchSchema), async (req, res, next) => {
  try {
    const existing = await prisma.match.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) throw notFound('Match introuvable.');

    const body = req.body as z.infer<typeof patchMatchSchema>;
    const updated = await prisma.match.update({
      where: { id: existing.id },
      data: {
        ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
        ...(body.isHidden !== undefined ? { isHidden: body.isHidden } : {}),
        ...(body.announcement !== undefined ? { announcement: body.announcement } : {}),
      },
    });

    res.json({ match: toAdminMatch(updated) });
  } catch (err) {
    next(err);
  }
});
