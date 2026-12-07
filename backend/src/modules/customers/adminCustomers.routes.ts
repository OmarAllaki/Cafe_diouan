import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { notFound } from '../../lib/errors';
import { validateBody } from '../../middlewares/validate';
import { decimalToString, toAdminOrder } from '../../serializers';

export const adminCustomersRouter = Router();

const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const patchCustomerSchema = z.object({
  isActive: z.boolean().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

adminCustomersRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const where: Prisma.UserWhereInput = {
      role: { name: 'CLIENT' },
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { username: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          customerProfile: true,
          orders: {
            select: {
              status: true,
              totalAmount: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.user.count({ where }),
    ]);

    const items = users.map((u) => {
      const completed = u.orders.filter((o) => o.status === 'COMPLETED');
      let spentCents = 0;
      let hasAnyPriced = false;
      for (const o of completed) {
        if (o.totalAmount !== null) {
          spentCents += Math.round(Number(o.totalAmount) * 100);
          hasAnyPriced = true;
        }
      }

      return {
        id: u.id,
        username: u.username,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        phone: u.customerProfile?.phone ?? null,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        ordersCount: u.orders.length,
        completedOrdersCount: completed.length,
        totalSpent: hasAnyPriced ? (spentCents / 100).toFixed(2) : null,
        lastOrderAt: u.orders[0]?.createdAt.toISOString() ?? null,
      };
    });

    res.json({
      items,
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

adminCustomersRouter.get('/:id', async (req, res, next) => {
  try {
    const user = await prisma.user.findFirst({
      where: { id: req.params.id, role: { name: 'CLIENT' } },
      include: {
        role: true,
        customerProfile: true,
      },
    });
    if (!user) throw notFound('Client introuvable.');

    const orders = await prisma.order.findMany({
      where: { clientId: user.id },
      include: {
        items: true,
        match: true,
        client: { include: { customerProfile: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const topItemsRaw = await prisma.orderItem.groupBy({
      by: ['productId', 'productName'],
      where: {
        order: {
          clientId: user.id,
          status: { in: ['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'] },
        },
      },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    });

    res.json({
      customer: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.customerProfile?.phone ?? null,
        birthDate: user.customerProfile?.birthDate?.toISOString().slice(0, 10) ?? null,
        notes: user.customerProfile?.notes ?? null,
        marketingOptIn: user.customerProfile?.marketingOptIn ?? false,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
      },
      orders: orders.map((o) => toAdminOrder(o)),
      topProducts: topItemsRaw.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item._sum.quantity ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminCustomersRouter.patch('/:id', validateBody(patchCustomerSchema), async (req, res, next) => {
  try {
    const existing = await prisma.user.findFirst({
      where: { id: String(req.params.id), role: { name: 'CLIENT' } },
      include: { customerProfile: true },
    });
    if (!existing) throw notFound('Client introuvable.');

    const body = req.body as z.infer<typeof patchCustomerSchema>;
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        ...(body.notes !== undefined
          ? {
              customerProfile: {
                upsert: {
                  create: { notes: body.notes },
                  update: { notes: body.notes },
                },
              },
            }
          : {}),
      },
      include: { customerProfile: true },
    });

    res.json({
      customer: {
        id: updated.id,
        username: updated.username,
        email: updated.email,
        firstName: updated.firstName,
        lastName: updated.lastName,
        phone: updated.customerProfile?.phone ?? null,
        notes: updated.customerProfile?.notes ?? null,
        isActive: updated.isActive,
        totalSpent: decimalToString(null),
      },
    });
  } catch (err) {
    next(err);
  }
});
