export type RoleName = 'CLIENT' | 'ADMIN' | 'SUPER_ADMIN';

export type OrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REFUSED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';

export type MatchStatus =
  | 'SCHEDULED'
  | 'LIVE'
  | 'FINISHED'
  | 'POSTPONED'
  | 'CANCELLED'
  | 'UNKNOWN';

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: RoleName;
  phone: string | null;
  birthDate?: string | null;
  marketingOptIn?: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface OpeningInterval {
  open: string;
  close: string;
}

export type WeekdayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type OpeningHours = Record<WeekdayKey, OpeningInterval[]>;

export interface CafeSettings {
  name: string;
  logoUrl: string | null;
  description: string | null;
  address: string;
  city: string;
  mapsUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  socials: Record<string, string>;
  timezone: string;
  openingHours: OpeningHours;
  homepageContent: Record<string, unknown>;
  acceptingOrders: boolean;
  orderMinLeadMinutes: number;
  orderMaxDaysAhead: number;
  maxItemsPerOrder: number;
  clientCancelEnabled: boolean;
  clientCancelMinMinutesBefore: number;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  productCount: number;
}

export interface PublicProduct {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isAvailable: boolean;
  sortOrder: number;
}

export interface AvailabilitySlot {
  time: string;
  arrivalAt: string;
}

export interface AvailabilityResponse {
  date: string;
  timezone: string;
  isOpen: boolean;
  acceptingOrders: boolean;
  slots: AvailabilitySlot[];
}

export interface PublicMatch {
  id: string;
  externalId: number;
  competition: string;
  competitionLogo: string | null;
  round: string | null;
  homeTeam: string;
  homeTeamLogo: string | null;
  awayTeam: string;
  awayTeamLogo: string | null;
  kickoffAt: string;
  status: MatchStatus;
  statusShort: string | null;
  elapsed: number | null;
  homeScore: number | null;
  awayScore: number | null;
  isFeatured: boolean;
  announcement: string | null;
}

export interface OrderItemClient {
  id: string;
  productId: string;
  productName: string;
  categoryName: string;
  quantity: number;
  note: string | null;
}

export interface OrderStatusHistoryEntry {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actorType: string;
  reason: string | null;
  createdAt: string;
}

export interface ClientOrder {
  id: string;
  code: string;
  status: OrderStatus;
  arrivalAt: string;
  partySize: number | null;
  clientNote: string | null;
  statusReason: string | null;
  match: PublicMatch | null;
  canCancel: boolean;
  items: OrderItemClient[];
  statusHistory?: OrderStatusHistoryEntry[];
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  data: {
    orderId?: string;
    orderCode?: string;
    status?: OrderStatus;
    [key: string]: unknown;
  } | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  items: AppNotification[];
  unreadCount: number;
  pagination: PaginationMeta;
}

export interface ProductRecommendation {
  productId: string;
  name: string;
  categoryName: string;
  imageUrl: string | null;
  score: number;
  reason: string;
}

export interface RecommendationsResponse {
  status: 'ok' | 'insufficient_data';
  message?: string;
  items: ProductRecommendation[];
}

export interface SocketOrderStatusEvent {
  orderId: string;
  code: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  reason: string | null;
  actorType: string;
  updatedAt: string;
}

export interface SocketNotificationEvent {
  id: string;
  type: string;
  title: string;
  message: string;
  data: {
    orderId?: string;
    orderCode?: string;
    status?: OrderStatus;
    [key: string]: unknown;
  } | null;
  createdAt: string;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}
