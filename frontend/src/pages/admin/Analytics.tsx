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
import { useLanguage, type Lang } from '../../context/LanguageContext';
import { translateCategory, translateProduct } from '../../utils/translateCatalog';

const WEEKDAY_MAP: Record<string, { fr: string; ar: string }> = {
  '1': { fr: 'Lundi', ar: 'الإثنين' },
  '2': { fr: 'Mardi', ar: 'الثلاثاء' },
  '3': { fr: 'Mercredi', ar: 'الأربعاء' },
  '4': { fr: 'Jeudi', ar: 'الخميس' },
  '5': { fr: 'Vendredi', ar: 'الجمعة' },
  '6': { fr: 'Samedi', ar: 'السبت' },
  '7': { fr: 'Dimanche', ar: 'الأحد' },
  '0': { fr: 'Dimanche', ar: 'الأحد' },
  lundi: { fr: 'Lundi', ar: 'الإثنين' },
  mardi: { fr: 'Mardi', ar: 'الثلاثاء' },
  mercredi: { fr: 'Mercredi', ar: 'الأربعاء' },
  jeudi: { fr: 'Jeudi', ar: 'الخميس' },
  vendredi: { fr: 'Vendredi', ar: 'الجمعة' },
  samedi: { fr: 'Samedi', ar: 'السبت' },
  dimanche: { fr: 'Dimanche', ar: 'الأحد' },
  monday: { fr: 'Lundi', ar: 'الإثنين' },
  tuesday: { fr: 'Mardi', ar: 'الثلاثاء' },
  wednesday: { fr: 'Mercredi', ar: 'الأربعاء' },
  thursday: { fr: 'Jeudi', ar: 'الخميس' },
  friday: { fr: 'Vendredi', ar: 'الجمعة' },
  saturday: { fr: 'Samedi', ar: 'السبت' },
  sunday: { fr: 'Dimanche', ar: 'الأحد' },
};

function translateWeekday(raw: string | number | undefined, lang: Lang): string {
  if (raw === undefined || raw === null) return '';
  const key = String(raw).trim().toLowerCase();
  const entry = WEEKDAY_MAP[key];
  if (entry) return lang === 'ar' ? entry.ar : entry.fr;
  return String(raw);
}

type AnalyticsStatsExtended = AnalyticsStats & {
  matchComparison?: {
    withMatch: number;
    withoutMatch: number;
  };
  regularCustomers?: Array<{
    clientId?: string;
    id?: string;
    firstName: string;
    lastName: string;
    username: string;
    orders?: number;
    ordersCount?: number;
    totalSpent?: string | null;
  }>;
};

export default function Analytics() {
  const { lang, t } = useLanguage();
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [analytics, setAnalytics] = useState<AnalyticsStatsExtended | null>(null);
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
      setAnalytics(aData as AnalyticsStatsExtended);
      setDashboard(dData);
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Erreur lors du chargement des statistiques.', 'حدث خطأ أثناء تحميل الإحصائيات.')
        )
      );
    } finally {
      setLoading(false);
    }
  }, [period, from, to, t]);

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
      toast.success(
        t(
          `Export ${format.toUpperCase()} téléchargé.`,
          `تم تنزيل ملف ${format.toUpperCase()} بنجاح.`
        )
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, t("Échec de l'export.", 'فشل التصدير.')));
    } finally {
      setExporting(null);
    }
  };

  const formatInternalTotal = (amount: string | number | null | undefined): string => {
    if (amount === null || amount === undefined || amount === '') {
      return t('Non défini', 'غير محدد');
    }
    const num = typeof amount === 'number' ? amount : Number.parseFloat(amount);
    if (Number.isNaN(num)) {
      return t('Non défini', 'غير محدد');
    }
    if (lang === 'ar') {
      return `${num.toFixed(2)} د.م`;
    }
    return formatMoneyMad(num);
  };

  const rawOrdersOverTime = analytics?.ordersOverTime ?? dashboard?.ordersOverTime ?? [];
  const ordersOverTime = rawOrdersOverTime.map((d) => ({
    date: d.date,
    orders: d.orders,
  }));
  const topProducts = (analytics?.topProducts ?? dashboard?.topProducts ?? []).map((p) => ({
    ...p,
    displayName: translateProduct(p.productName, lang),
  }));
  const peakHours = (analytics?.peakHours ?? dashboard?.peakHours ?? []).map((h) => ({
    hour:
      lang === 'ar'
        ? `${String(h.hour).padStart(2, '0')}:00`
        : `${String(h.hour).padStart(2, '0')}h`,
    orders: h.orders,
  }));
  const ordersByWeekday = (analytics?.ordersByWeekday ?? []).map((item) => {
    const raw = item as { weekday?: string | number; label?: string; orders: number };
    return {
      ...item,
      weekdayLabel: translateWeekday(raw.label ?? raw.weekday, lang),
    };
  });
  const topCategories = (analytics?.topCategories ?? []).map((c) => ({
    ...c,
    displayName: translateCategory(c.categoryName, lang),
  }));
  const topCustomers = analytics?.topCustomers ?? analytics?.regularCustomers ?? [];
  const withMatchOrders =
    analytics?.matchImpact?.withMatchOrders ?? analytics?.matchComparison?.withMatch ?? 0;
  const withoutMatchOrders =
    analytics?.matchImpact?.withoutMatchOrders ?? analytics?.matchComparison?.withoutMatch ?? 0;
  const hasSummaryCards = Boolean(
    analytics?.matchImpact ||
      analytics?.matchComparison ||
      typeof analytics?.cancellationRate === 'number'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">
            {t('Analytique & Rapports', 'التحليلات والتقارير')}
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            {t(
              'Tendances, produits phares, affluence et exports comptables/opérationnels.',
              'الاتجاهات، المنتجات الأكثر طلباً، ساعات الإقبال وتصدير التقارير.'
            )}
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
            {exporting === 'xlsx'
              ? t('Export...', 'جارٍ التصدير...')
              : t('Exporter Excel (.xlsx)', 'تصدير Excel (.xlsx)')}
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport('pdf')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37]/25 disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            {exporting === 'pdf'
              ? t('Export...', 'جارٍ التصدير...')
              : t('Exporter PDF', 'تصدير PDF')}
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
          {t('Actualiser', 'تحديث')}
        </button>
      </div>

      {/* Match Impact & Cancellation Summary */}
      {hasSummaryCards && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
            <p className="text-xs uppercase tracking-wider text-[#F5EFE6]/60">
              {t('Commandes lors de matchs', 'الطلبات أثناء المباريات')}
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#D4AF37]">{withMatchOrders}</p>
          </div>
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
            <p className="text-xs uppercase tracking-wider text-[#F5EFE6]/60">
              {t('Commandes hors matchs', 'الطلبات خارج أوقات المباريات')}
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#F5EFE6]">{withoutMatchOrders}</p>
          </div>
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
            <p className="text-xs uppercase tracking-wider text-[#F5EFE6]/60">
              {t("Taux d'annulation", 'نسبة الإلغاء')}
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
          <h2 className="mb-3 text-base font-semibold text-[#F5EFE6]">
            {t('Commandes par jour', 'الطلبات حسب اليوم')}
          </h2>
          <div className="h-64 w-full">
            {ordersOverTime.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                {t('Aucune donnée sur la période.', 'لا توجد بيانات خلال هذه الفترة.')}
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
                      color: '#F5EFE6',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    name={t('Commandes', 'الطلبات')}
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
            {t('Jours les plus chargés', 'الأيام الأكثر إقبالاً')}
          </h2>
          <div className="h-64 w-full">
            {ordersByWeekday.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                {t('Aucune donnée hebdomadaire disponible.', 'لا توجد بيانات أسبوعية متاحة.')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ordersByWeekday}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="weekdayLabel" stroke="#94a3b8" fontSize={11} />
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
                    fill="#38bdf8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
          <h2 className="mb-3 text-base font-semibold text-[#F5EFE6]">
            {t('Top Produits', 'المنتجات الأكثر طلباً')}
          </h2>
          <div className="h-64 w-full">
            {topProducts.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                {t('Aucun produit commandé.', 'لم يُطلب أي منتج.')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts.slice(0, 8)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="displayName"
                    stroke="#94a3b8"
                    fontSize={11}
                    width={120}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                      color: '#F5EFE6',
                    }}
                  />
                  <Bar
                    dataKey="quantity"
                    name={t('Quantité', 'الكمية')}
                    fill="#D4AF37"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
          <h2 className="mb-3 text-base font-semibold text-[#F5EFE6]">
            {t('Top Catégories & Heures de pointe', 'أهم الفئات وساعات الذروة')}
          </h2>
          <div className="h-64 w-full">
            {topCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCategories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="displayName" stroke="#94a3b8" fontSize={11} />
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
                    dataKey="quantity"
                    name={t('Articles', 'المنتجات')}
                    fill="#34d399"
                    radius={[6, 6, 0, 0]}
                  />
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
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#F5EFE6]/50">
                {t('Aucune donnée disponible.', 'لا توجد بيانات متاحة.')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Most Regular Clients */}
      <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#F5EFE6]">
            {t('Clients les plus réguliers', 'الزبائن الأكثر تردداً')}
          </h2>
          <Download className="h-4 w-4 text-[#D4AF37]/60" />
        </div>
        {topCustomers.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#F5EFE6]/55">
            {t(
              'Pas encore de clients réguliers sur cette période.',
              'لا يوجد زبائن متكررون بعد خلال هذه الفترة.'
            )}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-[#D4AF37]">
                <tr>
                  <th className="px-3 py-2.5 text-start">{t('Client', 'الزبون')}</th>
                  <th className="px-3 py-2.5 text-start">
                    {t("Nom d'utilisateur", 'اسم المستخدم')}
                  </th>
                  <th className="px-3 py-2.5 text-center">{t('Commandes', 'الطلبات')}</th>
                  <th className="px-3 py-2.5 text-end">{t('Total interne', 'الإجمالي الداخلي')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {topCustomers.map((c, idx) => {
                  const ordersCount =
                    'ordersCount' in c && typeof c.ordersCount === 'number'
                      ? c.ordersCount
                      : 'orders' in c && typeof c.orders === 'number'
                        ? c.orders
                        : 0;
                  return (
                    <tr key={c.clientId ?? c.id ?? idx}>
                      <td className="px-3 py-2.5 font-medium text-[#F5EFE6]">
                        {c.firstName} {c.lastName}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-[#D4AF37]" dir="ltr">
                        @{c.username}
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold text-emerald-300">
                        {ordersCount}
                      </td>
                      <td className="px-3 py-2.5 text-end text-xs text-[#F5EFE6]/75">
                        {formatInternalTotal(c.totalSpent)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
