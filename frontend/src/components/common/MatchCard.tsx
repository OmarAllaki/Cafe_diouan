import { Megaphone, Star, Tv } from 'lucide-react';
import { useLanguage, type Lang } from '../../context/LanguageContext';
import type { PublicMatch } from '../../types/api';
import {
  translateCompetition,
  translateMatchStatus,
} from '../../utils/translateCatalog';

function formatKickoff(iso: string, lang: Lang): { date: string; time: string } {
  const dt = new Date(iso);
  const locale = lang === 'ar' ? 'ar-MA' : 'fr-FR';
  return {
    date: dt.toLocaleDateString(locale, {
      timeZone: 'Africa/Casablanca',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }),
    time: dt.toLocaleTimeString(locale, {
      timeZone: 'Africa/Casablanca',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export default function MatchCard({ match }: { match: PublicMatch }) {
  const { lang, t } = useLanguage();
  const { date, time } = formatKickoff(match.kickoffAt, lang);
  const isLive = match.status === 'LIVE';
  const isFinished = match.status === 'FINISHED';
  const isScheduled = match.status === 'SCHEDULED';
  const isPostponed = match.status === 'POSTPONED';
  const isCancelled = match.status === 'CANCELLED';
  const competitionLabel = translateCompetition(match.competition, lang);

  return (
    <div className="gold-border-glow flex flex-col justify-between rounded-2xl bg-[#0D2622]/80 p-5 transition-all duration-300 hover:-translate-y-0.5">
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#C9C0B1]">
            {match.competitionLogo ? (
              <img
                src={match.competitionLogo}
                alt={competitionLabel}
                className="h-4 w-4 rounded-sm object-contain"
              />
            ) : (
              <Tv className="h-3.5 w-3.5 text-[#D4AF37]" />
            )}
            <span className="font-medium text-[#F5EFE6]">{competitionLabel}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {match.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#D4AF37]">
                <Star className="h-3 w-3 fill-current" />
                {t("À l'affiche", 'مباراة مميزة')}
              </span>
            )}
            {isLive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                {lang === 'ar'
                  ? translateMatchStatus('LIVE', lang)
                  : translateMatchStatus('LIVE', lang).toUpperCase()}
                {match.elapsed ? ` ${match.elapsed}'` : ''}
              </span>
            )}
            {isScheduled && (
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                {translateMatchStatus('SCHEDULED', lang)}
              </span>
            )}
            {isFinished && (
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#C9C0B1]">
                {translateMatchStatus('FINISHED', lang)}
              </span>
            )}
            {isPostponed && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                {translateMatchStatus('POSTPONED', lang)}
              </span>
            )}
            {isCancelled && (
              <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
                {translateMatchStatus('CANCELLED', lang)}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2">
          <div className="flex flex-col items-center text-center">
            {match.homeTeamLogo ? (
              <img
                src={match.homeTeamLogo}
                alt={match.homeTeam}
                className="mb-2 h-11 w-11 object-contain"
              />
            ) : (
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#0B192C] text-xs font-bold text-[#D4AF37]">
                {match.homeTeam.slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="line-clamp-2 text-sm font-semibold text-[#F5EFE6]">
              {match.homeTeam}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center px-2">
            {isLive || isFinished ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B192C] px-3 py-1.5 text-lg font-bold tracking-wider text-[#D4AF37]">
                <span>{match.homeScore ?? 0}</span>
                <span>-</span>
                <span>{match.awayScore ?? 0}</span>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-xs uppercase tracking-wider text-[#C9C0B1]">
                  {date}
                </div>
                <div dir="ltr" className="mt-0.5 text-base font-bold text-[#D4AF37]">
                  {time}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center text-center">
            {match.awayTeamLogo ? (
              <img
                src={match.awayTeamLogo}
                alt={match.awayTeam}
                className="mb-2 h-11 w-11 object-contain"
              />
            ) : (
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#0B192C] text-xs font-bold text-[#D4AF37]">
                {match.awayTeam.slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="line-clamp-2 text-sm font-semibold text-[#F5EFE6]">
              {match.awayTeam}
            </span>
          </div>
        </div>
      </div>

      {match.announcement && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-3 py-2 text-xs text-[#F5EFE6]">
          <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
          <span>{match.announcement}</span>
        </div>
      )}
    </div>
  );
}
