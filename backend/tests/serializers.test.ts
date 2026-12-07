import { describe, expect, it } from 'vitest';
import { Prisma } from '@prisma/client';
import {
  computeCanCancel,
  toAdminOrder,
  toAdminProduct,
  toClientOrder,
  toPublicProduct,
} from '../src/serializers';

const forbiddenPriceKeys = ['price', 'unitPrice', 'lineTotal', 'totalAmount', 'totalRevenue'];

function assertNoPriceKeys(obj: unknown): void {
  if (obj === null || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach(assertNoPriceKeys);
    return;
  }
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    expect(forbiddenPriceKeys).not.toContain(k);
    assertNoPriceKeys(v);
  }
}

describe('serializers price stripping & cancellation', () => {
  const category = {
    id: 'cat-1',
    name: 'Boissons chaudes',
    slug: 'boissons-chaudes',
    description: null,
    imageUrl: null,
    sortOrder: 1,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const product = {
    id: 'prod-1',
    categoryId: 'cat-1',
    name: 'Café noir',
    slug: 'cafe-noir',
    description: 'Serré',
    imageUrl: null,
    price: new Prisma.Decimal('12.50'),
    isAvailable: true,
    isArchived: false,
    sortOrder: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    category,
  };

  it('strips price from toPublicProduct while keeping it in toAdminProduct', () => {
    const pub = toPublicProduct(product);
    assertNoPriceKeys(pub);
    expect(pub).not.toHaveProperty('price');

    const admin = toAdminProduct(product);
    expect(admin.price).toBe('12.50');
  });

  it('strips all price fields from toClientOrder while keeping them in toAdminOrder', () => {
    const arrivalAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const order = {
      id: 'ord-1',
      code: 'DIO-20261208-0001',
      clientId: 'user-1',
      status: 'PENDING' as const,
      arrivalAt,
      partySize: 2,
      clientNote: null,
      statusReason: null,
      totalAmount: new Prisma.Decimal('25.00'),
      acceptedAt: null,
      readyAt: null,
      completedAt: null,
      cancelledAt: null,
      matchId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          id: 'item-1',
          orderId: 'ord-1',
          productId: 'prod-1',
          productName: 'Café noir',
          categoryName: 'Boissons chaudes',
          unitPrice: new Prisma.Decimal('12.50'),
          quantity: 2,
          lineTotal: new Prisma.Decimal('25.00'),
          note: null,
        },
      ],
      match: null,
      client: {
        id: 'user-1',
        username: 'mohammed.allaki',
        email: 'mohammed@example.com',
        passwordHash: 'hash',
        firstName: 'Mohammed',
        lastName: 'Allaki',
        roleId: 1,
        isActive: true,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        customerProfile: null,
      },
    };

    const settings = { clientCancelEnabled: true, clientCancelMinMinutesBefore: 30 };
    const clientOrder = toClientOrder(order, settings);
    assertNoPriceKeys(clientOrder);
    expect(clientOrder.canCancel).toBe(true);

    const adminOrder = toAdminOrder(order);
    expect(adminOrder.totalAmount).toBe('25.00');
    expect(adminOrder.items[0].unitPrice).toBe('12.50');
    expect(adminOrder.items[0].lineTotal).toBe('25.00');
  });

  it('computes canCancel according to status and deadline', () => {
    const now = new Date('2026-12-08T12:00:00.000Z');
    const settings = { clientCancelEnabled: true, clientCancelMinMinutesBefore: 30 };

    expect(
      computeCanCancel(
        { status: 'PENDING', arrivalAt: new Date('2026-12-08T12:45:00.000Z') },
        settings,
        now
      )
    ).toBe(true);

    expect(
      computeCanCancel(
        { status: 'PENDING', arrivalAt: new Date('2026-12-08T12:15:00.000Z') },
        settings,
        now
      )
    ).toBe(false);

    expect(
      computeCanCancel(
        { status: 'ACCEPTED', arrivalAt: new Date('2026-12-08T14:00:00.000Z') },
        settings,
        now
      )
    ).toBe(false);

    expect(
      computeCanCancel(
        { status: 'PENDING', arrivalAt: new Date('2026-12-08T14:00:00.000Z') },
        { clientCancelEnabled: false, clientCancelMinMinutesBefore: 30 },
        now
      )
    ).toBe(false);
  });
});
