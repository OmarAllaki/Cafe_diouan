import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calendar, RefreshCw, Trophy, Tv } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { translateCompetition } from '../../utils/translateCatalog';
import type { PublicMatch } from '../../types/api';
import MatchCard from '../../components/common/MatchCard';

function getCasablancaDateKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
}

export default function Matches() {
  const { lang, t } = useLanguage();
  const [matches, setMatches] = useState<PublicMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCompetition, setSelectedCompetition] = useState<string>('ALL');
  const [timeFilter, setTimeFilter] = useState<'UPCOMING' | 'TODAY'>('UPCOMING');
  const [reloadKey, setReloadKey] = useState(0);
  const [todayKey] = useState(() => getCasablancaDateKey(new Date()));

  useEffect(() => {
    let active = true;
    api
      .get<{ matches: PublicMatch[] }>('/public/matches', {
        params: { limit: 100 },
      })
      .then((res) => {
        if (active) {
          setMatches(res.data.matches ?? []);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setMatches([]);
          setError(
            'Impossible de charger le programme des matchs pour le moment. Réessayez dans quelques instants.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const upcomingMatches = useMemo(() => {
    return matches.filter((m) => m.status === 'SCHEDULED' || m.status === 'LIVE');
  }, [matches]);

  const timeFilteredMatches = useMemo(() => {
    return upcomingMatches.filter((m) => {
      if (timeFilter === 'TODAY') {
        return getCasablancaDateKey(new Date(m.kickoffAt)) === todayKey;
      }
      return true;
    });
  }, [upcomingMatches, timeFilter, todayKey]);

  const competitionStats = useMemo(() => {
    const counts = new Map<string, number>();
    upcomingMatches.forEach((m) => {
      if (m.competition && !counts.has(m.competition)) {
        counts.set(m.competition, 0);
      }
    });
    timeFilteredMatches.forEach((m) => {
      if (m.competition) {
        counts.set(m.competition, (counts.get(m.competition) ?? 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort(
        (a, b) =>
          b.count - a.count ||
          translateCompetition(a.name, lang).localeCompare(
            translateCompetition(b.name, lang),
            lang === 'ar' ? 'ar' : 'fr'
          )
      );
  }, [upcomingMatches, timeFilteredMatches, lang]);

  const filteredMatches = useMemo(() => {
    if (selectedCompetition === 'ALL') return timeFilteredMatches;
    return timeFilteredMatches.filter((m) => m.competition === selectedCompetition);
  }, [timeFilteredMatches, selectedCompetition]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10">
        <span className="animate-fade-up stagger-1 inline-block text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
          {t('Grand écran & Ambiance', 'شاشة كبيرة وأجواء حماسية')}
        </span>
        <h1 className="font-display animate-fade-up stagger-2 mt-1 text-4xl font-bold text-[#F5EFE6] sm:text-5xl">
          {t('Matchs', 'المباريات')}{' '}
          <span className="animate-shimmer-gold">
            {t('à venir & En direct', 'القادمة والمباشرة')}
          </span>
        </h1>
        <p className="animate-fade-up stagger-3 mt-2 max-w-2xl text-sm text-[#C9C0B1]">
          {t(
            'Botola Pro, Ligue des Champions, Premier League, La Liga, Serie A, Bundesliga, Ligue 1, CAF Champions League : retrouvez toutes les prochaines affiches diffusées au Café Diouan.',
            'البطولة الاحترافية، دوري أبطال أوروبا، الدوري الإنجليزي، الدوري الإسباني، الدوري الإيطالي، الدوري الألماني، الدوري الفرنسي ودوري أبطال أفريقيا: تابع أقوى المباريات القادمة في مقهى ديوان.'
          )}
        </p>
      </div>

      {/* Time & Competition Filters */}
      <div className="animate-fade-up stagger-4 mb-8 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'UPCOMING', label: t('À venir & En direct', 'القادمة والمباشرة') },
              { key: 'TODAY', label: t("Aujourd'hui", 'اليوم') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTimeFilter(tab.key)}
              className={`pill-transition inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium ${
                timeFilter === tab.key
                  ? 'bg-[#D4AF37] font-semibold text-[#0B192C] shadow-[0_6px_18px_-4px_rgba(212,175,55,0.55)]'
                  : 'border border-[#D4AF37]/25 bg-[#0D2622]/70 text-[#F5EFE6] hover:border-[#D4AF37]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {competitionStats.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCompetition('ALL')}
              className={`pill-transition inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                selectedCompetition === 'ALL'
                  ? 'border border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8CA64] shadow-[0_0_14px_-3px_rgba(212,175,55,0.45)]'
                  : 'border border-white/10 bg-white/5 text-[#C9C0B1] hover:border-[#BE9C79]/50 hover:text-[#F5EFE6]'
              }`}
            >
              <Trophy className="h-3 w-3" />
              <span>{t('Toutes les compétitions', 'جميع البطولات')}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                  selectedCompetition === 'ALL'
                    ? 'bg-[#D4AF37] text-[#0B192C]'
                    : 'bg-white/10 text-[#F5EFE6]'
                }`}
              >
                {timeFilteredMatches.length}
              </span>
            </button>

            {competitionStats.map(({ name, count }) => {
              const isActive = selectedCompetition === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedCompetition(name)}
                  className={`pill-transition inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                    isActive
                      ? 'border border-[#D4AF37] bg-[#D4AF37]/20 text-[#E8CA64] shadow-[0_0_14px_-3px_rgba(212,175,55,0.45)]'
                      : 'border border-white/10 bg-white/5 text-[#C9C0B1] hover:border-[#BE9C79]/50 hover:text-[#F5EFE6]'
                  }`}
                >
                  <span>{translateCompetition(name, lang)}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B192C]'
                        : 'bg-white/10 text-[#C9C0B1]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl border border-white/10 bg-[#0D2622]/50"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="gold-border-glow animate-fade-up flex flex-col items-center rounded-2xl bg-[#0D2622]/70 p-12 text-center"
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-rose-400/30 bg-rose-500/15 text-rose-300">
            <AlertCircle className="h-7 w-7" />
          </div>
          <p className="font-display text-2xl font-semibold text-[#F5EFE6]">
            {t('Chargement impossible', 'تعذر التحميل')}
          </p>
          <p className="mt-2 max-w-md text-sm text-[#C9C0B1]">
            {t(
              'Impossible de charger le programme des matchs pour le moment. Réessayez dans quelques instants.',
              'تعذر تحميل برنامج المباريات حالياً. حاول مجدداً بعد قليل.'
            )}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="btn-caramel mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-xs"
          >
            <RefreshCw className="h-4 w-4" />
            {t('Réessayer', 'إعادة المحاولة')}
          </button>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="gold-border-glow animate-fade-up flex flex-col items-center rounded-2xl bg-[#0D2622]/60 p-12 text-center">
          <Tv className="mb-3 h-12 w-12 text-[#D4AF37]/70" />
          <p className="font-display text-2xl font-semibold text-[#F5EFE6]">
            {t('Aucun match disponible pour cette sélection', 'لا توجد مباريات متاحة لهذا الاختيار')}
          </p>
          <p className="mt-2 max-w-md text-sm text-[#C9C0B1]">
            {t(
              'Les matchs sont synchronisés automatiquement depuis notre fournisseur sportif officiel. Revenez bientôt pour consulter les prochaines affiches.',
              'يتم تحديث المباريات تلقائياً من مزودنا الرياضي الرسمي. عد قريباً للاطلاع على المباريات القادمة.'
            )}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredMatches.map((match, idx) => (
            <div
              key={match.id}
              className={`animate-fade-up stagger-${(idx % 6) + 1} card-hover-lift-dark rounded-2xl`}
            >
              <MatchCard match={match} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
