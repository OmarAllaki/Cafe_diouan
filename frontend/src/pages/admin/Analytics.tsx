import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, FileText, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  downloadOrdersExport,
  getAnalyticsStats,
  getApiErrorMessage,
  getDashboardStats,
  type AnalyticsStats,
  type DashboardStats,
  type PeriodKey,
} from '../../services/adminApi';
import { PeriodFilter } from '../../components/admin/PeriodFilter';
import { formatMoneyMad } from '../../components/admin/formatters';

export default function Analytics() {
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [analytics, setAnalytics] = useState<AnalyticsStats | null>(null);
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);

  const loadAnalytics = useCallback(async () => {
    if (period === 'custom' && (!from || !to)) return;
    setLoading(true);
    try {
      const params = {
        period,
        from: period === 'custom' ? from : undefined,
        to: period === 'custom' ? to : undefined,
      };
      const [aData, dData] = await Promise.all([
        getAnalyticsStats(params),
        getDashboardStats(params),
      ]);
      setAnalytics(aData);
      setDashboard(dData);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors du chargement des statistiques.'));
    } finally {
      setLoading(false);
    }
  }, [period, from, to]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    setExporting(format);
    try {
      await downloadOrdersExport(format, {
        period,
        from: period === 'custom' ? from : undefined,
        to: period === 'custom' ? to : undefined,
      });
      toast.success(`Export ${format.toUpperCase()} téléchargé.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Échec de l'export."));
    } finally {
      setExporting(null);
    }
  };

  const rawOrdersOverTime = analytics?.ordersOverTime ?? dashboard?.ordersOverTime ?? [];
  const ordersOverTime = rawOrdersOverTime.map((d) => ({
    date: d.date,
    orders: d.orders,
  }));
  const topProducts = analytics?.topProducts ?? dashboard?.topProducts ?? [];
  const peakHours = (analytics?.peakHours ?? dashboard?.peakHours ?? []).map((h) => ({
    hour: `${String(h.hour).padStart(2, '0')}h`,
    orders: h.orders,
  }));
  const ordersByWeekday = analytics?.ordersByWeekday ?? [];
  const topCategories = analytics?.topCategories ?? [];
  const topCustomers = analytics?.topCustomers ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">Analytique &amp; Rapports</h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            Tendances, produits phares, affluence et exports comptables/opérationnels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport('xlsx')}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {exporting === 'xlsx' ? 'Export...' : 'Exporter Excel (.xlsx)'}
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport('pdf')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/25 disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            {exporting === 'pdf' ? 'Export...' : 'Exporter PDF'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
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
          onClick={() => void loadAnalytics()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-1.5 text-xs text-[#F5EFE6]/80 hover:bg-white/5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </button>
      </div>

      {/* Match Impact & Cancellation Summary */}
      {(analytics?.matchImpact || typeof analytics?.cancellationRate === 'number') && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
            <p className="text-xs uppercase tracking-wider text-[#F5EFE6]/60">
              Commandes lors de matchs
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#D4AF37]">
              {analytics?.matchImpact?.withMatchOrders ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
            <p className="text-xs uppercase tracking-wider text-[#F5EFE6]/60">
              Commandes hors matchs
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#F5EFE6]">
              {analytics?.matchImpact?.withoutMatchOrders ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
            <p className="text-xs uppercase tracking-wider text-[#F5EFE6]/60">
              Taux d&apos;annulation
            </p>
            <p className="mt-1.5 text-2xl font-bold text-rose-300">
              {Math.round((analytics?.cancellationRate ?? 0) * 100)}%
            </p>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
          <h2 className="mb-3 text-base font-semibold text-[#F5EFE6]">Commandes par jour</h2>
          <div className="h-64 w-full">
            {ordersOverTime.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                Aucune donnée sur la période.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ordersOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    name="Commandes"
                    stroke="#D4AF37"
                    fill="#D4AF37"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
          <h2 className="mb-3 text-base font-semibold text-[#F5EFE6]">
            Jours les plus chargés
          </h2>
          <div className="h-64 w-full">
            {ordersByWeekday.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                Aucune donnée hebdomadaire disponible.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ordersByWeekday}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="weekday" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                    }}
                  />
                  <Bar dataKey="orders" name="Commandes" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
          <h2 className="mb-3 text-base font-semibold text-[#F5EFE6]">Top Produits</h2>
          <div className="h-64 w-full">
            {topProducts.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                Aucun produit commandé.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts.slice(0, 8)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="productName"
                    stroke="#94a3b8"
                    fontSize={11}
                    width={120}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                    }}
                  />
                  <Bar dataKey="quantity" name="Quantité" fill="#D4AF37" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
          <h2 className="mb-3 text-base font-semibold text-[#F5EFE6]">
            Top Catégories &amp; Heures de pointe
          </h2>
          <div className="h-64 w-full">
            {topCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCategories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="categoryName" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                    }}
                  />
                  <Bar dataKey="quantity" name="Articles" fill="#34d399" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : peakHours.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakHours}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                    }}
                  />
                  <Bar dataKey="orders" name="Commandes" fill="#34d399" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                Aucune donnée disponible.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Most Regular Clients */}
      <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#F5EFE6]">Clients les plus réguliers</h2>
          <Download className="h-4 w-4 text-[#D4AF37]/60" />
        </div>
        {topCustomers.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#F5EFE6]/55">
            Pas encore de clients réguliers sur cette période.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-[#D4AF37]">
                <tr>
                  <th className="px-3 py-2.5">Client</th>
                  <th className="px-3 py-2.5">Username</th>
                  <th className="px-3 py-2.5 text-center">Commandes</th>
                  <th className="px-3 py-2.5 text-right">Total interne</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {topCustomers.map((c, idx) => (
                  <tr key={c.clientId ?? c.id ?? idx}>
                    <td className="px-3 py-2.5 font-medium text-[#F5EFE6]">
                      {c.firstName} {c.lastName}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-[#D4AF37]">
                      @{c.username}
                    </td>
                    <td className="px-3 py-2.5 text-center font-semibold text-emerald-300">
                      {c.ordersCount}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs text-[#F5EFE6]/75">
                      {formatMoneyMad(c.totalSpent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
