import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import { isOpenAt, validateArrivalAt } from '../src/utils/openingHours';

describe('openingHours in Africa/Casablanca', () => {
  const settings = {
    timezone: 'Africa/Casablanca',
    acceptingOrders: true,
    orderMinLeadMinutes: 15,
    orderMaxDaysAhead: 7,
    openingHours: {
      monday: [{ open: '08:00', close: '23:00' }],
      saturday: [{ open: '18:00', close: '01:00' }],
      sunday: [],
    },
  };

  it('accepts arrival within opening hours and at least 15m before close', () => {
    const mondayOk = DateTime.fromISO('2026-12-07T22:45:00', { zone: 'Africa/Casablanca' }).toJSDate();
    const mondayTooLate = DateTime.fromISO('2026-12-07T22:50:00', { zone: 'Africa/Casablanca' }).toJSDate();

    expect(isOpenAt(mondayOk, settings)).toBe(true);
    expect(isOpenAt(mondayTooLate, settings)).toBe(false);
  });

  it('handles overnight intervals where close <= open', () => {
    // Sunday 00:30 belongs to Saturday 18:00 -> 01:00
    const sundayEarlyMorning = DateTime.fromISO('2026-12-13T00:30:00', {
      zone: 'Africa/Casablanca',
    }).toJSDate();
    const sundayAfternoon = DateTime.fromISO('2026-12-13T15:00:00', {
      zone: 'Africa/Casablanca',
    }).toJSDate();

    expect(isOpenAt(sundayEarlyMorning, settings)).toBe(true);
    expect(isOpenAt(sundayAfternoon, settings)).toBe(false);
  });

  it('validates lead time, max days ahead, and acceptingOrders flag', () => {
    const now = DateTime.fromISO('2026-12-07T10:00:00', { zone: 'Africa/Casablanca' }).toJSDate();

    const tooSoon = DateTime.fromISO('2026-12-07T10:10:00', { zone: 'Africa/Casablanca' }).toJSDate();
    expect(validateArrivalAt(tooSoon, settings, now)).toMatchObject({
      valid: false,
      code: 'ARRIVAL_TOO_SOON',
    });

    const tooFar = DateTime.fromISO('2026-12-20T12:00:00', { zone: 'Africa/Casablanca' }).toJSDate();
    expect(validateArrivalAt(tooFar, settings, now)).toMatchObject({
      valid: false,
      code: 'ARRIVAL_TOO_FAR',
    });

    const valid = DateTime.fromISO('2026-12-07T12:00:00', { zone: 'Africa/Casablanca' }).toJSDate();
    expect(validateArrivalAt(valid, settings, now)).toEqual({ valid: true });

    expect(
      validateArrivalAt(valid, { ...settings, acceptingOrders: false }, now)
    ).toMatchObject({
      valid: false,
      code: 'ORDERS_CLOSED',
    });
  });
});
