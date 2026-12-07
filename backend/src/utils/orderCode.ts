import { DateTime } from 'luxon';

export function formatOrderCode(dateYyyyMmDd: string, sequence: number): string {
  const padded = String(sequence).padStart(4, '0');
  return `DIO-${dateYyyyMmDd}-${padded}`;
}

export function getLocalOrderDateKey(date: Date, timezone = 'Africa/Casablanca'): string {
  return DateTime.fromJSDate(date, { zone: timezone }).toFormat('yyyyLLdd');
}
