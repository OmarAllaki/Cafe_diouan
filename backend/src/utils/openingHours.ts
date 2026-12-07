import { DateTime } from 'luxon';

export interface TimeInterval {
  open: string;  // "HH:mm"
  close: string; // "HH:mm"
}

export type WeekdayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type OpeningHoursMap = Partial<Record<WeekdayKey, TimeInterval[]>>;

export interface OpeningSettings {
  timezone: string;
  openingHours: unknown;
  acceptingOrders: boolean;
  orderMinLeadMinutes: number;
  orderMaxDaysAhead: number;
}

const WEEKDAY_KEYS: WeekdayKey[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

function parseHHmm(hhmm: string): { hour: number; minute: number } | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const hour = Number.parseInt(m[1], 10);
  const minute = Number.parseInt(m[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function getDayKey(dt: DateTime): WeekdayKey {
  // luxon weekday: 1 = Monday .. 7 = Sunday
  return WEEKDAY_KEYS[dt.weekday - 1];
}

function getIntervalsForDay(openingHours: OpeningHoursMap, dayKey: WeekdayKey): TimeInterval[] {
  const list = openingHours[dayKey];
  return Array.isArray(list) ? list : [];
}

/**
 * Builds concrete DateTime intervals [start, end] in the café timezone for a given local calendar date,
 * including overnight intervals from the previous day (where close <= open).
 */
function buildIntervalsCoveringDate(localDay: DateTime, openingHours: OpeningHoursMap): Array<{ start: DateTime; end: DateTime }> {
  const result: Array<{ start: DateTime; end: DateTime }> = [];

  const prevDay = localDay.minus({ days: 1 });
  for (const iv of getIntervalsForDay(openingHours, getDayKey(prevDay))) {
    const o = parseHHmm(iv.open);
    const c = parseHHmm(iv.close);
    if (!o || !c) continue;
    const start = prevDay.set({ hour: o.hour, minute: o.minute, second: 0, millisecond: 0 });
    let end = prevDay.set({ hour: c.hour, minute: c.minute, second: 0, millisecond: 0 });
    if (end <= start) {
      end = end.plus({ days: 1 });
      result.push({ start, end });
    }
  }

  for (const iv of getIntervalsForDay(openingHours, getDayKey(localDay))) {
    const o = parseHHmm(iv.open);
    const c = parseHHmm(iv.close);
    if (!o || !c) continue;
    const start = localDay.set({ hour: o.hour, minute: o.minute, second: 0, millisecond: 0 });
    let end = localDay.set({ hour: c.hour, minute: c.minute, second: 0, millisecond: 0 });
    if (end <= start) {
      end = end.plus({ days: 1 });
    }
    result.push({ start, end });
  }

  return result;
}

/**
 * Returns true if `date` falls within opening hours (start inclusive, at most 15 min before closing).
 */
export function isOpenAt(date: Date, settings: Pick<OpeningSettings, 'timezone' | 'openingHours'>): boolean {
  const tz = settings.timezone || 'Africa/Casablanca';
  const dt = DateTime.fromJSDate(date, { zone: tz });
  if (!dt.isValid) return false;

  const hours = (settings.openingHours ?? {}) as OpeningHoursMap;
  const localDay = dt.startOf('day');
  const intervals = buildIntervalsCoveringDate(localDay, hours);

  for (const { start, end } of intervals) {
    const lastArrival = end.minus({ minutes: 15 });
    if (lastArrival < start) continue;
    if (dt >= start && dt <= lastArrival) {
      return true;
    }
  }
  return false;
}

export type ArrivalValidationResult =
  | { valid: true }
  | { valid: false; statusCode: number; code: string; message: string };

export function validateArrivalAt(
  arrivalAt: Date,
  settings: OpeningSettings,
  now: Date = new Date()
): ArrivalValidationResult {
  if (!settings.acceptingOrders) {
    return {
      valid: false,
      statusCode: 409,
      code: 'ORDERS_CLOSED',
      message: 'Le café n’accepte pas de pré-commandes pour le moment.',
    };
  }

  const minLeadMs = settings.orderMinLeadMinutes * 60 * 1000;
  if (arrivalAt.getTime() < now.getTime() + minLeadMs) {
    return {
      valid: false,
      statusCode: 422,
      code: 'ARRIVAL_TOO_SOON',
      message: `L’heure d’arrivée doit être au moins ${settings.orderMinLeadMinutes} minutes après maintenant.`,
    };
  }

  const maxAheadMs = settings.orderMaxDaysAhead * 24 * 60 * 60 * 1000;
  if (arrivalAt.getTime() > now.getTime() + maxAheadMs) {
    return {
      valid: false,
      statusCode: 422,
      code: 'ARRIVAL_TOO_FAR',
      message: `Vous ne pouvez pas commander plus de ${settings.orderMaxDaysAhead} jours à l’avance.`,
    };
  }

  if (!isOpenAt(arrivalAt, settings)) {
    return {
      valid: false,
      statusCode: 422,
      code: 'ARRIVAL_OUTSIDE_OPENING_HOURS',
      message: 'L’heure d’arrivée choisie est en dehors des horaires d’ouverture du café.',
    };
  }

  return { valid: true };
}

export interface AvailabilitySlot {
  time: string;
  arrivalAt: string;
}

export function getSlots(
  dateStr: string,
  settings: OpeningSettings,
  stepMinutes = 15,
  now: Date = new Date()
): { isOpen: boolean; slots: AvailabilitySlot[] } {
  const tz = settings.timezone || 'Africa/Casablanca';
  const day = DateTime.fromISO(dateStr, { zone: tz }).startOf('day');
  if (!day.isValid) {
    return { isOpen: false, slots: [] };
  }

  const hours = (settings.openingHours ?? {}) as OpeningHoursMap;
  const intervals = buildIntervalsCoveringDate(day, hours);
  const dayIntervals = getIntervalsForDay(hours, getDayKey(day));
  const isOpen = dayIntervals.length > 0 || intervals.some((iv) => iv.end > day);

  if (!settings.acceptingOrders || !isOpen) {
    return { isOpen, slots: [] };
  }

  const slots: AvailabilitySlot[] = [];
  const seen = new Set<string>();

  for (let minutes = 0; minutes < 24 * 60; minutes += stepMinutes) {
    const candidate = day.plus({ minutes });
    const jsDate = candidate.toJSDate();
    const check = validateArrivalAt(jsDate, settings, now);
    if (check.valid) {
      const iso = candidate.toUTC().toISO();
      if (iso && !seen.has(iso)) {
        seen.add(iso);
        slots.push({
          time: candidate.toFormat('HH:mm'),
          arrivalAt: iso,
        });
      }
    }
  }

  return { isOpen, slots };
}
