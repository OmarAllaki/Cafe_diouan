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
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coffee,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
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

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: '#f59e0b',
  ACCEPTED: '#38bdf8',
  PREPARING: '#818cf8',
  READY: '#34d399',
  COMPLETED: '#14b8a6',
  REFUSED: '#fb7185',
  CANCELLED: '#94a3b8',
};

export default function Dashboard() {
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
      toast.error(getApiErrorMessage(err, 'Impossible de charger le tableau de bord.'));
    } finally {
      setLoading(false);
    }
  }, [period, from, to]);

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
          name: ORDER_STATUS_META[status]?.label ?? status,
          value: count,
          color: STATUS_COLORS[status] ?? '#D4AF37',
        }))
    : [];

  const peakHoursData = (stats?.peakHours ?? []).map((item) => ({
    hour: `${String(item.hour).padStart(2, '0')}h`,
    orders: item.orders,
  }));

  const kpiCards = [
    {
      label: 'Clients inscrits',
      value: kpis?.totalCustomers ?? totalClientsFallback ?? 0,
      sub: `+${kpis?.newCustomers ?? 0} sur la période`,
      icon: Users,
      accent: 'text-sky-300 bg-sky-500/10 border-sky-400/25',
    },
    {
      label: 'Commandes totales',
      value: kpis?.totalOrders ?? 0,
      sub: `Taux d'acceptation : ${Math.round((kpis?.acceptanceRate ?? 0) * 100)}%`,
      icon: ShoppingBag,
      accent: 'text-[#D4AF37] bg-[#D4AF37]/10 border-[#D4AF37]/30',
    },
    {
      label: 'En attente',
      value: kpis?.pendingOrders ?? 0,
      sub: 'Action requise',
      icon: Clock,
      accent: 'text-amber-300 bg-amber-500/10 border-amber-400/30',
    },
    {
      label: 'Acceptées / En cours',
      value: acceptedCount,
      sub: 'En préparation ou prêtes',
      icon: CalendarCheck,
      accent: 'text-indigo-300 bg-indigo-500/10 border-indigo-400/25',
    },
    {
      label: 'Terminées',
      value: kpis?.completedOrders ?? 0,
      sub: `${kpis?.cancelledOrders ?? 0} annulées · ${kpis?.refusedOrders ?? 0} refusées`,
      icon: CheckCircle2,
      accent: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/25',
    },
    {
      label: "Commandes aujourd'hui",
      value: kpis?.todayOrders ?? 0,
      sub: 'Fuseau Africa/Casablanca',
      icon: TrendingUp,
      accent: 'text-teal-300 bg-teal-500/10 border-teal-400/25',
    },
    {
      label: 'Produits disponibles',
      value: kpis?.availableProducts ?? availableProductsFallback ?? 0,
      sub: 'Actifs sur le menu',
      icon: Coffee,
      accent: 'text-[#F5EFE6] bg-white/5 border-white/15',
    },
    {
      label: 'Chiffre d’affaires interne',
      value: kpis?.totalRevenue ? formatMoneyMad(kpis.totalRevenue) : 'Non chiffré',
      sub:
        kpis && kpis.pricedOrdersRatio > 0
          ? `Basé sur ${Math.round(kpis.pricedOrdersRatio * 100)}% des commandes terminées`
          : 'Renseignez les prix internes dans Produits',
      icon: TrendingUp,
      accent: 'text-[#D4AF37] bg-[#0D2622] border-[#D4AF37]/25',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5EFE6]">
            Tableau de bord
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            Vue d&apos;ensemble de l&apos;activité du Café Diouan en temps réel.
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
            className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#081322] px-3.5 py-2 text-xs font-medium text-[#D4AF37] transition hover:bg-[#D4AF37]/10 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg transition hover:border-[#D4AF37]/35"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#F5EFE6]/60">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#F5EFE6]">{card.value}</p>
                  <p className="mt-1 text-xs text-[#F5EFE6]/55">{card.sub}</p>
                </div>
                <div className={`rounded-xl border p-2.5 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F5EFE6]">
                Évolution des commandes
              </h2>
              <p className="text-xs text-[#F5EFE6]/55">
                Commandes reçues et terminées sur la période
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="text-xs font-medium text-[#D4AF37] hover:underline"
            >
              Voir toutes les commandes →
            </Link>
          </div>

          <div className="h-72 w-full">
            {(stats?.ordersOverTime?.length ?? 0) === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                Aucune commande enregistrée sur cette période.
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
                    name="Total commandes"
                    stroke="#D4AF37"
                    fillOpacity={1}
                    fill="url(#ordersGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Terminées"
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
          <h2 className="text-base font-semibold text-[#F5EFE6]">Répartition par statut</h2>
          <p className="mb-4 text-xs text-[#F5EFE6]/55">Distribution des commandes</p>
          <div className="h-56 w-full">
            {statusChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                Aucune donnée disponible.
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
          <h2 className="text-base font-semibold text-[#F5EFE6]">Heures de pointe</h2>
          <p className="mb-4 text-xs text-[#F5EFE6]/55">
            Volume de commandes par heure d&apos;arrivée prévue
          </p>
          <div className="h-64 w-full">
            {peakHoursData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                Pas encore de données d&apos;affluence.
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
                  <Bar dataKey="orders" name="Commandes" fill="#34d399" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <h2 className="text-base font-semibold text-[#F5EFE6]">Produits les plus demandés</h2>
          <p className="mb-4 text-xs text-[#F5EFE6]/55">
            Top des articles commandés sur la période
          </p>
          {(stats?.topProducts?.length ?? 0) === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-[#F5EFE6]/50">
              Aucun produit commandé sur cette période.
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
                        <span className="mr-2 text-xs text-[#D4AF37]">#{idx + 1}</span>
                        {prod.productName}
                      </span>
                      <span className="text-xs text-[#F5EFE6]/70">
                        {prod.quantity} unités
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
