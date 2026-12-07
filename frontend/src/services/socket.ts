import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from './api';

let socketInstance: Socket | null = null;

function resolveSocketUrl(): string | undefined {
  const envSocket = import.meta.env.VITE_SOCKET_URL as string | undefined;
  if (envSocket && envSocket.trim().length > 0) {
    return envSocket.trim();
  }
  const envApi = import.meta.env.VITE_API_URL as string | undefined;
  if (envApi && envApi.trim().length > 0) {
    return envApi.trim().replace(/\/$/, '');
  }
  return undefined; // Uses current origin (proxied via Vite /socket.io)
}

export function connectSocket(tokenOverride?: string): Socket | null {
  const token = tokenOverride ?? getAccessToken();
  if (!token) {
    return null;
  }

  if (socketInstance) {
    if (socketInstance.connected) {
      return socketInstance;
    }
    socketInstance.auth = { token };
    socketInstance.connect();
    return socketInstance;
  }

  const url = resolveSocketUrl();
  socketInstance = io(url, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  });

  return socketInstance;
}

export function getSocket(): Socket | null {
  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
