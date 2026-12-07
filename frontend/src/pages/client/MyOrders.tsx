import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCheck,
  ClipboardList,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  translateOrderStatus,
  translateProduct,
} from '../../utils/translateCatalog';
import type {
  AppNotification,
  ClientOrder,
  NotificationsResponse,
  OrderStatus,
  PaginatedResponse,
  SocketOrderStatusEvent,
} from '../../types/api';
import OrderStatusBadge from '../../components/common/OrderStatusBadge';

const STATUS_FILTER_KEYS: Array<OrderStatus | 'ALL'> = [
  'ALL',
  'PENDING',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'COMPLETED',
  'REFUSED',
  'CANCELLED',
];

export default function MyOrders() {
  const { setUnreadNotifications } = useAuth();
  const { lang, t, isRtl } = useLanguage();
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<ClientOrder>>('/orders/my', {
        params: {
          limit: 50,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
        },
      });
      setOrders(res.data.items ?? []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get<NotificationsResponse>('/notifications', {
        params: { limit: 10 },
      });
      setNotifications(res.data.items ?? []);
      setUnreadNotifications(res.data.unreadCount ?? 0);
    } catch {
      // ignore
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleLiveStatus = (e: Event) => {
      const detail = (e as CustomEvent<SocketOrderStatusEvent>).detail;
      if (!detail) return;
      setOrders((prev) =>
        prev.map((order) =>
          order.id === detail.orderId
            ? {
                ...order,
                status: detail.toStatus,
                statusReason: detail.reason ?? order.statusReason,
                canCancel: detail.toStatus === 'PENDING',
              }
            : order
        )
      );
      loadNotifications();
    };

    window.addEventListener('diouan:order-status', handleLiveStatus);
    return () => {
      window.removeEventListener('diouan:order-status', handleLiveStatus);
    };
  }, [loadNotifications]);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      const res = await api.post<{ order: ClientOrder }>(
        `/orders/${orderId}/cancel`,
        {}
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.data.order : o))
      );
      toast.success(t('Commande annulée.', 'تم إلغاء الطلب.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Impossible d'annuler la commande.", 'تعذر إلغاء الطلب.')
        )
      );
    } finally {
      setCancellingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
      );
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            {t('Suivi en temps réel', 'تتبع مباشر وفوري')}
          </span>
          <h1 className="font-display mt-1 text-4xl font-bold text-[#F5EFE6]">
            {t('Mes Commandes', 'طلباتي')}
          </h1>
        </div>

        <Link
          to="/menu"
          className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
        >
          {t('Nouvelle pré-commande', 'طلب مسبق جديد')}
          <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
        </Link>
      </div>

      {/* Recent Notifications */}
      {notifications.some((n) => !n.readAt) && (
        <div className="gold-border-glow mb-8 rounded-2xl bg-[#0D2622]/85 p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
              <Bell className="h-4 w-4" />
              {t('Notifications récentes', 'الإشعارات الأخيرة')}
            </div>
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C9C0B1] hover:text-[#F5EFE6]"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {t('Tout marquer comme lu', 'تحديد الكل كمقروء')}
            </button>
          </div>
          <div className="space-y-2">
            {notifications
              .filter((n) => !n.readAt)
              .slice(0, 4)
              .map((notif) => (
                <div
                  key={notif.id}
                  className="rounded-xl border border-[#D4AF37]/20 bg-[#0B192C]/80 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-semibold text-[#F5EFE6]">{notif.title} : </span>
                  <span className="text-[#C9C0B1]">{notif.message}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Status Filters */}
      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_FILTER_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
              statusFilter === key
                ? 'bg-[#D4AF37] font-semibold text-[#0B192C]'
                : 'border border-white/15 bg-[#0D2622]/60 text-[#C9C0B1] hover:border-[#D4AF37]/50 hover:text-[#F5EFE6]'
            }`}
          >
            {key === 'ALL'
              ? t('Toutes', 'الكل')
              : translateOrderStatus(key, lang)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-white/10 bg-[#0D2622]/50"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="gold-border-glow flex flex-col items-center rounded-2xl bg-[#0D2622]/60 p-12 text-center">
          <ClipboardList className="mb-3 h-11 w-11 text-[#D4AF37]/70" />
          <p className="font-display text-2xl font-semibold text-[#F5EFE6]">
            {t('Aucune commande trouvée', 'لم يتم العثور على أي طلب')}
          </p>
          <p className="mt-1 text-sm text-[#C9C0B1]">
            {t(
              "Vous n'avez pas encore de pré-commande pour ce filtre.",
              'لا توجد لديك أي طلبات مسبقة ضمن هذا التصنيف بعد.'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const arrivalLabel = new Date(order.arrivalAt).toLocaleString(
              lang === 'ar' ? 'ar-MA' : 'fr-FR',
              {
                timeZone: 'Africa/Casablanca',
                dateStyle: 'medium',
                timeStyle: 'short',
              }
            );

            return (
              <div
                key={order.id}
                className="gold-border-glow rounded-2xl bg-[#0D2622]/75 p-5 transition-all"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span dir="ltr" className="font-mono text-base font-bold text-[#D4AF37]">
                        {order.code}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-[#C9C0B1]">
                      <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {t('Arrivée prévue :', 'الوصول المتوقع :')}{' '}
                      <strong className="text-[#F5EFE6]">{arrivalLabel}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {order.status === 'PENDING' && order.canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => handleCancel(order.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {cancellingId === order.id
                          ? t('Annulation...', 'جارٍ الإلغاء...')
                          : t('Annuler', 'إلغاء')}
                      </button>
                    )}

                    <Link
                      to={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#0B192C] px-3.5 py-2 text-xs font-semibold text-[#F5EFE6] hover:border-[#D4AF37]"
                    >
                      {t('Détails', 'التفاصيل')}
                      <ArrowRight
                        className={`h-3.5 w-3.5 text-[#D4AF37] ${isRtl ? 'rotate-180' : ''}`}
                      />
                    </Link>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {order.items.map((item) => (
                    <span
                      key={item.id}
                      className="rounded-lg border border-white/10 bg-[#0B192C]/80 px-2.5 py-1 text-xs text-[#F5EFE6]"
                    >
                      {item.quantity}× {translateProduct(item.productName, lang)}
                    </span>
                  ))}
                </div>

                {order.statusReason && (
                  <p className="mt-3 text-xs text-rose-200">
                    {t('Motif :', 'السبب :')} {order.statusReason}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
