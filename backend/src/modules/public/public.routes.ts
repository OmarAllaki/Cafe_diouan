import { Router } from 'express';
import { MatchStatus, Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { badRequest } from '../../lib/errors';
import { getCafeSettings } from '../settings/settings.service';
import {
  toPublicCategory,
  toPublicMatch,
  toPublicProduct,
  toPublicSettings,
} from '../../serializers';
import { getSlots } from '../../utils/openingHours';

export const publicRouter = Router();

publicRouter.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getCafeSettings();
    res.json({ settings: toPublicSettings(settings) });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            products: {
              where: {
                isArchived: false,
                isAvailable: true,
              },
            },
          },
        },
      },
    });

    res.json({
      categories: categories.map((c) => toPublicCategory(c)),
    });
  } catch (err) {
    next(err);
  }
});

const productsQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  categorySlug: z.string().trim().optional(),
  search: z.string().trim().optional(),
  availableOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

publicRouter.get('/products', async (req, res, next) => {
  try {
    const query = productsQuerySchema.parse(req.query);
    const where: Prisma.ProductWhereInput = {
      isArchived: false,
      category: {
        isActive: true,
        ...(query.categorySlug ? { slug: query.categorySlug } : {}),
      },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.availableOnly ? { isAvailable: true } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const products = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { name: 'asc' }],
    });

    res.json({
      products: products.map((p) => toPublicProduct(p)),
    });
  } catch (err) {
    next(err);
  }
});

const availabilityQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format de date attendu : YYYY-MM-DD'),
});

publicRouter.get('/availability', async (req, res, next) => {
  try {
    const parsed = availabilityQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw badRequest('VALIDATION_ERROR', 'Paramètre date (YYYY-MM-DD) requis.');
    }

    const settings = await getCafeSettings();
    const { isOpen, slots } = getSlots(parsed.data.date, settings, 15);

    res.json({
      date: parsed.data.date,
      timezone: settings.timezone,
      isOpen,
      acceptingOrders: settings.acceptingOrders,
      slots,
    });
  } catch (err) {
    next(err);
  }
});

const matchesQuerySchema = z.object({
  featured: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  status: z.nativeEnum(MatchStatus).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

publicRouter.get('/matches', async (req, res, next) => {
  try {
    const query = matchesQuerySchema.parse(req.query);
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

    const matches = await prisma.match.findMany({
      where: {
        isHidden: false,
        status: query.status ? query.status : { in: ['SCHEDULED', 'LIVE'] },
        kickoffAt: kickoffFilter,
        ...(query.featured !== undefined ? { isFeatured: query.featured } : {}),
      },
      orderBy: { kickoffAt: 'asc' },
      take: query.limit,
    });

    const publicMatches = matches.map((m) => toPublicMatch(m));
    const competitions = Array.from(
      new Set(publicMatches.map((m) => m.competition).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    res.json({
      matches: publicMatches,
      competitions,
    });
  } catch (err) {
    next(err);
  }
});
