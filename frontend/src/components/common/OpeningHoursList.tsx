import type { OpeningHours, WeekdayKey } from '../../types/api';

const DAYS: { key: WeekdayKey; label: string }[] = [
  { key: 'monday', label: 'Lundi' },
  { key: 'tuesday', label: 'Mardi' },
  { key: 'wednesday', label: 'Mercredi' },
  { key: 'thursday', label: 'Jeudi' },
  { key: 'friday', label: 'Vendredi' },
  { key: 'saturday', label: 'Samedi' },
  { key: 'sunday', label: 'Dimanche' },
];

export default function OpeningHoursList({
  openingHours,
  compact = false,
}: {
  openingHours?: OpeningHours;
  compact?: boolean;
}) {
  if (!openingHours) {
    return (
      <p className="text-sm text-[#C9C0B1]">
        Horaires en cours de chargement...
      </p>
    );
  }

  return (
    <dl className={compact ? 'space-y-1.5 text-xs' : 'space-y-2.5 text-sm'}>
      {DAYS.map(({ key, label }) => {
        const intervals = openingHours[key] ?? [];
        return (
          <div
            key={key}
            className="flex items-center justify-between gap-4 border-b border-white/5 pb-1.5 last:border-none last:pb-0"
          >
            <dt className="font-medium text-[#F5EFE6]">{label}</dt>
            <dd className="text-right text-[#C9C0B1]">
              {intervals.length === 0 ? (
                <span className="text-rose-300/80">Fermé</span>
              ) : (
                intervals.map((i) => `${i.open} – ${i.close}`).join(' / ')
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
