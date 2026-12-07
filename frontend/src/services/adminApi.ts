import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${String(import.meta.env.VITE_API_URL).replace(/\/$/, '')}/api`
  : '/api';

export function getStoredToken(): string | null {
  return (
    localStorage.getItem('accessToken') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('accessToken') ||
    null
  );
}

export function setStoredToken(token: string): void {
  if (localStorage.getItem('accessToken') !== null) {
    localStorage.setItem('accessToken', token);
  } else if (localStorage.getItem('token') !== null) {
    localStorage.setItem('token', token);
  } else {
    localStorage.setItem('accessToken', token);
  }
}

export const adminHttp = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

adminHttp.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

adminHttp.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ error?: { code?: string; message?: string } }>) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      error.response?.status === 401 &&
      error.response?.data?.error?.code === 'TOKEN_EXPIRED' &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post<{ accessToken: string }>(
              `${API_BASE}/auth/refresh`,
              {},
              { withCredentials: true }
            )
            .then((res) => {
              const newToken = res.data.accessToken;
              if (newToken) {
                setStoredToken(newToken);
              }
              return newToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newToken = await refreshPromise;
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return adminHttp(originalRequest);
        }
      } catch {
        // Refresh failed; fall through to reject
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Une erreur est survenue.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: { message?: string; code?: string }; message?: string }
      | undefined;
    if (data?.error?.message) return data.error.message;
    if (data?.message) return data.message;
    if (err.response?.status === 503) {
      return 'Service temporairement indisponible.';
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

// ============================================================================
// Types
// ============================================================================

export type UserRole = 'CLIENT' | 'ADMIN' | 'SUPER_ADMIN';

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

export type PeriodKey = 'today' | 'week' | 'month' | 'year' | 'custom';

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: Pagination;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string | null;
  isActive: boolean;
  createdAt?: string;
}

export interface OrderClientInfo {
  id: string;
  username: string;
  email?: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
}

export interface AdminOrderItem {
  id: string;
  productId: string | null;
  productName: string;
  categoryName: string;
  unitPrice: string | null;
  quantity: number;
  lineTotal: string | null;
  note: string | null;
}

export interface OrderStatusHistoryEntry {
  id?: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actorType: 'CLIENT' | 'ADMIN' | 'SYSTEM';
  actorId?: string | null;
  reason: string | null;
  createdAt: string;
}

export interface AdminOrder {
  id: string;
  code: string;
  status: OrderStatus;
  arrivalAt: string;
  partySize: number | null;
  clientNote: string | null;
  statusReason: string | null;
  totalAmount: string | null;
  acceptedAt: string | null;
  readyAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  matchId: string | null;
  match?: {
    id: string;
    homeTeam: string;
    awayTeam: string;
    competition: string;
    kickoffAt: string;
  } | null;
  client: OrderClientInfo;
  items: AdminOrderItem[];
  statusHistory?: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt?: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminProduct {
  id: string;
  categoryId: string;
  categoryName?: string;
  category?: { id: string; name: string; slug: string };
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  price: string | null;
  isAvailable: boolean;
  isArchived: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminCustomer {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  ordersCount: number;
  completedOrdersCount: number;
  totalSpent: string | null;
  lastOrderAt: string | null;
}

export interface AdminCustomerDetail extends AdminCustomer {
  birthDate?: string | null;
  marketingOptIn?: boolean;
  notes: string | null;
  recentOrders: AdminOrder[];
  topProducts: Array<{
    productId: string | null;
    productName: string;
    quantity: number;
  }>;
}

export interface AdminMatch {
  id: string;
  externalId: number;
  provider?: string;
  competition: string;
  competitionId: number | null;
  competitionLogo: string | null;
  season?: number | null;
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
  venue: string | null;
  isFeatured: boolean;
  isHidden: boolean;
  announcement: string | null;
  lastSyncedAt: string;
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

export type OpeningHoursMap = Record<WeekdayKey, OpeningInterval[]>;

export interface CafeSettings {
  id?: number;
  name: string;
  logoUrl: string | null;
  description: string | null;
  address: string | null;
  city: string;
  mapsUrl: string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  socials: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    [key: string]: string | undefined;
  };
  timezone: string;
  openingHours: OpeningHoursMap;
  homepageContent: {
    heroTitle?: string;
    heroSubtitle?: string;
    heroImageUrl?: string;
    about?: string;
    [key: string]: unknown;
  };
  acceptingOrders: boolean;
  orderMinLeadMinutes: number;
  orderMaxDaysAhead: number;
  maxItemsPerOrder: number;
  clientCancelEnabled: boolean;
  clientCancelMinMinutesBefore: number;
  followedLeagues: number[];
}

export interface DashboardStats {
  period: {
    key: PeriodKey;
    from: string;
    to: string;
    timezone: string;
  };
  kpis: {
    totalOrders: number;
    pendingOrders: number;
    acceptedOrders?: number;
    todayOrders?: number;
    availableProducts?: number;
    totalCustomers?: number;
    completedOrders: number;
    cancelledOrders: number;
    refusedOrders: number;
    acceptanceRate: number;
    newCustomers: number;
    totalRevenue: string | null;
    pricedCompletedOrders: number;
    pricedOrdersRatio: number;
  };
  ordersByStatus: Record<OrderStatus, number>;
  ordersOverTime: Array<{
    date: string;
    orders: number;
    completed: number;
    revenue: string | null;
  }>;
  topProducts: Array<{
    productId: string;
    productName: string;
    quantity: number;
    revenue: string | null;
  }>;
  peakHours: Array<{
    hour: number;
    orders: number;
  }>;
}

export interface AnalyticsStats {
  period?: {
    key: PeriodKey;
    from: string;
    to: string;
    timezone: string;
  };
  ordersOverTime?: Array<{
    date: string;
    orders: number;
    completed?: number;
    cancelled?: number;
    revenue?: string | null;
  }>;
  ordersByWeekday?: Array<{
    weekday: string;
    dayIndex?: number;
    orders: number;
  }>;
  topCategories?: Array<{
    categoryId?: string;
    categoryName: string;
    quantity: number;
    ordersCount?: number;
    revenue?: string | null;
  }>;
  topProducts?: Array<{
    productId: string;
    productName: string;
    quantity: number;
    revenue?: string | null;
  }>;
  peakHours?: Array<{
    hour: number;
    orders: number;
  }>;
  topCustomers?: Array<{
    clientId?: string;
    id?: string;
    firstName: string;
    lastName: string;
    username: string;
    ordersCount: number;
    completedOrdersCount?: number;
    totalSpent?: string | null;
  }>;
  cancellationRate?: number;
  matchImpact?: {
    withMatchOrders: number;
    withoutMatchOrders: number;
    withMatchAvgPerDay?: number;
    withoutMatchAvgPerDay?: number;
  };
}

export interface AiInsufficientData {
  status: 'insufficient_data';
  message: string;
  requirements: Record<string, number>;
}

export interface AiTrainOk {
  status: 'ok';
  modelVersion: string;
  trainedOn: {
    ordersCount: number;
    distinctDays: number;
    from: string;
    to: string;
  };
  metrics: {
    mae: number;
    rmse: number;
  };
}

export type AiTrainResponse = AiTrainOk | AiInsufficientData;

export interface AiDemandForecastOk {
  status: 'ok';
  modelVersion: string;
  days: number;
  productId: string | null;
  forecast: Array<{
    date: string;
    predictedOrders: number;
    actualOrders?: number | null;
    lowerBound: number;
    upperBound: number;
    hasFeaturedMatch: boolean;
  }>;
  topProductsExpected: Array<{
    productId: string;
    productName: string;
    predictedQuantity: number;
  }>;
}

export type AiDemandForecastResponse = AiDemandForecastOk | AiInsufficientData;

export interface AiCustomerInsightsOk {
  status: 'ok';
  totalAnalyzedCustomers: number;
  segments: Array<{
    segment: string;
    label: string;
    count: number;
    share: number;
  }>;
  peakArrivalHours: Array<{
    hour: number;
    share: number;
  }>;
}

export type AiCustomerInsightsResponse = AiCustomerInsightsOk | AiInsufficientData;

export interface AiAssociationsOk {
  status: 'ok';
  analyzedMultiItemOrders: number;
  rules: Array<{
    antecedent: { productId: string; name: string };
    consequent: { productId: string; name: string };
    support: number;
    confidence: number;
    lift: number;
  }>;
}

export type AiAssociationsResponse = AiAssociationsOk | AiInsufficientData;

export interface AiMatchImpactOk {
  status: 'ok';
  sample: {
    matchDays: number;
    nonMatchDays: number;
  };
  avgOrdersMatchDay: number;
  avgOrdersNonMatchDay: number;
  upliftPercent: number;
  topProductsOnMatchDays: Array<{
    productId: string;
    name: string;
    avgPerMatchDay: number;
  }>;
}

export type AiMatchImpactResponse = AiMatchImpactOk | AiInsufficientData;

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

// ============================================================================
// API Calls
// ============================================================================

export async function fetchCurrentUser(): Promise<AuthUser> {
  const { data } = await adminHttp.get<{ user: AuthUser }>('/auth/me');
  return data.user;
}

export async function logoutSession(): Promise<void> {
  await adminHttp.post('/auth/logout');
}

// Orders
export async function getAdminOrders(params?: {
  status?: OrderStatus | '';
  date?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AdminOrder>> {
  const { data } = await adminHttp.get<PaginatedResponse<AdminOrder>>('/admin/orders', {
    params,
  });
  return data;
}

export async function getAdminOrderById(id: string): Promise<AdminOrder> {
  const { data } = await adminHttp.get<{ order: AdminOrder }>(`/admin/orders/${id}`);
  return data.order;
}

export async function updateAdminOrderStatus(
  id: string,
  payload: { status: OrderStatus; reason?: string }
): Promise<AdminOrder> {
  const { data } = await adminHttp.patch<{ order: AdminOrder }>(
    `/admin/orders/${id}/status`,
    payload
  );
  return data.order;
}

// Categories
export async function getAdminCategories(): Promise<AdminCategory[]> {
  const { data } = await adminHttp.get<{ categories: AdminCategory[] }>('/admin/categories');
  return data.categories;
}

export async function createAdminCategory(payload: {
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}): Promise<AdminCategory> {
  const { data } = await adminHttp.post<{ category: AdminCategory }>(
    '/admin/categories',
    payload
  );
  return data.category;
}

export async function updateAdminCategory(
  id: string,
  payload: Partial<{
    name: string;
    description: string | null;
    imageUrl: string | null;
    sortOrder: number;
    isActive: boolean;
  }>
): Promise<AdminCategory> {
  const { data } = await adminHttp.patch<{ category: AdminCategory }>(
    `/admin/categories/${id}`,
    payload
  );
  return data.category;
}

export async function deleteAdminCategory(id: string): Promise<void> {
  await adminHttp.delete(`/admin/categories/${id}`);
}

// Products
export async function getAdminProducts(params?: {
  categoryId?: string;
  includeArchived?: boolean;
  search?: string;
}): Promise<AdminProduct[]> {
  const { data } = await adminHttp.get<{ products: AdminProduct[] }>('/admin/products', {
    params,
  });
  return data.products;
}

export async function createAdminProduct(payload: {
  categoryId: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  price?: number | string | null;
  isAvailable?: boolean;
  sortOrder?: number;
}): Promise<AdminProduct> {
  const { data } = await adminHttp.post<{ product: AdminProduct }>('/admin/products', payload);
  return data.product;
}

export async function updateAdminProduct(
  id: string,
  payload: Partial<{
    categoryId: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
    price: number | string | null;
    isAvailable: boolean;
    isArchived: boolean;
    sortOrder: number;
  }>
): Promise<AdminProduct> {
  const { data } = await adminHttp.patch<{ product: AdminProduct }>(
    `/admin/products/${id}`,
    payload
  );
  return data.product;
}

export async function deleteAdminProduct(id: string): Promise<void> {
  await adminHttp.delete(`/admin/products/${id}`);
}

// Uploads
export async function uploadAdminImage(file: File): Promise<{
  url: string;
  filename: string;
  size: number;
  mimeType: string;
}> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await adminHttp.post<{
    url: string;
    filename: string;
    size: number;
    mimeType: string;
  }>('/admin/uploads', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

// Customers
export async function getAdminCustomers(params?: {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AdminCustomer>> {
  const { data } = await adminHttp.get<PaginatedResponse<AdminCustomer>>('/admin/customers', {
    params,
  });
  return data;
}

export async function getAdminCustomerById(id: string): Promise<AdminCustomerDetail> {
  const { data } = await adminHttp.get<{ customer: AdminCustomerDetail }>(
    `/admin/customers/${id}`
  );
  return data.customer;
}

export async function updateAdminCustomer(
  id: string,
  payload: { isActive?: boolean; notes?: string | null }
): Promise<AdminCustomer> {
  const { data } = await adminHttp.patch<{ customer: AdminCustomer }>(
    `/admin/customers/${id}`,
    payload
  );
  return data.customer;
}

// Matches
export async function getAdminMatches(params?: {
  from?: string;
  to?: string;
  competitionId?: number;
  isHidden?: boolean;
  isFeatured?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ matches?: AdminMatch[]; items?: AdminMatch[]; pagination?: Pagination }> {
  const { data } = await adminHttp.get<{
    matches?: AdminMatch[];
    items?: AdminMatch[];
    pagination?: Pagination;
  }>('/admin/matches', { params });
  return data;
}

export async function syncAdminMatches(): Promise<{
  log: {
    id: string;
    fetched: number;
    upserted: number;
    success: boolean;
    startedAt: string;
    finishedAt: string;
  };
}> {
  const { data } = await adminHttp.post('/admin/matches/sync');
  return data;
}

export async function updateAdminMatch(
  id: string,
  payload: { isFeatured?: boolean; isHidden?: boolean; announcement?: string | null }
): Promise<AdminMatch> {
  const { data } = await adminHttp.patch<{ match: AdminMatch }>(`/admin/matches/${id}`, payload);
  return data.match;
}

// Settings
export async function getAdminSettings(): Promise<CafeSettings> {
  const { data } = await adminHttp.get<{ settings: CafeSettings }>('/admin/settings');
  return data.settings;
}

export async function updateAdminSettings(
  payload: Partial<CafeSettings>
): Promise<CafeSettings> {
  const { data } = await adminHttp.patch<{ settings: CafeSettings }>('/admin/settings', payload);
  return data.settings;
}

// Stats & Analytics
export async function getDashboardStats(params?: {
  period?: PeriodKey;
  from?: string;
  to?: string;
}): Promise<DashboardStats> {
  const { data } = await adminHttp.get<DashboardStats>('/admin/stats/dashboard', { params });
  return data;
}

export async function getAnalyticsStats(params?: {
  period?: PeriodKey;
  from?: string;
  to?: string;
}): Promise<AnalyticsStats> {
  const { data } = await adminHttp.get<AnalyticsStats>('/admin/stats/analytics', { params });
  return data;
}

// Exports
export async function downloadOrdersExport(
  format: 'xlsx' | 'pdf',
  params?: {
    period?: PeriodKey;
    from?: string;
    to?: string;
    status?: OrderStatus | '';
  }
): Promise<void> {
  const endpoint =
    format === 'xlsx' ? '/admin/exports/orders.xlsx' : '/admin/exports/orders.pdf';
  const response = await adminHttp.get<Blob>(endpoint, {
    params,
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'] as string | undefined;
  let filename =
    format === 'xlsx'
      ? `commandes-diouan-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.xlsx`
      : `rapport-diouan-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.pdf`;

  if (disposition) {
    const match = /filename="?([^"]+)"?/.exec(disposition);
    if (match?.[1]) {
      filename = match[1];
    }
  }

  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}

// AI Insights
export async function trainAiDemandModel(horizonDays = 7): Promise<AiTrainResponse> {
  const { data } = await adminHttp.post<AiTrainResponse>('/admin/ai/forecast/train', {
    horizonDays,
  });
  return data;
}

export async function getAiDemandForecast(params?: {
  days?: number;
  productId?: string;
}): Promise<AiDemandForecastResponse> {
  const { data } = await adminHttp.get<AiDemandForecastResponse>('/admin/ai/forecast/demand', {
    params,
  });
  return data;
}

export async function getAiCustomerInsights(): Promise<AiCustomerInsightsResponse> {
  const { data } = await adminHttp.get<AiCustomerInsightsResponse>(
    '/admin/ai/insights/customers'
  );
  return data;
}

export async function getAiAssociations(minSupport = 0.05): Promise<AiAssociationsResponse> {
  const { data } = await adminHttp.get<AiAssociationsResponse>(
    '/admin/ai/insights/associations',
    { params: { minSupport } }
  );
  return data;
}

export async function getAiMatchImpact(): Promise<AiMatchImpactResponse> {
  const { data } = await adminHttp.get<AiMatchImpactResponse>(
    '/admin/ai/insights/match-impact'
  );
  return data;
}

// Admin Users (SUPER_ADMIN)
export async function getAdminUsers(): Promise<AdminUser[]> {
  const { data } = await adminHttp.get<{ users: AdminUser[] }>('/admin/users');
  return data.users;
}

export async function createAdminUser(payload: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}): Promise<AdminUser> {
  const { data } = await adminHttp.post<{ user: AdminUser }>('/admin/users', payload);
  return data.user;
}

export async function toggleAdminUserActive(id: string, isActive: boolean): Promise<AdminUser> {
  const { data } = await adminHttp.patch<{ user: AdminUser }>(`/admin/users/${id}`, {
    isActive,
  });
  return data.user;
}
