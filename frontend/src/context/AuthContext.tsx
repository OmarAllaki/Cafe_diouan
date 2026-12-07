import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import toast from 'react-hot-toast';
import api, { getAccessToken, setAccessToken } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import type {
  AuthResponse,
  SocketNotificationEvent,
  SocketOrderStatusEvent,
  User,
} from '../types/api';

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  marketingOptIn?: boolean;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  unreadNotifications: number;
  setUnreadNotifications: (count: number | ((prev: number) => number)) => void;
  login: (identifier: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.get<{ unreadCount: number }>('/notifications', {
        params: { unreadOnly: true, limit: 1 },
      });
      setUnreadNotifications(res.data.unreadCount ?? 0);
    } catch {
      // Ignore silent notification count errors
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const res = await api.get<{ user: User }>('/auth/me');
      setUser(res.data.user);
      return res.data.user;
    } catch {
      setUser(null);
      setAccessToken(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        if (!getAccessToken()) {
          // Try silent refresh via httpOnly cookie
          try {
            const refreshRes = await api.post<{ accessToken: string }>('/auth/refresh');
            setAccessToken(refreshRes.data.accessToken);
          } catch {
            if (mounted) {
              setUser(null);
              setIsLoading(false);
            }
            return;
          }
        }

        const res = await api.get<{ user: User }>('/auth/me');
        if (mounted) {
          setUser(res.data.user);
        }
      } catch {
        if (mounted) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setUnreadNotifications(0);
      return;
    }

    fetchUnreadCount();
    const socket = connectSocket();
    if (!socket) return;

    const handleNotification = (payload: SocketNotificationEvent) => {
      setUnreadNotifications((prev) => prev + 1);
      if (user.role === 'CLIENT') {
        toast.success(`${payload.title} — ${payload.message}`, {
          duration: 5000,
        });
      }
    };

    const handleOrderStatus = (payload: SocketOrderStatusEvent) => {
      if (user.role === 'CLIENT') {
        window.dispatchEvent(
          new CustomEvent('diouan:order-status', { detail: payload })
        );
      }
    };

    socket.on('notification', handleNotification);
    socket.on('order:status', handleOrderStatus);

    return () => {
      socket.off('notification', handleNotification);
      socket.off('order:status', handleOrderStatus);
    };
  }, [user, fetchUnreadCount]);

  const login = useCallback(async (identifier: string, password: string): Promise<User> => {
    const res = await api.post<AuthResponse>('/auth/login', {
      identifier: identifier.trim(),
      password,
    });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const res = await api.post<AuthResponse>('/auth/register', payload);
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout network error
    } finally {
      setAccessToken(null);
      setUser(null);
      disconnectSocket();
      setUnreadNotifications(0);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      unreadNotifications,
      setUnreadNotifications,
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, isLoading, unreadNotifications, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider.');
  }
  return ctx;
}
