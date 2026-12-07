import type { PeriodKey } from '../../services/adminApi';

interface PeriodFilterProps {
  period: PeriodKey;
  from: string;
  to: string;
  onPeriodChange: (period: PeriodKey) => void;
  onFromChange: (from: string) => void;
  onToChange: (to: string) => void;
}

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string }> = [
  { key: 'today', label: "Aujourd'hui" },
  { key: 'week', label: 'Cette semaine' },
  { key: 'month', label: 'Ce mois' },
  { key: 'year', label: 'Cette année' },
  { key: 'custom', label: 'Personnalisé' },
];

export function PeriodFilter({
  period,
  from,
  to,
  onPeriodChange,
  onFromChange,
  onToChange,
}: PeriodFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex flex-wrap rounded-xl border border-[#D4AF37]/20 bg-[#0B192C]/80 p-1">
        {PERIOD_OPTIONS.map((opt) => {
          const active = period === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onPeriodChange(opt.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                active
                  ? 'bg-[#D4AF37] text-[#0B192C] shadow-sm'
                  : 'text-[#F5EFE6]/75 hover:bg-white/5 hover:text-[#F5EFE6]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {period === 'custom' && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => onFromChange(e.target.value)}
            aria-label="Date de début"
            className="rounded-lg border border-[#D4AF37]/25 bg-[#0B192C] px-3 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none sm:text-sm"
          />
          <span className="text-xs text-[#F5EFE6]/60">au</span>
          <input
            type="date"
            value={to}
            onChange={(e) => onToChange(e.target.value)}
            aria-label="Date de fin"
            className="rounded-lg border border-[#D4AF37]/25 bg-[#0B192C] px-3 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none sm:text-sm"
          />
        </div>
      )}
    </div>
  );
}
