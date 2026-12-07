import { ActorType, NotificationType, OrderStatus, Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { prisma } from '../../lib/prisma';
import { conflict, notFound, unprocessable } from '../../lib/errors';
import { getCafeSettings } from '../settings/settings.service';
import { validateArrivalAt } from '../../utils/openingHours';
import { formatOrderCode, getLocalOrderDateKey } from '../../utils/orderCode';
import { computeCanCancel, toAdminOrder, toClientOrder } from '../../serializers';
import { emitOrderNew, emitOrderStatus } from '../../socket/emitters';
import { createAndEmitNotification, notifyActiveAdmins } from '../notifications/notifications.service';
import { ACTIVE_ORDER_STATUSES, assertValidTransition } from './orders.stateMachine';

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
  note?: string;
}

export interface CreateOrderInput {
  arrivalAt: string;
  partySize?: number;
  clientNote?: string;
  items: CreateOrderItemInput[];
}

function buildClientNotificationContent(
  status: OrderStatus,
  code: string,
  arrivalAt: Date,
  timezone: string,
  reason?: string | null
): { type: NotificationType; title: string; message: string } | null {
  const dt = DateTime.fromJSDate(arrivalAt, { zone: timezone });
  const dateStr = dt.toFormat('dd/MM/yyyy');
  const timeStr = dt.toFormat('HH:mm');
  const reasonSuffix = reason ? ` Motif : ${reason}` : '';

  switch (status) {
    case 'ACCEPTED':
      return {
        type: 'ORDER_ACCEPTED',
        title: 'Commande acceptée',
        message: `Votre commande ${code} est acceptée. Nous vous attendons le ${dateStr} à ${timeStr}.`,
      };
    case 'REFUSED':
      return {
        type: 'ORDER_REFUSED',
        title: 'Commande refusée',
        message: `Votre commande ${code} a été refusée.${reasonSuffix}`,
      };
    case 'PREPARING':
      return {
        type: 'ORDER_PREPARING',
        title: 'Commande en préparation',
        message: `Votre commande ${code} est en cours de préparation.`,
      };
    case 'READY':
      return {
        type: 'ORDER_READY',
        title: 'Commande prête',
        message: `Votre commande ${code} est prête, à tout de suite !`,
      };
    case 'COMPLETED':
      return {
        type: 'ORDER_COMPLETED',
        title: 'Merci !',
        message: 'Merci pour votre visite au Café Diouan.',
      };
    case 'CANCELLED':
      return {
        type: 'ORDER_CANCELLED',
        title: 'Commande annulée',
        message: `Votre commande ${code} a été annulée.${reasonSuffix}`,
      };
    default:
      return null;
  }
}

export async function createClientOrder(clientId: string, input: CreateOrderInput) {
  if (!input.items || input.items.length === 0) {
    throw unprocessable('EMPTY_ORDER', 'Votre panier est vide.');
  }

  const settings = await getCafeSettings();
  const arrivalDate = new Date(input.arrivalAt);
  if (Number.isNaN(arrivalDate.getTime())) {
    throw unprocessable('VALIDATION_ERROR', 'Date d’arrivée invalide.');
  }

  const arrivalValidation = validateArrivalAt(arrivalDate, settings);
  if (!arrivalValidation.valid) {
    if (arrivalValidation.statusCode === 409) {
      throw conflict(arrivalValidation.code, arrivalValidation.message);
    }
    throw unprocessable(arrivalValidation.code, arrivalValidation.message);
  }

  const activeCount = await prisma.order.count({
    where: {
      clientId,
      status: { in: ACTIVE_ORDER_STATUSES },
    },
  });
  if (activeCount >= 3) {
    throw conflict(
      'TOO_MANY_ACTIVE_ORDERS',
      'Vous avez déjà 3 commandes actives en cours.'
    );
  }

  // Merge duplicate product lines
  const mergedMap = new Map<string, { productId: string; quantity: number; notes: string[] }>();
  for (const item of input.items) {
    const existing = mergedMap.get(item.productId);
    if (existing) {
      existing.quantity += item.quantity;
      if (item.note?.trim()) existing.notes.push(item.note.trim());
    } else {
      mergedMap.set(item.productId, {
        productId: item.productId,
        quantity: item.quantity,
        notes: item.note?.trim() ? [item.note.trim()] : [],
      });
    }
  }

  const mergedItems = Array.from(mergedMap.values());
  let totalQuantity = 0;
  for (const item of mergedItems) {
    if (item.quantity < 1 || item.quantity > 50) {
      throw unprocessable('VALIDATION_ERROR', 'La quantité par produit doit être comprise entre 1 et 50.');
    }
    totalQuantity += item.quantity;
  }

  if (totalQuantity < 1) {
    throw unprocessable('EMPTY_ORDER', 'Votre panier est vide.');
  }
  if (totalQuantity > settings.maxItemsPerOrder) {
    throw unprocessable(
      'VALIDATION_ERROR',
      `Une commande ne peut pas dépasser ${settings.maxItemsPerOrder} articles au total.`
    );
  }

  const productIds = mergedItems.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { category: true },
  });
  const productById = new Map(products.map((p) => [p.id, p]));

  const unavailableIds: string[] = [];
  for (const pid of productIds) {
    const p = productById.get(pid);
    if (!p || p.isArchived || !p.isAvailable || !p.category.isActive) {
      unavailableIds.push(pid);
    }
  }
  if (unavailableIds.length > 0) {
    throw unprocessable(
      'PRODUCT_UNAVAILABLE',
      'Certains produits ne sont plus disponibles.',
      { productIds: unavailableIds }
    );
  }

  // Snapshot prices internally
  let allHavePrices = true;
  let totalCents = 0;
  const orderItemsData = mergedItems.map((item) => {
    const product = productById.get(item.productId)!;
    const unitPriceDecimal = product.price;
    let lineTotalDecimal: Prisma.Decimal | null = null;
    if (unitPriceDecimal !== null) {
      const unitNum = Number(unitPriceDecimal);
      const lineNum = unitNum * item.quantity;
      lineTotalDecimal = new Prisma.Decimal(lineNum.toFixed(2));
      totalCents += Math.round(lineNum * 100);
    } else {
      allHavePrices = false;
    }

    return {
      productId: product.id,
      productName: product.name,
      categoryName: product.category.name,
      unitPrice: unitPriceDecimal,
      quantity: item.quantity,
      lineTotal: lineTotalDecimal,
      note: item.notes.length > 0 ? item.notes.join(' | ') : null,
    };
  });

  const totalAmount = allHavePrices ? new Prisma.Decimal((totalCents / 100).toFixed(2)) : null;

  // Match within [arrivalAt - 2h, arrivalAt + 1h]
  const windowStart = new Date(arrivalDate.getTime() - 2 * 60 * 60 * 1000);
  const windowEnd = new Date(arrivalDate.getTime() + 1 * 60 * 60 * 1000);
  const candidateMatches = await prisma.match.findMany({
    where: {
      isHidden: false,
      kickoffAt: {
        gte: windowStart,
        lte: windowEnd,
      },
    },
  });

  let matchedMatchId: string | null = null;
  if (candidateMatches.length > 0) {
    candidateMatches.sort(
      (a, b) =>
        Math.abs(a.kickoffAt.getTime() - arrivalDate.getTime()) -
        Math.abs(b.kickoffAt.getTime() - arrivalDate.getTime())
    );
    matchedMatchId = candidateMatches[0].id;
  }

  const dateKey = getLocalOrderDateKey(arrivalDate, settings.timezone);
  const prefix = `DIO-${dateKey}-`;

  let createdOrder = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      createdOrder = await prisma.$transaction(async (tx) => {
        const lastOrder = await tx.order.findFirst({
          where: { code: { startsWith: prefix } },
          orderBy: { code: 'desc' },
          select: { code: true },
        });
        let nextSeq = 1;
        if (lastOrder) {
          const seqPart = lastOrder.code.slice(prefix.length);
          const parsed = Number.parseInt(seqPart, 10);
          if (Number.isFinite(parsed)) nextSeq = parsed + 1;
        }
        const code = formatOrderCode(dateKey, nextSeq + attempt);

        return tx.order.create({
          data: {
            code,
            clientId,
            status: 'PENDING',
            arrivalAt: arrivalDate,
            partySize: input.partySize ?? null,
            clientNote: input.clientNote?.trim() || null,
            totalAmount,
            matchId: matchedMatchId,
            items: {
              create: orderItemsData,
            },
            statusHistory: {
              create: {
                fromStatus: null,
                toStatus: 'PENDING',
                actorType: 'CLIENT',
                actorId: clientId,
              },
            },
          },
          include: {
            items: true,
            match: true,
            client: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        });
      });
      break;
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002' &&
        attempt < 4
      ) {
        continue;
      }
      throw err;
    }
  }

  if (!createdOrder) {
    throw conflict('CONFLICT', 'Impossible de générer un code de commande unique.');
  }

  const clientFullName = `${createdOrder.client.firstName} ${createdOrder.client.lastName}`;
  const arrivalDt = DateTime.fromJSDate(createdOrder.arrivalAt, { zone: settings.timezone });

  emitOrderNew({
    orderId: createdOrder.id,
    code: createdOrder.code,
    client: createdOrder.client,
    arrivalAt: createdOrder.arrivalAt.toISOString(),
    itemsCount: createdOrder.items.reduce((acc, it) => acc + it.quantity, 0),
    message: `Nouvelle commande de ${clientFullName}`,
  });

  await notifyActiveAdmins({
    type: 'ORDER_NEW',
    title: `Nouvelle commande ${createdOrder.code}`,
    message: `Nouvelle commande de ${clientFullName} pour le ${arrivalDt.toFormat('dd/MM/yyyy')} à ${arrivalDt.toFormat('HH:mm')}.`,
    data: {
      orderId: createdOrder.id,
      orderCode: createdOrder.code,
      status: 'PENDING',
    },
  });

  return toClientOrder(createdOrder, settings);
}

export async function listClientOrders(
  clientId: string,
  options: { status?: OrderStatus; page: number; limit: number }
) {
  const settings = await getCafeSettings();
  const where: Prisma.OrderWhereInput = {
    clientId,
    ...(options.status ? { status: options.status } : {}),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { items: true, match: true },
      orderBy: { createdAt: 'desc' },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: orders.map((o) => toClientOrder(o, settings)),
    pagination: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / options.limit)),
    },
  };
}

export async function getClientOrderDetail(clientId: string, orderId: string) {
  const settings = await getCafeSettings();
  const order = await prisma.order.findFirst({
    where: { id: orderId, clientId },
    include: {
      items: true,
      match: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!order) {
    throw notFound('Commande introuvable.');
  }

  return toClientOrder(order, settings);
}

export async function cancelClientOrder(
  clientId: string,
  orderId: string,
  reason?: string
) {
  const settings = await getCafeSettings();
  const order = await prisma.order.findFirst({
    where: { id: orderId, clientId },
    include: {
      items: true,
      match: true,
      client: {
        select: { id: true, firstName: true, lastName: true },
      },
    },
  });

  if (!order) {
    throw notFound('Commande introuvable.');
  }

  if (!computeCanCancel(order, settings)) {
    throw conflict(
      'CANCELLATION_NOT_ALLOWED',
      'Cette commande ne peut plus être annulée.'
    );
  }

  const now = new Date();
  const trimmedReason = reason?.trim() || null;

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        statusReason: trimmedReason,
        cancelledAt: now,
      },
      include: {
        items: true,
        match: true,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: 'CANCELLED',
        actorType: 'CLIENT',
        actorId: clientId,
        reason: trimmedReason,
      },
    });

    return res;
  });

  emitOrderStatus(clientId, {
    orderId: updated.id,
    code: updated.code,
    fromStatus: order.status,
    toStatus: 'CANCELLED',
    reason: trimmedReason,
    actorType: 'CLIENT',
    updatedAt: now.toISOString(),
  });

  await notifyActiveAdmins({
    type: 'ORDER_CANCELLED',
    title: `Commande ${updated.code} annulée`,
    message: `${order.client.firstName} ${order.client.lastName} a annulé la commande ${updated.code}.`,
    data: {
      orderId: updated.id,
      orderCode: updated.code,
      status: 'CANCELLED',
    },
  });

  return toClientOrder(updated, settings);
}

export async function listAdminOrders(options: {
  status?: OrderStatus;
  date?: string;
  from?: string;
  to?: string;
  search?: string;
  page: number;
  limit: number;
}) {
  const settings = await getCafeSettings();
  const tz = settings.timezone || 'Africa/Casablanca';

  const arrivalFilter: Prisma.DateTimeFilter = {};
  if (options.date) {
    const start = DateTime.fromISO(options.date, { zone: tz }).startOf('day');
    arrivalFilter.gte = start.toUTC().toJSDate();
    arrivalFilter.lt = start.plus({ days: 1 }).toUTC().toJSDate();
  } else {
    if (options.from) {
      arrivalFilter.gte = DateTime.fromISO(options.from, { zone: tz }).startOf('day').toUTC().toJSDate();
    }
    if (options.to) {
      arrivalFilter.lt = DateTime.fromISO(options.to, { zone: tz }).startOf('day').plus({ days: 1 }).toUTC().toJSDate();
    }
  }

  const where: Prisma.OrderWhereInput = {
    ...(options.status ? { status: options.status } : {}),
    ...(options.date || options.from || options.to ? { arrivalAt: arrivalFilter } : {}),
    ...(options.search
      ? {
          OR: [
            { code: { contains: options.search, mode: 'insensitive' } },
            { client: { firstName: { contains: options.search, mode: 'insensitive' } } },
            { client: { lastName: { contains: options.search, mode: 'insensitive' } } },
            { client: { username: { contains: options.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: true,
        match: true,
        client: { include: { customerProfile: true } },
      },
      orderBy: [{ arrivalAt: 'asc' }, { createdAt: 'desc' }],
      skip: (options.page - 1) * options.limit,
      take: options.limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: orders.map((o) => toAdminOrder(o)),
    pagination: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / options.limit)),
    },
  };
}

export async function getAdminOrderDetail(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      match: true,
      client: { include: { customerProfile: true } },
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!order) {
    throw notFound('Commande introuvable.');
  }

  return toAdminOrder(order);
}

export async function updateOrderStatusByAdmin(
  adminId: string,
  orderId: string,
  nextStatus: OrderStatus,
  reason?: string
) {
  const settings = await getCafeSettings();
  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      match: true,
      client: { include: { customerProfile: true } },
    },
  });

  if (!existing) {
    throw notFound('Commande introuvable.');
  }

  assertValidTransition(existing.status, nextStatus);

  const now = new Date();
  const trimmedReason = reason?.trim() || null;

  const updated = await prisma.$transaction(async (tx) => {
    const data: Prisma.OrderUpdateInput = {
      status: nextStatus,
      ...(nextStatus === 'ACCEPTED' ? { acceptedAt: now } : {}),
      ...(nextStatus === 'READY' ? { readyAt: now } : {}),
      ...(nextStatus === 'COMPLETED' ? { completedAt: now } : {}),
      ...(nextStatus === 'CANCELLED' ? { cancelledAt: now, statusReason: trimmedReason } : {}),
      ...(nextStatus === 'REFUSED' ? { statusReason: trimmedReason } : {}),
    };

    const res = await tx.order.update({
      where: { id: existing.id },
      data,
      include: {
        items: true,
        match: true,
        client: { include: { customerProfile: true } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: existing.id,
        fromStatus: existing.status,
        toStatus: nextStatus,
        actorType: 'ADMIN' as ActorType,
        actorId: adminId,
        reason: trimmedReason,
      },
    });

    // Reload status history to include the just-inserted row
    return tx.order.findUniqueOrThrow({
      where: { id: res.id },
      include: {
        items: true,
        match: true,
        client: { include: { customerProfile: true } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });
  });

  emitOrderStatus(existing.clientId, {
    orderId: updated.id,
    code: updated.code,
    fromStatus: existing.status,
    toStatus: nextStatus,
    reason: trimmedReason,
    actorType: 'ADMIN',
    updatedAt: now.toISOString(),
  });

  const notifContent = buildClientNotificationContent(
    nextStatus,
    updated.code,
    updated.arrivalAt,
    settings.timezone,
    trimmedReason
  );

  if (notifContent) {
    await createAndEmitNotification({
      userId: existing.clientId,
      type: notifContent.type,
      title: notifContent.title,
      message: notifContent.message,
      data: {
        orderId: updated.id,
        orderCode: updated.code,
        status: nextStatus,
      },
    });
  }

  return toAdminOrder(updated);
}
