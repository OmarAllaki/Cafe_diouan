import { describe, expect, it } from 'vitest';
import { AppError } from '../src/lib/errors';
import { assertValidTransition } from '../src/modules/orders/orders.stateMachine';

describe('order state machine', () => {
  it('allows valid admin and client transitions', () => {
    expect(() => assertValidTransition('PENDING', 'ACCEPTED')).not.toThrow();
    expect(() => assertValidTransition('PENDING', 'REFUSED')).not.toThrow();
    expect(() => assertValidTransition('PENDING', 'CANCELLED')).not.toThrow();
    expect(() => assertValidTransition('ACCEPTED', 'PREPARING')).not.toThrow();
    expect(() => assertValidTransition('ACCEPTED', 'READY')).not.toThrow();
    expect(() => assertValidTransition('ACCEPTED', 'CANCELLED')).not.toThrow();
    expect(() => assertValidTransition('PREPARING', 'READY')).not.toThrow();
    expect(() => assertValidTransition('PREPARING', 'CANCELLED')).not.toThrow();
    expect(() => assertValidTransition('READY', 'COMPLETED')).not.toThrow();
    expect(() => assertValidTransition('READY', 'CANCELLED')).not.toThrow();
  });

  it('rejects invalid and terminal state transitions with 409 INVALID_STATUS_TRANSITION', () => {
    const invalidPairs = [
      ['PENDING', 'COMPLETED'],
      ['PENDING', 'PREPARING'],
      ['COMPLETED', 'CANCELLED'],
      ['REFUSED', 'ACCEPTED'],
      ['CANCELLED', 'PENDING'],
      ['READY', 'PREPARING'],
    ] as const;

    for (const [from, to] of invalidPairs) {
      try {
        assertValidTransition(from, to);
        expect.unreachable(`Expected ${from} -> ${to} to throw`);
      } catch (err) {
        expect(err).toBeInstanceOf(AppError);
        const appErr = err as AppError;
        expect(appErr.statusCode).toBe(409);
        expect(appErr.code).toBe('INVALID_STATUS_TRANSITION');
        expect(appErr.details).toMatchObject({ from, to });
      }
    }
  });
});
