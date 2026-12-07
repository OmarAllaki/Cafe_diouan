import { DateTime } from 'luxon';
import { badRequest } from '../lib/errors';

export type PeriodKey = 'today' | 'week' | 'month' | 'year' | 'custom';

export interface ResolvedPeriod {
  key: PeriodKey;
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
  timezone: string;
  startUtc: Date;
  endUtc: Date; // exclusive upper bound
}

export function resolvePeriod(
  periodParam?: string,
  fromParam?: string,
  toParam?: string,
  timezone = 'Africa/Casablanca',
  now: Date = new Date()
): ResolvedPeriod {
  const key = (periodParam || 'month') as PeriodKey;
  const localNow = DateTime.fromJSDate(now, { zone: timezone });

  let startLocal: DateTime;
  let endLocalExclusive: DateTime;

  switch (key) {
    case 'today': {
      startLocal = localNow.startOf('day');
      endLocalExclusive = startLocal.plus({ days: 1 });
      break;
    }
    case 'week': {
      startLocal = localNow.startOf('week');
      endLocalExclusive = startLocal.plus({ weeks: 1 });
      break;
    }
    case 'month': {
      startLocal = localNow.startOf('month');
      endLocalExclusive = startLocal.plus({ months: 1 });
      break;
    }
    case 'year': {
      startLocal = localNow.startOf('year');
      endLocalExclusive = startLocal.plus({ years: 1 });
      break;
    }
    case 'custom': {
      if (!fromParam || !toParam) {
        throw badRequest('VALIDATION_ERROR', 'Les paramètres from et to sont requis pour period=custom.');
      }
      const parsedFrom = DateTime.fromISO(fromParam, { zone: timezone }).startOf('day');
      const parsedTo = DateTime.fromISO(toParam, { zone: timezone }).startOf('day');
      if (!parsedFrom.isValid || !parsedTo.isValid || parsedTo < parsedFrom) {
        throw badRequest('VALIDATION_ERROR', 'Plage de dates invalide.');
      }
      startLocal = parsedFrom;
      endLocalExclusive = parsedTo.plus({ days: 1 });
      break;
    }
    default: {
      throw badRequest('VALIDATION_ERROR', 'Période invalide. Valeurs acceptées : today, week, month, year, custom.');
    }
  }

  return {
    key,
    from: startLocal.toFormat('yyyy-MM-dd'),
    to: endLocalExclusive.minus({ days: 1 }).toFormat('yyyy-MM-dd'),
    timezone,
    startUtc: startLocal.toUTC().toJSDate(),
    endUtc: endLocalExclusive.toUTC().toJSDate(),
  };
}
