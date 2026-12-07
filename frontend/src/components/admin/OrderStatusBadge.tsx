import type { OrderStatus } from '../../services/adminApi';
import { useLanguage } from '../../context/LanguageContext';
import { translateOrderStatus } from '../../utils/translateCatalog';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  PENDING: {
    label: 'En attente',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    dotClass: 'bg-amber-400',
  },
  ACCEPTED: {
    label: 'Acceptée',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    dotClass: 'bg-sky-400',
  },
  PREPARING: {
    label: 'En préparation',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
    dotClass: 'bg-indigo-400',
  },
  READY: {
    label: 'Prête',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    dotClass: 'bg-emerald-400',
  },
  COMPLETED: {
    label: 'Terminée',
    badgeClass: 'bg-teal-500/15 text-teal-200 border-teal-400/30',
    dotClass: 'bg-teal-400',
  },
  REFUSED: {
    label: 'Refusée',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
    dotClass: 'bg-rose-400',
  },
  CANCELLED: {
    label: 'Annulée',
    badgeClass: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
    dotClass: 'bg-slate-400',
  },
};

interface OrderStatusBadgeProps {
  status: OrderStatus;
  size?: 'sm' | 'md';
}

export function OrderStatusBadge({ status, size = 'sm' }: OrderStatusBadgeProps) {
  const { lang } = useLanguage();
  const meta = ORDER_STATUS_META[status] ?? {
    label: status,
    badgeClass: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
    dotClass: 'bg-slate-400',
  };
  const label = translateOrderStatus(status, lang) || meta.label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      } ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {label}
    </span>
  );
}
