import type { PeriodKey } from '../../services/adminApi';
import { useLanguage } from '../../context/LanguageContext';

interface PeriodFilterProps {
  period: PeriodKey;
  from: string;
  to: string;
  onPeriodChange: (period: PeriodKey) => void;
  onFromChange: (from: string) => void;
  onToChange: (to: string) => void;
}

const PERIOD_OPTIONS: Array<{ key: PeriodKey; labelFr: string; labelAr: string }> = [
  { key: 'today', labelFr: "Aujourd'hui", labelAr: 'اليوم' },
  { key: 'week', labelFr: 'Cette semaine', labelAr: 'هذا الأسبوع' },
  { key: 'month', labelFr: 'Ce mois', labelAr: 'هذا الشهر' },
  { key: 'year', labelFr: 'Cette année', labelAr: 'هذه السنة' },
  { key: 'custom', labelFr: 'Personnalisé', labelAr: 'مخصص' },
];

export function PeriodFilter({
  period,
  from,
  to,
  onPeriodChange,
  onFromChange,
  onToChange,
}: PeriodFilterProps) {
  const { t } = useLanguage();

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
              className={`pill-transition rounded-lg px-3 py-1.5 text-xs font-medium sm:text-sm ${
                active
                  ? 'bg-[#D4AF37] text-[#0B192C] shadow-sm'
                  : 'text-[#F5EFE6]/75 hover:bg-white/5 hover:text-[#F5EFE6]'
              }`}
            >
              {t(opt.labelFr, opt.labelAr)}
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
            aria-label={t('Date de début', 'تاريخ البداية')}
            className="rounded-lg border border-[#D4AF37]/25 bg-[#0B192C] px-3 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none sm:text-sm"
          />
          <span className="text-xs text-[#F5EFE6]/60">{t('au', 'إلى')}</span>
          <input
            type="date"
            value={to}
            onChange={(e) => onToChange(e.target.value)}
            aria-label={t('Date de fin', 'تاريخ النهاية')}
            className="rounded-lg border border-[#D4AF37]/25 bg-[#0B192C] px-3 py-1.5 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none sm:text-sm"
          />
        </div>
      )}
    </div>
  );
}
