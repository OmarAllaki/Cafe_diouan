import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MessageSquare,
  Users,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiErrorMessage } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { translateCategory, translateProduct } from '../../utils/translateCatalog';
import type { ClientOrder, SocketOrderStatusEvent } from '../../types/api';
import OrderStatusBadge, {
  getOrderStatusLabel,
} from '../../components/common/OrderStatusBadge';

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { lang, t, isRtl } = useLanguage();
  const [order, setOrder] = useState<ClientOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get<{ order: ClientOrder }>(`/orders/${id}`);
      setOrder(res.data.order);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    const handleLiveStatus = (e: Event) => {
      const detail = (e as CustomEvent<SocketOrderStatusEvent>).detail;
      if (detail && detail.orderId === id) {
        loadOrder();
      }
    };
    window.addEventListener('diouan:order-status', handleLiveStatus);
    return () => {
      window.removeEventListener('diouan:order-status', handleLiveStatus);
    };
  }, [id, loadOrder]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await api.post<{ order: ClientOrder }>(
        `/orders/${order.id}/cancel`,
        {}
      );
      setOrder((prev) => (prev ? { ...prev, ...res.data.order } : res.data.order));
      toast.success(t('Commande annulée.', 'تم إلغاء الطلب.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Impossible d'annuler la commande.", 'تعذر إلغاء الطلب.')
        )
      );
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#0D2622]/50" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#F5EFE6]">
          {t('Commande introuvable', 'الطلب غير موجود')}
        </h1>
        <Link
          to="/orders"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B192C]"
        >
          {t('Retour à mes commandes', 'العودة إلى طلباتي')}
        </Link>
      </div>
    );
  }

  const locale = lang === 'ar' ? 'ar-MA' : 'fr-FR';
  const arrivalFormatted = new Date(order.arrivalAt).toLocaleString(locale, {
    timeZone: 'Africa/Casablanca',
    dateStyle: 'full',
    timeStyle: 'short',
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/orders"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-[#D4AF37] hover:underline"
      >
        <ArrowLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
        {t('Retour à mes commandes', 'العودة إلى طلباتي')}
      </Link>

      <div className="gold-border-glow rounded-2xl bg-[#0D2622]/80 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C9C0B1]">
              {t('Pré-commande', 'طلب مسبق')}
            </span>
            <h1
              dir="ltr"
              className="font-mono mt-1 text-2xl font-bold text-[#D4AF37] sm:text-3xl"
            >
              {order.code}
            </h1>
            <div className="mt-3">
              <OrderStatusBadge status={order.status} />
            </div>
          </div>

          {order.status === 'PENDING' && order.canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              {cancelling
                ? t('Annulation...', 'جارٍ الإلغاء...')
                : t('Annuler la commande', 'إلغاء الطلب')}
            </button>
          )}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-4 text-sm">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#C9C0B1]">
              <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
              {t('Arrivée prévue', 'الوصول المتوقع')}
            </div>
            <p className="mt-1 font-semibold text-[#F5EFE6]">{arrivalFormatted}</p>
          </div>

          {order.partySize && (
            <div className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-4 text-sm">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#C9C0B1]">
                <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
                {t('Personnes', 'عدد الأشخاص')}
              </div>
              <p className="mt-1 font-semibold text-[#F5EFE6]">
                {t(
                  `${order.partySize} personne${order.partySize > 1 ? 's' : ''}`,
                  order.partySize === 1
                    ? 'شخص واحد'
                    : order.partySize === 2
                    ? 'شخصان'
                    : `${order.partySize} أشخاص`
                )}
              </p>
            </div>
          )}
        </div>

        {order.clientNote && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#0B192C]/70 p-4 text-sm text-[#C9C0B1]">
            <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
            <div>
              <span className="font-semibold text-[#F5EFE6]">
                {t('Votre note :', 'ملاحظتك :')}{' '}
              </span>
              {order.clientNote}
            </div>
          </div>
        )}

        {order.statusReason && (
          <div className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            <strong>{t('Motif :', 'السبب :')} </strong>
            {order.statusReason}
          </div>
        )}

        {/* Items */}
        <div className="mt-8">
          <h2 className="font-display mb-4 text-2xl font-bold text-[#F5EFE6]">
            {t('Produits commandés', 'المنتجات المطلوبة')}
          </h2>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0B192C]/75 px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-[#F5EFE6]">
                    {translateProduct(item.productName, lang)}
                  </p>
                  <p className="text-xs text-[#C9C0B1]">
                    {translateCategory(item.categoryName, lang)}
                  </p>
                  {item.note && (
                    <p className="mt-1 text-xs text-[#D4AF37]">
                      {t('Note :', 'ملاحظة :')} {item.note}
                    </p>
                  )}
                </div>
                <span className="rounded-lg bg-[#D4AF37]/15 px-3 py-1 text-sm font-bold text-[#D4AF37]">
                  × {item.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Status History */}
        {order.statusHistory && order.statusHistory.length > 0 && (
          <div className="mt-8">
            <h2 className="font-display mb-4 flex items-center gap-2 text-2xl font-bold text-[#F5EFE6]">
              <Clock className="h-5 w-5 text-[#D4AF37]" />
              {t('Historique', 'سجل الحالة')}
            </h2>
            <ol className="space-y-3 border-s border-[#D4AF37]/30 ps-4">
              {order.statusHistory.map((entry, idx) => (
                <li key={idx} className="text-sm">
                  <div className="font-semibold text-[#F5EFE6]">
                    {getOrderStatusLabel(entry.toStatus, lang)}
                  </div>
                  <div className="text-xs text-[#C9C0B1]">
                    {new Date(entry.createdAt).toLocaleString(locale, {
                      timeZone: 'Africa/Casablanca',
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                    {entry.reason ? ` — ${entry.reason}` : ''}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
