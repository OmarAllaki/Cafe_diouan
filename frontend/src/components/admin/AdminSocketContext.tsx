import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { getStoredToken, type OrderStatus } from '../../services/adminApi';

export interface OrderNewEvent {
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

export interface OrderStatusEvent {
  orderId: string;
  code: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  reason: string | null;
  actorType: string;
  updatedAt: string;
}

export interface AdminAlertItem {
  id: string;
  code: string;
  message: string;
  createdAt: string;
  read: boolean;
}

interface AdminSocketContextValue {
  connected: boolean;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  alerts: AdminAlertItem[];
  unreadCount: number;
  markAllAlertsRead: () => void;
  lastOrderEventAt: number;
  subscribeOrderEvents: (
    listener: (type: 'new' | 'status', payload: OrderNewEvent | OrderStatusEvent) => void
  ) => () => void;
}

const AdminSocketContext = createContext<AdminSocketContextValue | null>(null);

function playAlertChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playTone(587.33, now, 0.16);
    playTone(880, now + 0.14, 0.24);
  } catch {
    // Ignore autoplay / audio context restrictions
  }
}

export function AdminSocketProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alerts, setAlerts] = useState<AdminAlertItem[]>([]);
  const [lastOrderEventAt, setLastOrderEventAt] = useState(0);

  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const listenersRef = useRef<
    Set<(type: 'new' | 'status', payload: OrderNewEvent | OrderStatusEvent) => void>
  >(new Set());

  const subscribeOrderEvents = useCallback(
    (listener: (type: 'new' | 'status', payload: OrderNewEvent | OrderStatusEvent) => void) => {
      listenersRef.current.add(listener);
      return () => {
        listenersRef.current.delete(listener);
      };
    },
    []
  );

  const markAllAlertsRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    const socketUrl = import.meta.env.VITE_API_URL
      ? String(import.meta.env.VITE_API_URL).replace(/\/$/, '')
      : window.location.origin;

    const socket: Socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('order:new', (payload: OrderNewEvent) => {
      const displayMsg =
        payload.message ||
        `Nouvelle commande de ${payload.client.firstName} ${payload.client.lastName}`;

      if (soundEnabledRef.current) {
        playAlertChime();
      }

      toast.success(displayMsg, {
        duration: 6000,
        icon: '🔔',
        style: {
          background: '#0D2622',
          color: '#F5EFE6',
          border: '1px solid rgba(212, 175, 55, 0.5)',
        },
      });

      setAlerts((prev) => [
        {
          id: payload.orderId || `${Date.now()}`,
          code: payload.code,
          message: displayMsg,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...prev.slice(0, 19),
      ]);
      setLastOrderEventAt(Date.now());

      listenersRef.current.forEach((fn) => fn('new', payload));
    });

    socket.on('order:status', (payload: OrderStatusEvent) => {
      setLastOrderEventAt(Date.now());
      listenersRef.current.forEach((fn) => fn('status', payload));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <AdminSocketContext.Provider
      value={{
        connected,
        soundEnabled,
        setSoundEnabled,
        alerts,
        unreadCount,
        markAllAlertsRead,
        lastOrderEventAt,
        subscribeOrderEvents,
      }}
    >
      {children}
    </AdminSocketContext.Provider>
  );
}

export function useAdminSocket(): AdminSocketContextValue {
  const ctx = useContext(AdminSocketContext);
  if (!ctx) {
    throw new Error('useAdminSocket doit être utilisé dans AdminSocketProvider');
  }
  return ctx;
}
