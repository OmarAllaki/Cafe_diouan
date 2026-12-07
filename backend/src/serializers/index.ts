import {
  CafeSettings,
  Category,
  CustomerProfile,
  Match,
  Order,
  OrderItem,
  OrderStatusHistory,
  Prisma,
  Product,
  Role,
  User,
} from '@prisma/client';

export function decimalToString(value: Prisma.Decimal | number | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object' && 'toFixed' in value) {
    return value.toFixed(2);
  }
  const num = Number(value);
  return Number.isFinite(num) ? num.toFixed(2) : null;
}

export function toUserResponse(
  user: User & { role: Role; customerProfile?: CustomerProfile | null },
  includeProfileDetails = false
) {
  const base = {
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role.name,
    phone: user.customerProfile?.phone ?? null,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  };

  if (!includeProfileDetails) {
    return base;
  }

  return {
    ...base,
    birthDate: user.customerProfile?.birthDate
      ? user.customerProfile.birthDate.toISOString().slice(0, 10)
      : null,
    marketingOptIn: user.customerProfile?.marketingOptIn ?? false,
  };
}

export function toPublicSettings(settings: CafeSettings) {
  return {
    name: settings.name,
    logoUrl: settings.logoUrl,
    description: settings.description,
    address: settings.address,
    city: settings.city,
    mapsUrl: settings.mapsUrl,
    latitude: settings.latitude !== null ? Number(settings.latitude) : null,
    longitude: settings.longitude !== null ? Number(settings.longitude) : null,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    email: settings.email,
    socials: settings.socials,
    timezone: settings.timezone,
    openingHours: settings.openingHours,
    homepageContent: settings.homepageContent,
    acceptingOrders: settings.acceptingOrders,
    orderMinLeadMinutes: settings.orderMinLeadMinutes,
    orderMaxDaysAhead: settings.orderMaxDaysAhead,
    maxItemsPerOrder: settings.maxItemsPerOrder,
    clientCancelEnabled: settings.clientCancelEnabled,
    clientCancelMinMinutesBefore: settings.clientCancelMinMinutesBefore,
  };
}

export function toAdminSettings(settings: CafeSettings) {
  return {
    ...toPublicSettings(settings),
    followedLeagues: settings.followedLeagues,
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export function toPublicCategory(
  category: Category & { _count?: { products: number } },
  productCountOverride?: number
) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.imageUrl,
    sortOrder: category.sortOrder,
    productCount: productCountOverride ?? category._count?.products ?? 0,
  };
}

export function toAdminCategory(category: Category & { _count?: { products: number } }) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.imageUrl,
    sortOrder: category.sortOrder,
    isActive: category.isActive,
    productCount: category._count?.products ?? 0,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

/**
 * NEVER includes `price`!
 */
export function toPublicProduct(product: Product & { category: Category }) {
  return {
    id: product.id,
    categoryId: product.categoryId,
    categoryName: product.category.name,
    categorySlug: product.category.slug,
    name: product.name,
    slug: product.slug,
    description: product.description,
    imageUrl: product.imageUrl,
    isAvailable: product.isAvailable,
    sortOrder: product.sortOrder,
  };
}

export function toAdminProduct(product: Product & { category: Category }) {
  return {
    ...toPublicProduct(product),
    price: decimalToString(product.price),
    isArchived: product.isArchived,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function toPublicMatch(match: Match) {
  return {
    id: match.id,
    externalId: match.externalId,
    competition: match.competition,
    competitionLogo: match.competitionLogo,
    round: match.round,
    homeTeam: match.homeTeam,
    homeTeamLogo: match.homeTeamLogo,
    awayTeam: match.awayTeam,
    awayTeamLogo: match.awayTeamLogo,
    kickoffAt: match.kickoffAt.toISOString(),
    status: match.status,
    statusShort: match.statusShort,
    elapsed: match.elapsed,
    homeScore: match.homeScore,
    awayScore: match.awayScore,
    isFeatured: match.isFeatured,
    announcement: match.announcement,
  };
}

export function toAdminMatch(match: Match) {
  return {
    ...toPublicMatch(match),
    competitionId: match.competitionId,
    season: match.season,
    venue: match.venue,
    isHidden: match.isHidden,
    lastSyncedAt: match.lastSyncedAt.toISOString(),
  };
}

export function computeCanCancel(
  order: Pick<Order, 'status' | 'arrivalAt'>,
  settings: Pick<CafeSettings, 'clientCancelEnabled' | 'clientCancelMinMinutesBefore'>,
  now: Date = new Date()
): boolean {
  if (order.status !== 'PENDING') return false;
  if (!settings.clientCancelEnabled) return false;
  const deadline = order.arrivalAt.getTime() - settings.clientCancelMinMinutesBefore * 60 * 1000;
  return now.getTime() <= deadline;
}

type FullClientOrder = Order & {
  items: OrderItem[];
  match?: Match | null;
  statusHistory?: OrderStatusHistory[];
};

/**
 * NEVER includes `unitPrice`, `lineTotal`, or `totalAmount`!
 */
export function toClientOrder(
  order: FullClientOrder,
  settings: Pick<CafeSettings, 'clientCancelEnabled' | 'clientCancelMinMinutesBefore'>,
  now: Date = new Date()
) {
  const base = {
    id: order.id,
    code: order.code,
    status: order.status,
    arrivalAt: order.arrivalAt.toISOString(),
    partySize: order.partySize,
    clientNote: order.clientNote,
    statusReason: order.statusReason,
    match: order.match ? toPublicMatch(order.match) : null,
    canCancel: computeCanCancel(order, settings, now),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      categoryName: item.categoryName,
      quantity: item.quantity,
      note: item.note,
    })),
    createdAt: order.createdAt.toISOString(),
  };

  if (order.statusHistory) {
    return {
      ...base,
      statusHistory: order.statusHistory.map((h) => ({
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        actorType: h.actorType,
        reason: h.reason,
        createdAt: h.createdAt.toISOString(),
      })),
    };
  }

  return base;
}

type FullAdminOrder = Order & {
  items: OrderItem[];
  match?: Match | null;
  client: User & { customerProfile?: CustomerProfile | null };
  statusHistory?: OrderStatusHistory[];
};

export function toAdminOrder(order: FullAdminOrder) {
  return {
    id: order.id,
    code: order.code,
    status: order.status,
    arrivalAt: order.arrivalAt.toISOString(),
    partySize: order.partySize,
    clientNote: order.clientNote,
    statusReason: order.statusReason,
    totalAmount: decimalToString(order.totalAmount),
    acceptedAt: order.acceptedAt?.toISOString() ?? null,
    readyAt: order.readyAt?.toISOString() ?? null,
    completedAt: order.completedAt?.toISOString() ?? null,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    client: {
      id: order.client.id,
      username: order.client.username,
      email: order.client.email,
      firstName: order.client.firstName,
      lastName: order.client.lastName,
      phone: order.client.customerProfile?.phone ?? null,
    },
    match: order.match ? toPublicMatch(order.match) : null,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      categoryName: item.categoryName,
      unitPrice: decimalToString(item.unitPrice),
      quantity: item.quantity,
      lineTotal: decimalToString(item.lineTotal),
      note: item.note,
    })),
    ...(order.statusHistory
      ? {
          statusHistory: order.statusHistory.map((h) => ({
            id: h.id,
            fromStatus: h.fromStatus,
            toStatus: h.toStatus,
            actorType: h.actorType,
            actorId: h.actorId,
            reason: h.reason,
            createdAt: h.createdAt.toISOString(),
          })),
        }
      : {}),
  };
}
