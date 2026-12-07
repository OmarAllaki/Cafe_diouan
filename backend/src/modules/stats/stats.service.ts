import { OrderStatus } from '@prisma/client';
import { DateTime } from 'luxon';
import { prisma } from '../../lib/prisma';
import { getCafeSettings } from '../settings/settings.service';
import { ResolvedPeriod, resolvePeriod } from '../../utils/period';

export async function getDashboardStats(query: {
  period?: string;
  from?: string;
  to?: string;
}) {
  const settings = await getCafeSettings();
  const tz = settings.timezone || 'Africa/Casablanca';
  const period = resolvePeriod(query.period, query.from, query.to, tz);

  const [orders, newCustomers] = await Promise.all([
    prisma.order.findMany({
      where: {
        createdAt: {
          gte: period.startUtc,
          lt: period.endUtc,
        },
      },
      include: { items: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.user.count({
      where: {
        role: { name: 'CLIENT' },
        createdAt: {
          gte: period.startUtc,
          lt: period.endUtc,
        },
      },
    }),
  ]);

  const ordersByStatus: Record<OrderStatus, number> = {
    PENDING: 0,
    ACCEPTED: 0,
    PREPARING: 0,
    READY: 0,
    COMPLETED: 0,
    REFUSED: 0,
    CANCELLED: 0,
  };

  let pricedCompletedOrders = 0;
  let totalRevenueCents = 0;

  const overTimeMap = new Map<
    string,
    { date: string; orders: number; completed: number; revenueCents: number; hasPriced: boolean }
  >();
  const productMap = new Map<
    string,
    { productId: string | null; productName: string; quantity: number; revenueCents: number; hasPriced: boolean }
  >();
  const hourMap = new Map<number, number>();

  for (const o of orders) {
    ordersByStatus[o.status]++;

    const localCreated = DateTime.fromJSDate(o.createdAt, { zone: tz });
    const dayKey = localCreated.toFormat('yyyy-MM-dd');
    const dayEntry = overTimeMap.get(dayKey) ?? {
      date: dayKey,
      orders: 0,
      completed: 0,
      revenueCents: 0,
      hasPriced: false,
    };
    dayEntry.orders++;

    if (o.status === 'COMPLETED') {
      dayEntry.completed++;
      if (o.totalAmount !== null) {
        const cents = Math.round(Number(o.totalAmount) * 100);
        totalRevenueCents += cents;
        pricedCompletedOrders++;
        dayEntry.revenueCents += cents;
        dayEntry.hasPriced = true;
      }
    }
    overTimeMap.set(dayKey, dayEntry);

    const arrivalLocal = DateTime.fromJSDate(o.arrivalAt, { zone: tz });
    hourMap.set(arrivalLocal.hour, (hourMap.get(arrivalLocal.hour) ?? 0) + 1);

    if (o.status !== 'REFUSED' && o.status !== 'CANCELLED') {
      for (const item of o.items) {
        const key = item.productId ?? item.productName;
        const pEntry = productMap.get(key) ?? {
          productId: item.productId,
          productName: item.productName,
          quantity: 0,
          revenueCents: 0,
          hasPriced: false,
        };
        pEntry.quantity += item.quantity;
        if (o.status === 'COMPLETED' && item.lineTotal !== null) {
          pEntry.revenueCents += Math.round(Number(item.lineTotal) * 100);
          pEntry.hasPriced = true;
        }
        productMap.set(key, pEntry);
      }
    }
  }

  const totalOrders = orders.length;
  const completedOrders = ordersByStatus.COMPLETED;
  const refusedOrders = ordersByStatus.REFUSED;
  const cancelledOrders = ordersByStatus.CANCELLED;
  const decidedOrders =
    ordersByStatus.ACCEPTED +
    ordersByStatus.PREPARING +
    ordersByStatus.READY +
    completedOrders +
    refusedOrders;

  const acceptanceRate =
    decidedOrders > 0 ? Number(((decidedOrders - refusedOrders) / decidedOrders).toFixed(3)) : 0;
  const pricedOrdersRatio =
    completedOrders > 0 ? Number((pricedCompletedOrders / completedOrders).toFixed(3)) : 0;

  return {
    period: {
      key: period.key,
      from: period.from,
      to: period.to,
      timezone: period.timezone,
    },
    kpis: {
      totalOrders,
      pendingOrders: ordersByStatus.PENDING,
      completedOrders,
      cancelledOrders,
      refusedOrders,
      acceptanceRate,
      newCustomers,
      totalRevenue: pricedCompletedOrders > 0 ? (totalRevenueCents / 100).toFixed(2) : null,
      pricedCompletedOrders,
      pricedOrdersRatio,
    },
    ordersByStatus,
    ordersOverTime: Array.from(overTimeMap.values()).map((d) => ({
      date: d.date,
      orders: d.orders,
      completed: d.completed,
      revenue: d.hasPriced ? (d.revenueCents / 100).toFixed(2) : null,
    })),
    topProducts: Array.from(productMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
      .map((p) => ({
        productId: p.productId,
        productName: p.productName,
        quantity: p.quantity,
        revenue: p.hasPriced ? (p.revenueCents / 100).toFixed(2) : null,
      })),
    peakHours: Array.from(hourMap.entries())
      .map(([hour, count]) => ({ hour, orders: count }))
      .sort((a, b) => a.hour - b.hour),
  };
}

export async function getAnalyticsStats(query: {
  period?: string;
  from?: string;
  to?: string;
}) {
  const settings = await getCafeSettings();
  const tz = settings.timezone || 'Africa/Casablanca';
  const period: ResolvedPeriod = resolvePeriod(query.period, query.from, query.to, tz);

  const orders = await prisma.order.findMany({
    where: {
      createdAt: {
        gte: period.startUtc,
        lt: period.endUtc,
      },
    },
    include: {
      items: true,
      client: { select: { id: true, username: true, firstName: true, lastName: true } },
    },
  });

  const weekdayCounts = new Map<number, number>();
  const categoryMap = new Map<string, { categoryName: string; quantity: number }>();
  const clientMap = new Map<
    string,
    { clientId: string; username: string; firstName: string; lastName: string; orders: number }
  >();

  let withMatch = 0;
  let withoutMatch = 0;
  let cancelledCount = 0;

  for (const o of orders) {
    const localDt = DateTime.fromJSDate(o.arrivalAt, { zone: tz });
    weekdayCounts.set(localDt.weekday, (weekdayCounts.get(localDt.weekday) ?? 0) + 1);

    if (o.matchId) withMatch++;
    else withoutMatch++;

    if (o.status === 'CANCELLED') cancelledCount++;

    if (o.status !== 'REFUSED' && o.status !== 'CANCELLED') {
      for (const item of o.items) {
        const entry = categoryMap.get(item.categoryName) ?? {
          categoryName: item.categoryName,
          quantity: 0,
        };
        entry.quantity += item.quantity;
        categoryMap.set(item.categoryName, entry);
      }
    }

    const cEntry = clientMap.get(o.clientId) ?? {
      clientId: o.client.id,
      username: o.client.username,
      firstName: o.client.firstName,
      lastName: o.client.lastName,
      orders: 0,
    };
    cEntry.orders++;
    clientMap.set(o.clientId, cEntry);
  }

  const weekdayLabels = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

  return {
    period: {
      key: period.key,
      from: period.from,
      to: period.to,
      timezone: period.timezone,
    },
    cancellationRate: orders.length > 0 ? Number((cancelledCount / orders.length).toFixed(3)) : 0,
    ordersByWeekday: weekdayLabels.map((label, idx) => ({
      weekday: idx + 1,
      label,
      orders: weekdayCounts.get(idx + 1) ?? 0,
    })),
    topCategories: Array.from(categoryMap.values()).sort((a, b) => b.quantity - a.quantity),
    matchComparison: {
      withMatch,
      withoutMatch,
    },
    regularCustomers: Array.from(clientMap.values())
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 10),
  };
}
