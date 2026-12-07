import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coffee,
  Plus,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAdminCustomers,
  getAdminProducts,
  getApiErrorMessage,
  getDashboardStats,
  type DashboardStats,
  type OrderStatus,
  type PeriodKey,
} from '../../services/adminApi';
import { PeriodFilter } from '../../components/admin/PeriodFilter';
import { ORDER_STATUS_META } from '../../components/admin/OrderStatusBadge';
import { useAdminSocket } from '../../components/admin/AdminSocketContext';
import { formatMoneyMad } from '../../components/admin/formatters';
import { useLanguage } from '../../context/LanguageContext';

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: '#f59e0b',
  ACCEPTED: '#38bdf8',
  PREPARING: '#818cf8',
  READY: '#34d399',
  COMPLETED: '#14b8a6',
  REFUSED: '#fb7185',
  CANCELLED: '#94a3b8',
};

const STATUS_LABELS_AR: Record<OrderStatus, string> = {
  PENDING: 'قيد الانتظار',
  ACCEPTED: 'مقبولة',
  PREPARING: 'قيد التحضير',
  READY: 'جاهزة',
  COMPLETED: 'مكتملة',
  REFUSED: 'مرفوضة',
  CANCELLED: 'ملغاة',
};

export default function Dashboard() {
  const { t } = useLanguage();
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [totalClientsFallback, setTotalClientsFallback] = useState<number | null>(null);
  const [availableProductsFallback, setAvailableProductsFallback] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const { lastOrderEventAt } = useAdminSocket();

  const loadDashboard = useCallback(async () => {
    if (period === 'custom' && (!from || !to)) {
      return;
    }
    setLoading(true);
    try {
      const [dashboardData, customersPage, productsList] = await Promise.all([
        getDashboardStats({
          period,
          from: period === 'custom' ? from : undefined,
          to: period === 'custom' ? to : undefined,
        }),
        getAdminCustomers({ page: 1, limit: 1 }).catch(() => null),
        getAdminProducts({ includeArchived: false }).catch(() => null),
      ]);
      setStats(dashboardData);
      if (customersPage) {
        setTotalClientsFallback(customersPage.pagination.total);
      }
      if (productsList) {
        setAvailableProductsFallback(productsList.filter((p) => p.isAvailable).length);
      }
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Impossible de charger le tableau de bord.', 'تعذر تحميل لوحة التحكم.'),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [period, from, to, t]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, lastOrderEventAt]);

  const kpis = stats?.kpis;
  const acceptedCount =
    kpis?.acceptedOrders ??
    (stats?.ordersByStatus
      ? (stats.ordersByStatus.ACCEPTED ?? 0) +
        (stats.ordersByStatus.PREPARING ?? 0) +
        (stats.ordersByStatus.READY ?? 0)
      : 0);

  const statusChartData = stats?.ordersByStatus
    ? (Object.entries(stats.ordersByStatus) as Array<[OrderStatus, number]>)
        .filter(([, count]) => count > 0)
        .map(([status, count]) => ({
          status,
          name: t(ORDER_STATUS_META[status]?.label ?? status, STATUS_LABELS_AR[status] ?? status),
          value: count,
          color: STATUS_COLORS[status] ?? '#D4AF37',
        }))
    : [];

  const peakHoursData = (stats?.peakHours ?? []).map((item) => ({
    hour: `${String(item.hour).padStart(2, '0')}h`,
    orders: item.orders,
  }));

  const quickActions = [
    {
      to: '/admin/orders',
      label: t('Commandes', 'الطلبات'),
      icon: ShoppingBag,
      accent:
        'border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#D4AF37] hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/20',
    },
    {
      to: '/admin/products',
      label: t('+ Nouveau produit', '+ منتج جديد'),
      icon: Plus,
      accent:
        'border-emerald-400/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/60 hover:bg-emerald-500/20',
    },
    {
      to: '/admin/matches',
      label: t('Matchs', 'المباريات'),
      icon: Trophy,
      accent:
        'border-amber-400/30 bg-amber-500/10 text-amber-300 hover:border-amber-400/60 hover:bg-amber-500/20',
    },
    {
      to: '/admin/analytics',
      label: t('Analytique & Exports', 'التحليلات والتصدير'),
      icon: BarChart3,
      accent:
        'border-sky-400/30 bg-sky-500/10 text-sky-300 hover:border-sky-400/60 hover:bg-sky-500/20',
    },
  ];

  const kpiCards = [
    {
      key: 'customers',
      to: '/admin/customers',
      label: t('Clients inscrits', 'العملاء المسجلون'),
      value: kpis?.totalCustomers ?? totalClientsFallback ?? 0,
      sub: t(
        `+${kpis?.newCustomers ?? 0} sur la période`,
        `+${kpis?.newCustomers ?? 0} خلال الفترة`,
      ),
      icon: Users,
      accent: 'text-sky-300 bg-sky-500/10 border-sky-400/25',
    },
    {
      key: 'total-orders',
      to: '/admin/orders',
      label: t('Commandes totales', 'إجمالي الطلبات'),
      value: kpis?.totalOrders ?? 0,
      sub: t(
        `Taux d'acceptation : ${Math.round((kpis?.acceptanceRate ?? 0) * 100)}%`,
        `نسبة القبول: ${Math.round((kpis?.acceptanceRate ?? 0) * 100)}%`,
      ),
      icon: ShoppingBag,
      accent: 'text-[#D4AF37] bg-[#D4AF37]/10 border-[#D4AF37]/30',
    },
    {
      key: 'pending-orders',
      to: '/admin/orders',
      label: t('En attente', 'قيد الانتظار'),
      value: kpis?.pendingOrders ?? 0,
      sub: t('Action requise', 'إجراء مطلوب'),
      icon: Clock,
      accent: 'text-amber-300 bg-amber-500/10 border-amber-400/30',
    },
    {
      key: 'accepted-orders',
      to: '/admin/orders',
      label: t('Acceptées / En cours', 'مقبولة / قيد التحضير'),
      value: acceptedCount,
      sub: t('En préparation ou prêtes', 'قيد التحضير أو جاهزة'),
      icon: CalendarCheck,
      accent: 'text-indigo-300 bg-indigo-500/10 border-indigo-400/25',
    },
    {
      key: 'completed-orders',
      to: '/admin/orders',
      label: t('Terminées', 'مكتملة'),
      value: kpis?.completedOrders ?? 0,
      sub: t(
        `${kpis?.cancelledOrders ?? 0} annulées · ${kpis?.refusedOrders ?? 0} refusées`,
        `${kpis?.cancelledOrders ?? 0} ملغاة · ${kpis?.refusedOrders ?? 0} مرفوضة`,
      ),
      icon: CheckCircle2,
      accent: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/25',
    },
    {
      key: 'today-orders',
      to: '/admin/orders',
      label: t("Commandes aujourd'hui", 'طلبات اليوم'),
      value: kpis?.todayOrders ?? 0,
      sub: t('Fuseau Africa/Casablanca', 'توقيت الدار البيضاء'),
      icon: TrendingUp,
      accent: 'text-teal-300 bg-teal-500/10 border-teal-400/25',
    },
    {
      key: 'available-products',
      to: '/admin/products',
      label: t('Produits disponibles', 'المنتجات المتوفرة'),
      value: kpis?.availableProducts ?? availableProductsFallback ?? 0,
      sub: t('Actifs sur le menu', 'نشطة في القائمة'),
      icon: Coffee,
      accent: 'text-[#F5EFE6] bg-white/5 border-white/15',
    },
    {
      key: 'internal-revenue',
      to: '/admin/analytics',
      label: t('Chiffre d’affaires interne', 'رقم المعاملات الداخلي'),
      value: kpis?.totalRevenue
        ? formatMoneyMad(kpis.totalRevenue)
        : t('Non chiffré', 'غير محدد'),
      sub:
        kpis && kpis.pricedOrdersRatio > 0
          ? t(
              `Basé sur ${Math.round(kpis.pricedOrdersRatio * 100)}% des commandes terminées`,
              `بناءً على ${Math.round(kpis.pricedOrdersRatio * 100)}% من الطلبات المكتملة`,
            )
          : t(
              'Renseignez les prix internes dans Produits',
              'أدخل الأسعار الداخلية في قسم المنتجات',
            ),
      icon: TrendingUp,
      accent: 'text-[#D4AF37] bg-[#0D2622] border-[#D4AF37]/25',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5EFE6]">
            {t('Tableau de bord', 'لوحة التحكم')}
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            {t(
              "Vue d'ensemble de l'activité du Café Diouan en temps réel.",
              'نظرة شاملة على نشاط مقهى الديوان في الوقت الفعلي.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PeriodFilter
            period={period}
            from={from}
            to={to}
            onPeriodChange={setPeriod}
            onFromChange={setFrom}
            onToChange={setTo}
          />
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="pill-transition inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#081322] px-3.5 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t('Actualiser', 'تحديث')}
          </button>
        </div>
      </div>

      {/* Quick Actions Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className={`pill-transition inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-sm ${action.accent}`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{action.label}</span>
            </Link>
          );
        })}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.key}
              to={card.to}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="group animate-fade-up card-hover-lift-dark block rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#F5EFE6]/60 transition-colors group-hover:text-[#D4AF37]">
                    <span className="truncate">{card.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#F5EFE6]">{card.value}</p>
                  <p className="mt-1 text-xs text-[#F5EFE6]/55">{card.sub}</p>
                </div>
                <div
                  className={`shrink-0 rounded-xl border p-2.5 transition-transform duration-200 group-hover:scale-105 ${card.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#F5EFE6]">
                {t('Évolution des commandes', 'تطور الطلبات')}
              </h2>
              <p className="text-xs text-[#F5EFE6]/55">
                {t(
                  'Commandes reçues et terminées sur la période',
                  'الطلبات المستلمة والمكتملة خلال الفترة',
                )}
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="text-xs font-medium text-[#D4AF37] hover:underline"
            >
              {t('Voir toutes les commandes →', 'عرض جميع الطلبات ←')}
            </Link>
          </div>

          <div className="h-72 w-full">
            {(stats?.ordersOverTime?.length ?? 0) === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                {t(
                  'Aucune commande enregistrée sur cette période.',
                  'لا توجد طلبات مسجلة خلال هذه الفترة.',
                )}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.ordersOverTime ?? []}>
                  <defs>
                    <linearGradient id="ordersGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                      color: '#F5EFE6',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    name={t('Total commandes', 'إجمالي الطلبات')}
                    stroke="#D4AF37"
                    fillOpacity={1}
                    fill="url(#ordersGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name={t('Terminées', 'مكتملة')}
                    stroke="#34d399"
                    fillOpacity={1}
                    fill="url(#completedGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <h2 className="text-base font-semibold text-[#F5EFE6]">
            {t('Répartition par statut', 'التوزيع حسب الحالة')}
          </h2>
          <p className="mb-4 text-xs text-[#F5EFE6]/55">
            {t('Distribution des commandes', 'توزيع الطلبات')}
          </p>
          <div className="h-56 w-full">
            {statusChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                {t('Aucune donnée disponible.', 'لا توجد بيانات متاحة.')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {statusChartData.map((entry) => (
                      <Cell key={entry.status} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                      color: '#F5EFE6',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {statusChartData.map((item) => (
              <div key={item.status} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-[#F5EFE6]/75">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-[#F5EFE6]">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <h2 className="text-base font-semibold text-[#F5EFE6]">
            {t('Heures de pointe', 'ساعات الذروة')}
          </h2>
          <p className="mb-4 text-xs text-[#F5EFE6]/55">
            {t(
              "Volume de commandes par heure d'arrivée prévue",
              'حجم الطلبات حسب ساعة الوصول المتوقعة',
            )}
          </p>
          <div className="h-64 w-full">
            {peakHoursData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                {t("Pas encore de données d'affluence.", 'لا توجد بيانات إقبال بعد.')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakHoursData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                      color: '#F5EFE6',
                    }}
                  />
                  <Bar
                    dataKey="orders"
                    name={t('Commandes', 'الطلبات')}
                    fill="#34d399"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <h2 className="text-base font-semibold text-[#F5EFE6]">
            {t('Produits les plus demandés', 'المنتجات الأكثر طلباً')}
          </h2>
          <p className="mb-4 text-xs text-[#F5EFE6]/55">
            {t('Top des articles commandés sur la période', 'أكثر المنتجات طلباً خلال الفترة')}
          </p>
          {(stats?.topProducts?.length ?? 0) === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-[#F5EFE6]/50">
              {t(
                'Aucun produit commandé sur cette période.',
                'لم يُطلب أي منتج خلال هذه الفترة.',
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {stats?.topProducts.slice(0, 6).map((prod, idx) => {
                const maxQty = stats.topProducts[0]?.quantity || 1;
                const pct = Math.max(8, Math.round((prod.quantity / maxQty) * 100));
                return (
                  <div key={prod.productId || prod.productName} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[#F5EFE6]">
                        <span className="me-2 text-xs text-[#D4AF37]">#{idx + 1}</span>
                        {prod.productName}
                      </span>
                      <span className="text-xs text-[#F5EFE6]/70">
                        {prod.quantity} {t('unités', 'وحدة')}
                        {prod.revenue ? ` · ${formatMoneyMad(prod.revenue)}` : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0D2622] via-emerald-500 to-[#D4AF37]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
