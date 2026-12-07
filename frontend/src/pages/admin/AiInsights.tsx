import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Brain,
  Cpu,
  Link2,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAiAssociations,
  getAiCustomerInsights,
  getAiDemandForecast,
  getAiMatchImpact,
  getApiErrorMessage,
  trainAiDemandModel,
  type AiAssociationsResponse,
  type AiCustomerInsightsResponse,
  type AiDemandForecastResponse,
  type AiInsufficientData,
  type AiMatchImpactResponse,
  type AiTrainOk,
} from '../../services/adminApi';
import { useLanguage, type Lang } from '../../context/LanguageContext';
import { translateProduct } from '../../utils/translateCatalog';

const REQUIREMENT_LABELS: Record<string, { fr: string; ar: string }> = {
  minDistinctDays: { fr: 'Jours distincts requis', ar: 'الأيام المختلفة المطلوبة' },
  currentDistinctDays: { fr: 'Jours distincts actuels', ar: 'الأيام المختلفة الحالية' },
  minOrders: { fr: 'Commandes terminées requises', ar: 'الطلبات المكتملة المطلوبة' },
  currentOrders: { fr: 'Commandes terminées actuelles', ar: 'الطلبات المكتملة الحالية' },
  minCustomers: { fr: 'Clients actifs requis', ar: 'الزبائن النشطون المطلوبون' },
  currentCustomers: { fr: 'Clients actifs actuels', ar: 'الزبائن النشطون الحاليون' },
  minMultiItemOrders: {
    fr: 'Commandes multi-produits requises',
    ar: 'الطلبات متعددة المنتجات المطلوبة',
  },
  currentMultiItemOrders: {
    fr: 'Commandes multi-produits actuelles',
    ar: 'الطلبات متعددة المنتجات الحالية',
  },
  minMatchDays: { fr: 'Jours avec match requis', ar: 'أيام المباريات المطلوبة' },
  currentMatchDays: { fr: 'Jours avec match actuels', ar: 'أيام المباريات الحالية' },
  minNonMatchDays: { fr: 'Jours sans match requis', ar: 'الأيام بدون مباريات المطلوبة' },
  currentNonMatchDays: { fr: 'Jours sans match actuels', ar: 'الأيام بدون مباريات الحالية' },
};

const INSUFFICIENT_MESSAGES_AR: Record<string, string> = {
  'Historique insuffisant pour générer une prévision fiable.':
    'السجل التاريخي غير كافٍ لإنشاء توقعات موثوقة.',
  'Historique insuffisant pour analyser les clients.':
    'السجل التاريخي غير كافٍ لتحليل عادات الزبائن.',
  'Historique insuffisant pour calculer les associations de produits.':
    'السجل التاريخي غير كافٍ لحساب ارتباطات المنتجات.',
  'Échantillon insuffisant pour comparer les jours avec match et sans match (aucune corrélation ne peut être estimée).':
    'العينة غير كافية لمقارنة أيام المباريات بالأيام العادية (لا يمكن تقدير أي ارتباط حالياً).',
};

const SEGMENT_LABELS_AR: Record<string, string> = {
  CHAMPIONS: 'الزبائن الأوفياء',
  LOYAL: 'الزبائن المعتادون',
  AT_RISK: 'بحاجة لإعادة تواصل',
  NEW: 'زبائن جدد',
};

function translateInsufficientMessage(message: string, lang: Lang): string {
  if (lang !== 'ar') return message;
  const trimmed = message.trim();
  if (INSUFFICIENT_MESSAGES_AR[trimmed]) {
    return INSUFFICIENT_MESSAGES_AR[trimmed];
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('historique insuffisant') || lower.includes('échantillon insuffisant')) {
    return 'البيانات التاريخية غير كافية حالياً لإجراء هذا التحليل.';
  }
  return message;
}

function translateSegmentLabel(segment: string, fallbackLabel: string, lang: Lang): string {
  if (lang !== 'ar') return fallbackLabel;
  return SEGMENT_LABELS_AR[segment.toUpperCase()] ?? fallbackLabel;
}

function InsufficientDataCard({
  title,
  data,
}: {
  title: string;
  data: AiInsufficientData;
}) {
  const { lang } = useLanguage();
  return (
    <div className="rounded-2xl border border-amber-400/25 bg-amber-500/5 p-5">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-amber-200">{title}</h3>
          <p className="mt-1 text-xs text-[#F5EFE6]/80">
            {translateInsufficientMessage(data.message, lang)}
          </p>
          {data.requirements && Object.keys(data.requirements).length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(data.requirements).map(([key, val]) => {
                const labelEntry = REQUIREMENT_LABELS[key];
                const label = labelEntry ? (lang === 'ar' ? labelEntry.ar : labelEntry.fr) : key;
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-white/10 bg-[#0B192C]/80 px-3 py-2"
                  >
                    <p className="text-[10px] text-[#F5EFE6]/55">{label}</p>
                    <p className="mt-0.5 text-sm font-bold text-[#D4AF37]">{val}</p>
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

export default function AiInsights() {
  const { lang, t } = useLanguage();
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [lastTrainResult, setLastTrainResult] = useState<AiTrainOk | null>(null);

  const [forecast, setForecast] = useState<AiDemandForecastResponse | null>(null);
  const [customerInsights, setCustomerInsights] =
    useState<AiCustomerInsightsResponse | null>(null);
  const [associations, setAssociations] = useState<AiAssociationsResponse | null>(null);
  const [matchImpact, setMatchImpact] = useState<AiMatchImpactResponse | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setServiceError(null);
    try {
      const [fRes, cRes, aRes, mRes] = await Promise.all([
        getAiDemandForecast({ days }),
        getAiCustomerInsights(),
        getAiAssociations(0.05),
        getAiMatchImpact(),
      ]);
      setForecast(fRes);
      setCustomerInsights(cRes);
      setAssociations(aRes);
      setMatchImpact(mRes);
    } catch (err) {
      const msg = getApiErrorMessage(
        err,
        t(
          'Le service IA est momentanément indisponible.',
          'خدمة الذكاء الاصطناعي غير متوفرة مؤقتاً.'
        )
      );
      setServiceError(msg);
    } finally {
      setLoading(false);
    }
  }, [days, t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleTrainModel = async () => {
    setTraining(true);
    try {
      const res = await trainAiDemandModel(days);
      if (res.status === 'insufficient_data') {
        toast(translateInsufficientMessage(res.message, lang), { icon: 'ℹ️' });
      } else {
        setLastTrainResult(res);
        toast.success(
          t(
            `Modèle entraîné (${res.modelVersion}).`,
            `تم تدريب النموذج بنجاح (${res.modelVersion}).`
          )
        );
        await loadAll();
      }
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Échec de l'entraînement du modèle.", 'فشل تدريب النموذج.')
        )
      );
    } finally {
      setTraining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-[#F5EFE6]">
            <Brain className="h-6 w-6 text-[#D4AF37]" />
            {t('IA & Prévisions', 'الذكاء الاصطناعي والتوقعات')}
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            {t(
              'Prévision de la demande, habitudes clients, associations de produits et impact des matchs (basé uniquement sur vos données réelles).',
              'توقع الطلب، عادات الزبائن، ارتباطات المنتجات وتأثير أيام المباريات (بناءً على بياناتك الحقيقية فقط).'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label={t('Horizon de prévision', 'أفق التوقع')}
            className="rounded-xl border border-white/15 bg-[#081322] px-3 py-2 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value={7}>{t('Horizon : 7 jours', 'الأفق: 7 أيام')}</option>
            <option value={14}>{t('Horizon : 14 jours', 'الأفق: 14 يوماً')}</option>
            <option value={30}>{t('Horizon : 30 jours', 'الأفق: 30 يوماً')}</option>
          </select>

          <button
            type="button"
            disabled={training}
            onClick={() => void handleTrainModel()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B192C] transition hover:bg-[#e2be49] disabled:opacity-50"
          >
            <Cpu className={`h-4 w-4 ${training ? 'animate-pulse' : ''}`} />
            {training
              ? t('Entraînement...', 'جارٍ التدريب...')
              : t('Entraîner le modèle', 'تدريب النموذج')}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#081322] px-3 py-2 text-xs text-[#F5EFE6]/80 hover:bg-white/5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t('Actualiser', 'تحديث')}
          </button>
        </div>
      </div>

      {serviceError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
          {serviceError}
        </div>
      )}

      {lastTrainResult && (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
          {lang === 'ar' ? (
            <>
              تم تدريب النموذج <strong>{lastTrainResult.modelVersion}</strong> على{' '}
              <strong>{lastTrainResult.trainedOn.ordersCount}</strong> طلب (
              {lastTrainResult.trainedOn.distinctDays} يوم) · MAE:{' '}
              <strong>{lastTrainResult.metrics.mae}</strong> · RMSE:{' '}
              <strong>{lastTrainResult.metrics.rmse}</strong>
            </>
          ) : (
            <>
              Modèle <strong>{lastTrainResult.modelVersion}</strong> entraîné sur{' '}
              <strong>{lastTrainResult.trainedOn.ordersCount}</strong> commandes (
              {lastTrainResult.trainedOn.distinctDays} jours) · MAE :{' '}
              <strong>{lastTrainResult.metrics.mae}</strong> · RMSE :{' '}
              <strong>{lastTrainResult.metrics.rmse}</strong>
            </>
          )}
        </div>
      )}

      {/* 1. Demand Forecast */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="text-base font-semibold text-[#F5EFE6]">
              {t(
                `Prévision de la demande (${days} prochains jours)`,
                `توقع الطلب (الأيام الـ ${days} القادمة)`
              )}
            </h2>
          </div>
          {forecast?.status === 'ok' && (
            <span className="font-mono text-[11px] text-[#D4AF37]/80">
              {forecast.modelVersion}
            </span>
          )}
        </div>

        {loading && !forecast ? (
          <p className="py-8 text-center text-sm text-[#F5EFE6]/55">
            {t('Chargement...', 'جارٍ التحميل...')}
          </p>
        ) : forecast?.status === 'insufficient_data' ? (
          <InsufficientDataCard
            title={t('Prévision de demande indisponible', 'توقع الطلب غير متاح حالياً')}
            data={forecast}
          />
        ) : forecast?.status === 'ok' ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={forecast.forecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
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
                    dataKey="upperBound"
                    name={t('Borne haute', 'الحد الأعلى')}
                    stroke="transparent"
                    fill="#D4AF37"
                    fillOpacity={0.12}
                  />
                  <Line
                    type="monotone"
                    dataKey="predictedOrders"
                    name={t('Commandes prévues', 'الطلبات المتوقعة')}
                    stroke="#D4AF37"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="actualOrders"
                    name={t('Commandes réelles', 'الطلبات الفعلية')}
                    stroke="#34d399"
                    strokeWidth={2}
                    connectNulls={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                {t('Produits attendus en hausse', 'المنتجات المتوقع ارتفاع طلبها')}
              </h3>
              {forecast.topProductsExpected.length === 0 ? (
                <p className="text-xs text-[#F5EFE6]/55">
                  {t('Aucune estimation par produit.', 'لا توجد تقديرات حسب المنتج.')}
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {forecast.topProductsExpected.map((p) => (
                    <li
                      key={p.productId}
                      className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2"
                    >
                      <span className="font-medium text-[#F5EFE6]">
                        {translateProduct(p.productName, lang)}
                      </span>
                      <span className="font-semibold text-emerald-300">
                        ~{Math.round(p.predictedQuantity)} {t('unités', 'وحدة')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {/* 2. Customer Habits & Segmentation */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-5 w-5 text-sky-300" />
          <h2 className="text-base font-semibold text-[#F5EFE6]">
            {t('Habitudes & Segmentation clients', 'عادات وتصنيف الزبائن')}
          </h2>
        </div>

        {loading && !customerInsights ? (
          <p className="py-6 text-center text-sm text-[#F5EFE6]/55">
            {t('Chargement...', 'جارٍ التحميل...')}
          </p>
        ) : customerInsights?.status === 'insufficient_data' ? (
          <InsufficientDataCard
            title={t('Segmentation clients indisponible', 'تصنيف الزبائن غير متاح حالياً')}
            data={customerInsights}
          />
        ) : customerInsights?.status === 'ok' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs text-[#F5EFE6]/65">
                {t(
                  `${customerInsights.totalAnalyzedCustomers} clients analysés`,
                  `تم تحليل ${customerInsights.totalAnalyzedCustomers} زبوناً`
                )}
              </p>
              {customerInsights.segments.map((seg) => (
                <div
                  key={seg.segment}
                  className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-3"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#F5EFE6]">
                      {translateSegmentLabel(seg.segment, seg.label, lang)}
                    </span>
                    <span className="text-xs text-[#D4AF37]">
                      {seg.count} ({Math.round(seg.share * 100)}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full bg-sky-400"
                      style={{ width: `${Math.round(seg.share * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="h-60">
              <p className="mb-2 text-xs text-[#F5EFE6]/65">
                {t("Heures d'arrivée habituelles", 'أوقات الوصول المعتادة')}
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={customerInsights.peakArrivalHours.map((h) => ({
                    hour:
                      lang === 'ar'
                        ? `${String(h.hour).padStart(2, '0')}:00`
                        : `${String(h.hour).padStart(2, '0')}h`,
                    pct: Math.round(h.share * 100),
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,239,230,0.08)" />
                  <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B192C',
                      borderColor: 'rgba(212,175,55,0.3)',
                      borderRadius: '12px',
                      color: '#F5EFE6',
                    }}
                  />
                  <Bar
                    dataKey="pct"
                    name={t('Part des arrivées (%)', 'نسبة الوصول (%)')}
                    fill="#38bdf8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null}
      </section>

      {/* 3. Product Associations & Match Impact */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <div className="mb-4 flex items-center gap-2">
            <Link2 className="h-5 w-5 text-emerald-300" />
            <h2 className="text-base font-semibold text-[#F5EFE6]">
              {t('Produits souvent commandés ensemble', 'منتجات تُطلب غالباً معاً')}
            </h2>
          </div>

          {loading && !associations ? (
            <p className="py-6 text-center text-sm text-[#F5EFE6]/55">
              {t('Chargement...', 'جارٍ التحميل...')}
            </p>
          ) : associations?.status === 'insufficient_data' ? (
            <InsufficientDataCard
              title={t(
                "Règles d'association indisponibles",
                'قواعد ارتباط المنتجات غير متاحة حالياً'
              )}
              data={associations}
            />
          ) : associations?.status === 'ok' ? (
            <div className="space-y-2.5">
              <p className="text-xs text-[#F5EFE6]/60">
                {t(
                  `Basé sur ${associations.analyzedMultiItemOrders} commandes multi-articles`,
                  `بناءً على ${associations.analyzedMultiItemOrders} طلباً متعدد المنتجات`
                )}
              </p>
              {associations.rules.length === 0 ? (
                <p className="py-4 text-xs text-[#F5EFE6]/55">
                  {t(
                    'Aucune association significative détectée.',
                    'لم يتم رصد أي ارتباط دال إحصائياً.'
                  )}
                </p>
              ) : (
                associations.rules.slice(0, 8).map((rule, idx) => (
                  <div
                    key={`${rule.antecedent.productId}-${rule.consequent.productId}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B192C]/70 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-[#F5EFE6]">
                      {translateProduct(rule.antecedent.name, lang)}{' '}
                      <span className="text-[#D4AF37]">{lang === 'ar' ? '←' : '→'}</span>{' '}
                      {translateProduct(rule.consequent.name, lang)}
                    </span>
                    <span className="shrink-0 text-emerald-300">
                      {t(
                        `Confiance ${Math.round(rule.confidence * 100)}% · Lift ${rule.lift.toFixed(2)}`,
                        `الثقة ${Math.round(rule.confidence * 100)}% · الارتباط ${rule.lift.toFixed(2)}`
                      )}
                    </span>
                  </div>
                ))
              )}
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="text-base font-semibold text-[#F5EFE6]">
              {t('Impact des jours de match', 'تأثير أيام المباريات')}
            </h2>
          </div>

          {loading && !matchImpact ? (
            <p className="py-6 text-center text-sm text-[#F5EFE6]/55">
              {t('Chargement...', 'جارٍ التحميل...')}
            </p>
          ) : matchImpact?.status === 'insufficient_data' ? (
            <InsufficientDataCard
              title={t(
                "Analyse d'impact des matchs indisponible",
                'تحليل تأثير المباريات غير متاح حالياً'
              )}
              data={matchImpact}
            />
          ) : matchImpact?.status === 'ok' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                  <p className="text-[11px] text-[#F5EFE6]/55">
                    {t('Moy. jour de match', 'متوسط يوم المباراة')}
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#D4AF37]">
                    {matchImpact.avgOrdersMatchDay.toFixed(1)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                  <p className="text-[11px] text-[#F5EFE6]/55">
                    {t('Moy. sans match', 'متوسط الأيام العادية')}
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#F5EFE6]">
                    {matchImpact.avgOrdersNonMatchDay.toFixed(1)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                  <p className="text-[11px] text-[#F5EFE6]/55">
                    {t('Variation', 'نسبة التغير')}
                  </p>
                  <p
                    className={`mt-1 text-lg font-bold ${
                      matchImpact.upliftPercent >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                    dir="ltr"
                  >
                    {matchImpact.upliftPercent >= 0 ? '+' : ''}
                    {matchImpact.upliftPercent.toFixed(1)}%
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                  {t(
                    'Produits populaires les soirs de match',
                    'المنتجات الأكثر طلباً ليالي المباريات'
                  )}
                </p>
                <div className="space-y-2">
                  {matchImpact.topProductsOnMatchDays.map((p) => (
                    <div
                      key={p.productId}
                      className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"
                    >
                      <span className="text-[#F5EFE6]">{translateProduct(p.name, lang)}</span>
                      <span className="text-emerald-300">
                        {p.avgPerMatchDay.toFixed(1)} {t('/ match', '/ مباراة')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
