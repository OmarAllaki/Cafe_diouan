import { useEffect, useMemo, useState } from 'react';
import { Calendar, Tv } from 'lucide-react';
import api from '../../services/api';
import type { PublicMatch } from '../../types/api';
import MatchCard from '../../components/common/MatchCard';

function getCasablancaDateKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
}

export default function Matches() {
  const [matches, setMatches] = useState<PublicMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompetition, setSelectedCompetition] = useState<string>('ALL');
  const [timeFilter, setTimeFilter] = useState<'ALL' | 'TODAY' | 'UPCOMING'>('ALL');

  useEffect(() => {
    let active = true;
    api
      .get<{ matches: PublicMatch[] }>('/public/matches', {
        params: { limit: 50 },
      })
      .then((res) => {
        if (active) setMatches(res.data.matches ?? []);
      })
      .catch(() => {
        if (active) setMatches([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const competitions = useMemo(() => {
    const set = new Set<string>();
    matches.forEach((m) => {
      if (m.competition) set.add(m.competition);
    });
    return Array.from(set);
  }, [matches]);

  const todayKey = useMemo(() => getCasablancaDateKey(new Date()), []);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (selectedCompetition !== 'ALL' && m.competition !== selectedCompetition) {
        return false;
      }
      if (timeFilter === 'TODAY') {
        return getCasablancaDateKey(new Date(m.kickoffAt)) === todayKey;
      }
      if (timeFilter === 'UPCOMING') {
        return m.status === 'SCHEDULED' || m.status === 'LIVE';
      }
      return true;
    });
  }, [matches, selectedCompetition, timeFilter, todayKey]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
          Grand écran & Ambiance
        </span>
        <h1 className="font-display mt-1 text-4xl font-bold text-[#F5EFE6] sm:text-5xl">
          Programme des Matchs
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#C9C0B1]">
          Botola Pro, Ligue des Champions, Premier League, La Liga, CAF Champions League : retrouvez les rencontres diffusées au Café Diouan.
        </p>
      </div>

      {/* Time & Competition Filters */}
      <div className="mb-8 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'ALL', label: 'Tous les matchs' },
              { key: 'TODAY', label: "Aujourd'hui" },
              { key: 'UPCOMING', label: 'À venir & En direct' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTimeFilter(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                timeFilter === tab.key
                  ? 'bg-[#D4AF37] font-semibold text-[#0B192C]'
                  : 'border border-[#D4AF37]/25 bg-[#0D2622]/70 text-[#F5EFE6] hover:border-[#D4AF37]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {competitions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCompetition('ALL')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                selectedCompetition === 'ALL'
                  ? 'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]'
                  : 'border border-white/10 bg-white/5 text-[#C9C0B1] hover:text-[#F5EFE6]'
              }`}
            >
              Toutes compétitions
            </button>
            {competitions.map((comp) => (
              <button
                key={comp}
                type="button"
                onClick={() => setSelectedCompetition(comp)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  selectedCompetition === comp
                    ? 'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]'
                    : 'border border-white/10 bg-white/5 text-[#C9C0B1] hover:text-[#F5EFE6]'
                }`}
              >
                {comp}
              </button>
            ))}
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
      ) : filteredMatches.length === 0 ? (
        <div className="gold-border-glow flex flex-col items-center rounded-2xl bg-[#0D2622]/60 p-12 text-center">
          <Tv className="mb-3 h-12 w-12 text-[#D4AF37]/70" />
          <p className="font-display text-2xl font-semibold text-[#F5EFE6]">
            Aucun match disponible pour cette sélection
          </p>
          <p className="mt-2 max-w-md text-sm text-[#C9C0B1]">
            Les matchs sont synchronisés automatiquement depuis notre fournisseur sportif officiel. Revenez bientôt pour consulter les prochaines affiches.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredMatches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
