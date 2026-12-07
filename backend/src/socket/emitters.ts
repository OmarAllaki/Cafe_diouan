import type { Server } from 'socket.io';
import type { ActorType, NotificationType, OrderStatus } from '@prisma/client';

let ioInstance: Server | null = null;

export function setSocketServer(io: Server): void {
  ioInstance = io;
}

export function getSocketServer(): Server | null {
  return ioInstance;
}

export interface OrderNewPayload {
  orderId: string;
  code: string;
  client: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
  };
  arrivalAt: string;
  itemsCount: number;
  message: string;
}

export interface OrderStatusPayload {
  orderId: string;
  code: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  reason: string | null;
  actorType: ActorType;
  updatedAt: string;
}

export interface NotificationPayload {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: unknown;
  createdAt: string;
}

export function emitOrderNew(payload: OrderNewPayload): void {
  ioInstance?.to('admins').emit('order:new', payload);
}

export function emitOrderStatus(clientId: string, payload: OrderStatusPayload): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${clientId}`).to('admins').emit('order:status', payload);
}

export function emitNotification(userId: string, payload: NotificationPayload): void {
  ioInstance?.to(`user:${userId}`).emit('notification', payload);
}
