import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { OpeningHours, OpeningInterval, WeekdayKey } from '../../types/api';

const DAYS: { key: WeekdayKey; fr: string; ar: string }[] = [
  { key: 'monday', fr: 'Lundi', ar: 'الإثنين' },
  { key: 'tuesday', fr: 'Mardi', ar: 'الثلاثاء' },
  { key: 'wednesday', fr: 'Mercredi', ar: 'الأربعاء' },
  { key: 'thursday', fr: 'Jeudi', ar: 'الخميس' },
  { key: 'friday', fr: 'Vendredi', ar: 'الجمعة' },
  { key: 'saturday', fr: 'Samedi', ar: 'السبت' },
  { key: 'sunday', fr: 'Dimanche', ar: 'الأحد' },
];

const DEFAULT_FALLBACK_HOURS: OpeningHours = {
  monday: [{ open: '08:00', close: '23:00' }],
  tuesday: [{ open: '08:00', close: '23:00' }],
  wednesday: [{ open: '08:00', close: '23:00' }],
  thursday: [{ open: '08:00', close: '23:00' }],
  friday: [{ open: '08:00', close: '23:00' }],
  saturday: [{ open: '08:00', close: '23:00' }],
  sunday: [{ open: '08:00', close: '23:00' }],
};

function getCasablancaNow(date: Date): { weekday: WeekdayKey; minutes: number } {
  const weekdayRaw = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Casablanca',
    weekday: 'long',
  })
    .format(date)
    .toLowerCase();

  const weekday: WeekdayKey = DAYS.some((d) => d.key === weekdayRaw)
    ? (weekdayRaw as WeekdayKey)
    : 'monday';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Casablanca',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const normalizedHour = hour === 24 ? 0 : hour;

  return { weekday, minutes: normalizedHour * 60 + minute };
}

function parseTimeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function isOpenDuringIntervals(intervals: OpeningInterval[], nowMinutes: number): boolean {
  return intervals.some((interval) => {
    const start = parseTimeToMinutes(interval.open);
    const end = parseTimeToMinutes(interval.close);
    if (start === null || end === null) return false;
    if (end > start) {
      return nowMinutes >= start && nowMinutes < end;
    }
    if (end < start) {
      // Overnight interval (e.g. 08:00 - 01:00 or 20:00 - 02:00)
      return nowMinutes >= start || nowMinutes < end;
    }
    // 24h open (e.g. 00:00 - 00:00)
    return true;
  });
}

function hasAnyValidHours(hours?: OpeningHours): hours is OpeningHours {
  if (!hours || typeof hours !== 'object') return false;
  return DAYS.some((d) => Array.isArray(hours[d.key]) && hours[d.key].length > 0);
}

export default function OpeningHoursList({
  openingHours,
  compact = false,
  isLoading = false,
  onRetry,
}: {
  openingHours?: OpeningHours;
  compact?: boolean;
  isLoading?: boolean;
  onRetry?: () => void;
}) {
  const { t } = useLanguage();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const isUsingFallback = !hasAnyValidHours(openingHours);
  const effectiveHours = isUsingFallback ? DEFAULT_FALLBACK_HOURS : openingHours;

  const { weekday: todayKey, minutes: nowMinutes } = useMemo(
    () => getCasablancaNow(now),
    [now]
  );

  const isOpenNow = useMemo(() => {
    const todayIntervals = effectiveHours[todayKey] ?? [];
    return isOpenDuringIntervals(todayIntervals, nowMinutes);
  }, [effectiveHours, todayKey, nowMinutes]);

  if (isLoading && isUsingFallback) {
    return (
      <div className={compact ? 'space-y-2' : 'space-y-3'} aria-busy="true">
        {DAYS.map(({ key }) => (
          <div
            key={key}
            className="flex items-center justify-between gap-4 border-b border-white/5 pb-1.5 last:border-none last:pb-0"
          >
            <span className="h-3.5 w-20 animate-pulse rounded bg-white/10" />
            <span className="h-3.5 w-24 animate-pulse rounded bg-white/10" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Live Open/Closed status bar */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#BE9C79]/20 pb-3">
        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide ${
            isOpenNow
              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
              : 'border-rose-400/35 bg-rose-500/15 text-rose-300'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {isOpenNow && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isOpenNow ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
          </span>
          {isOpenNow
            ? t('Ouvert maintenant', 'مفتوح الآن')
            : t('Fermé', 'مغلق')}
        </span>

        {isUsingFallback && (
          <div className="flex items-center gap-2 text-[11px] text-[#C9C0B1]/85">
            <span>{t('Horaires habituels', 'الأوقات المعتادة')}</span>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded border border-[#BE9C79]/40 px-2 py-0.5 text-[10px] font-medium text-[#BE9C79] transition-colors hover:border-[#BE9C79] hover:bg-[#BE9C79]/15"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                {t('Actualiser', 'تحديث')}
              </button>
            )}
          </div>
        )}
      </div>

      <dl className={compact ? 'space-y-1.5 text-xs' : 'space-y-2 text-sm'}>
        {DAYS.map(({ key, fr, ar }) => {
          const intervals = effectiveHours[key] ?? [];
          const isToday = key === todayKey;

          return (
            <div
              key={key}
              className={`flex items-center justify-between gap-4 rounded-md px-2.5 py-1.5 transition-colors ${
                isToday
                  ? 'border border-[#BE9C79]/45 bg-[#BE9C79]/15 text-[#F5EFE6]'
                  : 'border-b border-white/5 last:border-none'
              }`}
            >
              <dt className="flex items-center gap-2 font-medium text-[#F5EFE6]">
                <span className={isToday ? 'font-semibold text-[#E8CA64]' : ''}>
                  {t(fr, ar)}
                </span>
                {isToday && (
                  <span className="rounded bg-[#BE9C79]/25 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#E8CA64]">
                    {t("Aujourd'hui", 'اليوم')}
                  </span>
                )}
              </dt>
              <dd
                className={`text-end ${
                  isToday ? 'font-semibold text-[#F5EFE6]' : 'text-[#C9C0B1]'
                }`}
              >
                {intervals.length === 0 ? (
                  <span className="text-rose-300/85">{t('Fermé', 'مغلق')}</span>
                ) : (
                  <span dir="ltr">
                    {intervals.map((i) => `${i.open} – ${i.close}`).join(' / ')}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
