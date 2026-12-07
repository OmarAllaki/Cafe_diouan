import type { OrderStatus } from '../../types/api';

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; classes: string }
> = {
  PENDING: {
    label: 'En attente',
    classes: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  },
  ACCEPTED: {
    label: 'Acceptée',
    classes: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  },
  REFUSED: {
    label: 'Refusée',
    classes: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  },
  PREPARING: {
    label: 'En préparation',
    classes: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  },
  READY: {
    label: 'Prête',
    classes: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  COMPLETED: {
    label: 'Terminée',
    classes: 'bg-teal-500/15 text-teal-200 border-teal-400/30',
  },
  CANCELLED: {
    label: 'Annulée',
    classes: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
  },
};

export function getOrderStatusLabel(status: OrderStatus): string {
  return STATUS_CONFIG[status]?.label ?? status;
}

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    classes: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${cfg.classes}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {cfg.label}
    </span>
  );
}
