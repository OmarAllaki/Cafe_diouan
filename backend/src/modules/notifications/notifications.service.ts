import { NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { notFound } from '../../lib/errors';
import { emitNotification } from '../../socket/emitters';

export async function createAndEmitNotification(params: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Prisma.InputJsonValue;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      data: params.data,
    },
  });

  emitNotification(params.userId, {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    data: notification.data,
    createdAt: notification.createdAt.toISOString(),
  });

  return notification;
}

export async function notifyActiveAdmins(params: {
  type: NotificationType;
  title: string;
  message: string;
  data?: Prisma.InputJsonValue;
}) {
  const admins = await prisma.user.findMany({
    where: {
      isActive: true,
      role: {
        name: { in: ['ADMIN', 'SUPER_ADMIN'] },
      },
    },
    select: { id: true },
  });

  await Promise.all(
    admins.map((admin) =>
      createAndEmitNotification({
        userId: admin.id,
        type: params.type,
        title: params.title,
        message: params.message,
        data: params.data,
      })
    )
  );
}

export async function listUserNotifications(
  userId: string,
  options: { unreadOnly?: boolean; page: number; limit: number }
) {
  const where: Prisma.NotificationWhereInput = {
    userId,
    ...(options.unreadOnly ? { readAt: null } : {}),
  };

  const [items, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  return {
    items: items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      data: n.data,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadCount,
    pagination: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / options.limit)),
    },
  };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!existing) {
    throw notFound('Notification introuvable.');
  }

  const updated = existing.readAt
    ? existing
    : await prisma.notification.update({
        where: { id: notificationId },
        data: { readAt: new Date() },
      });

  return {
    id: updated.id,
    type: updated.type,
    title: updated.title,
    message: updated.message,
    data: updated.data,
    readAt: updated.readAt?.toISOString() ?? null,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { updated: result.count };
}
