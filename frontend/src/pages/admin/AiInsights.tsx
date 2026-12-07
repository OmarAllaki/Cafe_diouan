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

const REQUIREMENT_LABELS: Record<string, string> = {
  minDistinctDays: 'Jours distincts requis',
  currentDistinctDays: 'Jours distincts actuels',
  minOrders: 'Commandes terminées requises',
  currentOrders: 'Commandes terminées actuelles',
  minCustomers: 'Clients actifs requis',
  currentCustomers: 'Clients actifs actuels',
  minMultiItemOrders: 'Commandes multi-produits requises',
  currentMultiItemOrders: 'Commandes multi-produits actuelles',
  minMatchDays: 'Jours avec match requis',
  currentMatchDays: 'Jours avec match actuels',
  minNonMatchDays: 'Jours sans match requis',
  currentNonMatchDays: 'Jours sans match actuels',
};

function InsufficientDataCard({
  title,
  data,
}: {
  title: string;
  data: AiInsufficientData;
}) {
  return (
    <div className="rounded-2xl border border-amber-400/25 bg-amber-500/5 p-5">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-amber-200">{title}</h3>
          <p className="mt-1 text-xs text-[#F5EFE6]/80">{data.message}</p>
          {data.requirements && Object.keys(data.requirements).length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(data.requirements).map(([key, val]) => (
                <div
                  key={key}
                  className="rounded-xl border border-white/10 bg-[#0B192C]/80 px-3 py-2"
                >
                  <p className="text-[10px] text-[#F5EFE6]/55">
                    {REQUIREMENT_LABELS[key] ?? key}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#D4AF37]">{val}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AiInsights() {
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
        'Le service IA est momentanément indisponible.'
      );
      setServiceError(msg);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleTrainModel = async () => {
    setTraining(true);
    try {
      const res = await trainAiDemandModel(days);
      if (res.status === 'insufficient_data') {
        toast(res.message, { icon: 'ℹ️' });
      } else {
        setLastTrainResult(res);
        toast.success(`Modèle entraîné (${res.modelVersion}).`);
        await loadAll();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Échec de l'entraînement du modèle."));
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
            IA &amp; Prévisions
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            Prévision de la demande, habitudes clients, associations de produits et impact des
            matchs (basé uniquement sur vos données réelles).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Horizon de prévision"
            className="rounded-xl border border-white/15 bg-[#081322] px-3 py-2 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value={7}>Horizon : 7 jours</option>
            <option value={14}>Horizon : 14 jours</option>
            <option value={30}>Horizon : 30 jours</option>
          </select>

          <button
            type="button"
            disabled={training}
            onClick={() => void handleTrainModel()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B192C] transition hover:bg-[#e2be49] disabled:opacity-50"
          >
            <Cpu className={`h-4 w-4 ${training ? 'animate-pulse' : ''}`} />
            {training ? 'Entraînement...' : 'Entraîner le modèle'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#081322] px-3 py-2 text-xs text-[#F5EFE6]/80 hover:bg-white/5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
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
          Modèle <strong>{lastTrainResult.modelVersion}</strong> entraîné sur{' '}
          <strong>{lastTrainResult.trainedOn.ordersCount}</strong> commandes (
          {lastTrainResult.trainedOn.distinctDays} jours) · MAE :{' '}
          <strong>{lastTrainResult.metrics.mae}</strong> · RMSE :{' '}
          <strong>{lastTrainResult.metrics.rmse}</strong>
        </div>
      )}

      {/* 1. Demand Forecast */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="text-base font-semibold text-[#F5EFE6]">
              Prévision de la demande ({days} prochains jours)
            </h2>
          </div>
          {forecast?.status === 'ok' && (
            <span className="font-mono text-[11px] text-[#D4AF37]/80">
              {forecast.modelVersion}
            </span>
          )}
        </div>

        {loading && !forecast ? (
          <p className="py-8 text-center text-sm text-[#F5EFE6]/55">Chargement...</p>
        ) : forecast?.status === 'insufficient_data' ? (
          <InsufficientDataCard
            title="Prévision de demande indisponible"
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
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="upperBound"
                    name="Borne haute"
                    stroke="transparent"
                    fill="#D4AF37"
                    fillOpacity={0.12}
                  />
                  <Line
                    type="monotone"
                    dataKey="predictedOrders"
                    name="Commandes prévues"
                    stroke="#D4AF37"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="actualOrders"
                    name="Commandes réelles"
                    stroke="#34d399"
                    strokeWidth={2}
                    connectNulls={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                Produits attendus en hausse
              </h3>
              {forecast.topProductsExpected.length === 0 ? (
                <p className="text-xs text-[#F5EFE6]/55">Aucune estimation par produit.</p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {forecast.topProductsExpected.map((p) => (
                    <li
                      key={p.productId}
                      className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2"
                    >
                      <span className="font-medium text-[#F5EFE6]">{p.productName}</span>
                      <span className="font-semibold text-emerald-300">
                        ~{Math.round(p.predictedQuantity)} unités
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
            Habitudes &amp; Segmentation clients
          </h2>
        </div>

        {loading && !customerInsights ? (
          <p className="py-6 text-center text-sm text-[#F5EFE6]/55">Chargement...</p>
        ) : customerInsights?.status === 'insufficient_data' ? (
          <InsufficientDataCard
            title="Segmentation clients indisponible"
            data={customerInsights}
          />
        ) : customerInsights?.status === 'ok' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs text-[#F5EFE6]/65">
                {customerInsights.totalAnalyzedCustomers} clients analysés
              </p>
              {customerInsights.segments.map((seg) => (
                <div
                  key={seg.segment}
                  className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-3"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#F5EFE6]">{seg.label}</span>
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
              <p className="mb-2 text-xs text-[#F5EFE6]/65">Heures d&apos;arrivée habituelles</p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={customerInsights.peakArrivalHours.map((h) => ({
                    hour: `${String(h.hour).padStart(2, '0')}h`,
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
                    }}
                  />
                  <Bar dataKey="pct" name="Part des arrivées (%)" fill="#38bdf8" radius={[6, 6, 0, 0]} />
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
              Produits souvent commandés ensemble
            </h2>
          </div>

          {loading && !associations ? (
            <p className="py-6 text-center text-sm text-[#F5EFE6]/55">Chargement...</p>
          ) : associations?.status === 'insufficient_data' ? (
            <InsufficientDataCard
              title="Règles d'association indisponibles"
              data={associations}
            />
          ) : associations?.status === 'ok' ? (
            <div className="space-y-2.5">
              <p className="text-xs text-[#F5EFE6]/60">
                Basé sur {associations.analyzedMultiItemOrders} commandes multi-articles
              </p>
              {associations.rules.length === 0 ? (
                <p className="py-4 text-xs text-[#F5EFE6]/55">
                  Aucune association significative détectée.
                </p>
              ) : (
                associations.rules.slice(0, 8).map((rule, idx) => (
                  <div
                    key={`${rule.antecedent.productId}-${rule.consequent.productId}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B192C]/70 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-[#F5EFE6]">
                      {rule.antecedent.name}{' '}
                      <span className="text-[#D4AF37]">→</span>{' '}
                      {rule.consequent.name}
                    </span>
                    <span className="shrink-0 text-emerald-300">
                      Confiance {Math.round(rule.confidence * 100)}% · Lift {rule.lift.toFixed(2)}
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
              Impact des jours de match
            </h2>
          </div>

          {loading && !matchImpact ? (
            <p className="py-6 text-center text-sm text-[#F5EFE6]/55">Chargement...</p>
          ) : matchImpact?.status === 'insufficient_data' ? (
            <InsufficientDataCard
              title="Analyse d'impact des matchs indisponible"
              data={matchImpact}
            />
          ) : matchImpact?.status === 'ok' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                  <p className="text-[11px] text-[#F5EFE6]/55">Moy. jour de match</p>
                  <p className="mt-1 text-lg font-bold text-[#D4AF37]">
                    {matchImpact.avgOrdersMatchDay.toFixed(1)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                  <p className="text-[11px] text-[#F5EFE6]/55">Moy. sans match</p>
                  <p className="mt-1 text-lg font-bold text-[#F5EFE6]">
                    {matchImpact.avgOrdersNonMatchDay.toFixed(1)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                  <p className="text-[11px] text-[#F5EFE6]/55">Variation</p>
                  <p
                    className={`mt-1 text-lg font-bold ${
                      matchImpact.upliftPercent >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {matchImpact.upliftPercent >= 0 ? '+' : ''}
                    {matchImpact.upliftPercent.toFixed(1)}%
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                  Produits populaires les soirs de match
                </p>
                <div className="space-y-2">
                  {matchImpact.topProductsOnMatchDays.map((p) => (
                    <div
                      key={p.productId}
                      className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"
                    >
                      <span className="text-[#F5EFE6]">{p.name}</span>
                      <span className="text-emerald-300">
                        {p.avgPerMatchDay.toFixed(1)} / match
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
