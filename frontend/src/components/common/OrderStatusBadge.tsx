import { useLanguage, type Lang } from '../../context/LanguageContext';
import type { OrderStatus } from '../../types/api';
import { translateOrderStatus } from '../../utils/translateCatalog';

const STATUS_CLASSES: Record<OrderStatus, string> = {
  PENDING: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  ACCEPTED: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  REFUSED: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  PREPARING: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  READY: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  COMPLETED: 'bg-teal-500/15 text-teal-200 border-teal-400/30',
  CANCELLED: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
};

export function getOrderStatusLabel(status: OrderStatus, lang: Lang = 'fr'): string {
  return translateOrderStatus(status, lang);
}

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { lang } = useLanguage();
  const classes =
    STATUS_CLASSES[status] ??
    'bg-slate-500/20 text-slate-300 border-slate-400/30';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${classes}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {translateOrderStatus(status, lang)}
    </span>
  );
}
