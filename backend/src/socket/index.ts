import http from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { verifyAccessToken } from '../lib/jwt';
import { prisma } from '../lib/prisma';
import { setSocketServer } from './emitters';

export function initSocketIO(httpServer: http.Server): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token || typeof token !== 'string') {
        next(new Error('Authentication error'));
        return;
      }

      const payload = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        include: { role: true },
      });

      if (!user || !user.isActive) {
        next(new Error('Authentication error'));
        return;
      }

      socket.data.user = {
        id: user.id,
        role: user.role.name,
        username: user.username,
      };
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { id: string; role: string; username: string } | undefined;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.join(`user:${user.id}`);
    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      socket.join('admins');
    }
  });

  setSocketServer(io);
  return io;
}
