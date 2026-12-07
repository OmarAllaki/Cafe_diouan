import { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Megaphone,
  RefreshCw,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAdminMatches,
  getApiErrorMessage,
  syncAdminMatches,
  updateAdminMatch,
  type AdminMatch,
  type MatchStatus,
} from '../../services/adminApi';
import { formatDateTime } from '../../components/admin/formatters';
import { useLanguage, type Lang } from '../../context/LanguageContext';
import { translateCompetition, translateMatchStatus } from '../../utils/translateCatalog';

const MATCH_STATUS_CLS: Record<MatchStatus, string> = {
  SCHEDULED: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  LIVE: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  FINISHED: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
  POSTPONED: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  CANCELLED: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  UNKNOWN: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
};

function formatKickoff(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  if (lang === 'ar') {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('ar-MA', {
      timeZone: 'Africa/Casablanca',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  }
  return formatDateTime(iso);
}

export default function Matches() {
  const { lang, t } = useLanguage();
  const [matches, setMatches] = useState<AdminMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filterHidden, setFilterHidden] = useState<'all' | 'visible' | 'hidden'>('all');

  const [announcementModal, setAnnouncementModal] = useState<AdminMatch | null>(null);
  const [announcementText, setAnnouncementText] = useState('');
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminMatches({
        limit: 100,
        isHidden: filterHidden === 'all' ? undefined : filterHidden === 'hidden',
      });
      setMatches(res.matches ?? res.items ?? []);
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Erreur lors du chargement des matchs.', 'حدث خطأ أثناء تحميل المباريات.')
        )
      );
    } finally {
      setLoading(false);
    }
  }, [filterHidden, t]);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncAdminMatches();
      toast.success(
        t(
          `Synchronisation réussie : ${res.log.fetched} match(s) récupéré(s), ${res.log.upserted} mis à jour.`,
          `تم التحديث بنجاح: تم جلب ${res.log.fetched} مباراة، وتحديث ${res.log.upserted} مباراة.`
        )
      );
      await loadMatches();
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t(
            'Impossible de synchroniser les matchs. Vérifiez la connexion ou la configuration.',
            'تعذر تحديث المباريات. تحقق من الاتصال أو الإعدادات.'
          )
        )
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleFeatured = async (match: AdminMatch) => {
    try {
      const updated = await updateAdminMatch(match.id, { isFeatured: !match.isFeatured });
      setMatches((prev) => prev.map((m) => (m.id === match.id ? updated : m)));
      toast.success(
        updated.isFeatured
          ? t('Match mis en avant.', 'تم تمييز المباراة.')
          : t('Retiré de la une.', 'تمت إزالة التمييز عن المباراة.')
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('Action impossible.', 'تعذر تنفيذ الإجراء.')));
    }
  };

  const handleToggleHidden = async (match: AdminMatch) => {
    try {
      const updated = await updateAdminMatch(match.id, { isHidden: !match.isHidden });
      setMatches((prev) => prev.map((m) => (m.id === match.id ? updated : m)));
      toast.success(
        updated.isHidden
          ? t('Match masqué.', 'تم إخفاء المباراة.')
          : t('Match visible côté client.', 'أصبحت المباراة ظاهرة للزبائن.')
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('Action impossible.', 'تعذر تنفيذ الإجراء.')));
    }
  };

  const handleSaveAnnouncement = async (text: string | null) => {
    if (!announcementModal) return;
    setSavingAnnouncement(true);
    try {
      const trimmed = text && text.trim() !== '' ? text.trim() : null;
      const updated = await updateAdminMatch(announcementModal.id, {
        announcement: trimmed,
      });
      setMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      toast.success(
        trimmed
          ? t('Annonce enregistrée.', 'تم حفظ الإعلان.')
          : t('Annonce supprimée.', 'تم حذف الإعلان.')
      );
      setAnnouncementModal(null);
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Erreur lors de la sauvegarde de l’annonce.', 'حدث خطأ أثناء حفظ الإعلان.')
        )
      );
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const handleClearAnnouncement = async (match: AdminMatch) => {
    try {
      const updated = await updateAdminMatch(match.id, { announcement: null });
      setMatches((prev) => prev.map((m) => (m.id === match.id ? updated : m)));
      toast.success(t('Annonce supprimée.', 'تم حذف الإعلان.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Impossible de supprimer l’annonce.', 'تعذر حذف الإعلان.')
        )
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">
            {t('Matchs à venir & Soirées foot', 'المباريات القادمة وسهرات كرة القدم')}
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            {t(
              'Synchronisez les matchs à venir, mettez-les en avant et publiez des annonces de soirée.',
              'قم بمزامنة المباريات القادمة، وتمييزها، ونشر إعلانات سهرات كرة القدم.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSync()}
          disabled={syncing}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0B192C] transition hover:bg-[#e2be49] disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing
            ? t('Synchronisation...', 'جارٍ التحديث...')
            : t('Synchroniser les matchs', 'تحديث المباريات')}
        </button>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'all', label: t('Tous les matchs', 'جميع المباريات') },
            { key: 'visible', label: t('Visibles', 'الظاهرة') },
            { key: 'hidden', label: t('Masqués', 'المخفية') },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterHidden(tab.key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              filterHidden === tab.key
                ? 'bg-[#D4AF37] text-[#0B192C]'
                : 'border border-white/10 bg-[#081322] text-[#F5EFE6]/75 hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-10 text-center text-sm text-[#F5EFE6]/60">
          {t('Chargement des matchs...', 'جارٍ تحميل المباريات...')}
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-10 text-center">
          <Trophy className="mx-auto mb-3 h-10 w-10 text-[#D4AF37]/50" />
          <p className="text-sm font-medium text-[#F5EFE6]">
            {t('Aucun match à venir en cache.', 'لا توجد مباريات قادمة متاحة حالياً.')}
          </p>
          <p className="mt-1 text-xs text-[#F5EFE6]/60">
            {t(
              'Cliquez sur « Synchroniser les matchs » pour récupérer le calendrier des ligues suivies.',
              'اضغط على « تحديث المباريات » لجلب جدول المباريات القادمة.'
            )}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {matches.map((match) => {
            const statusCls = MATCH_STATUS_CLS[match.status] ?? MATCH_STATUS_CLS.UNKNOWN;
            const statusLabel = translateMatchStatus(match.status, lang);
            return (
              <div
                key={match.id}
                className={`rounded-2xl border bg-[#081322]/90 p-5 shadow-lg transition ${
                  match.isHidden
                    ? 'border-white/5 opacity-60'
                    : match.isFeatured
                      ? 'border-[#D4AF37]/45'
                      : 'border-[#D4AF37]/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#D4AF37]">
                    {translateCompetition(match.competition, lang)}
                  </span>
                  <span className={`rounded-full border px-2.5 py-0.5 font-medium ${statusCls}`}>
                    {statusLabel}
                    {match.elapsed ? ` (${match.elapsed}')` : ''}
                  </span>
                </div>

                <div className="my-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {match.homeTeamLogo && (
                      <img
                        src={match.homeTeamLogo}
                        alt={match.homeTeam}
                        className="h-8 w-8 object-contain"
                      />
                    )}
                    <span className="truncate font-semibold text-[#F5EFE6]">{match.homeTeam}</span>
                  </div>

                  <div className="rounded-xl bg-[#0B192C] px-3 py-1.5 text-center font-mono text-sm font-bold text-[#D4AF37]">
                    {match.homeScore !== null && match.awayScore !== null ? (
                      <>
                        <span>{match.homeScore}</span> - <span>{match.awayScore}</span>
                      </>
                    ) : (
                      t('VS', 'ضد')
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1">
                    <span className="truncate text-end font-semibold text-[#F5EFE6]">
                      {match.awayTeam}
                    </span>
                    {match.awayTeamLogo && (
                      <img
                        src={match.awayTeamLogo}
                        alt={match.awayTeam}
                        className="h-8 w-8 object-contain"
                      />
                    )}
                  </div>
                </div>

                <p className="text-xs text-[#F5EFE6]/65">
                  {t("Coup d'envoi :", 'موعد المباراة:')}{' '}
                  <strong className="text-[#F5EFE6]" dir="ltr">
                    {formatKickoff(match.kickoffAt, lang)}
                  </strong>
                  {match.round ? ` · ${match.round}` : ''}
                </p>

                {match.announcement && (
                  <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-[#D4AF37]/25 bg-[#0D2622]/70 p-2.5 text-xs text-[#F5EFE6]">
                    <span className="flex items-start gap-2">
                      <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                      {match.announcement}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleClearAnnouncement(match)}
                      title={t("Supprimer l'annonce", 'حذف الإعلان')}
                      aria-label={t("Supprimer l'annonce", 'حذف الإعلان')}
                      className="text-rose-300 hover:text-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleFeatured(match)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        match.isFeatured
                          ? 'border-[#D4AF37]/50 bg-[#D4AF37]/20 text-[#D4AF37]'
                          : 'border-white/10 bg-white/5 text-[#F5EFE6]/70 hover:text-[#F5EFE6]'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                      {match.isFeatured ? t('En avant', 'مميزة') : t('Mettre en avant', 'تمييز')}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleToggleHidden(match)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[#F5EFE6]/75 hover:bg-white/10"
                    >
                      {match.isHidden ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> {t('Afficher', 'إظهار')}
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> {t('Masquer', 'إخفاء')}
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAnnouncementModal(match);
                      setAnnouncementText(match.announcement ?? '');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    {match.announcement
                      ? t('Modifier annonce', 'تعديل الإعلان')
                      : t('Annonce soirée', 'إعلان سهرة')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Announcement Modal */}
      {announcementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/30 bg-[#081322] p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#F5EFE6]">
                {t('Annonce :', 'إعلان:')} {announcementModal.homeTeam}{' '}
                {t('vs', 'ضد')} {announcementModal.awayTeam}
              </h3>
              <button
                type="button"
                onClick={() => setAnnouncementModal(null)}
                aria-label={t('Fermer', 'إغلاق')}
                className="rounded-lg p-1 text-[#F5EFE6]/60 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-[#F5EFE6]/65">
              {t(
                "Texte affiché aux clients sur la page d'accueil et les matchs.",
                'النص الظاهر للزبائن في الصفحة الرئيسية وصفحة المباريات.'
              )}
            </p>
            <textarea
              rows={3}
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder={t(
                "Ex : Diffusion sur grand écran 4K ! Pré-commandez avant le coup d'envoi.",
                'مثال: بث مباشر على شاشة عملاقة 4K! اطلب مسبقاً قبل انطلاق المباراة.'
              )}
              className="mt-3 w-full rounded-xl border border-white/15 bg-[#0B192C] p-3 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAnnouncementModal(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-[#F5EFE6]/80 hover:bg-white/5"
              >
                {t('Annuler', 'إلغاء')}
              </button>
              <button
                type="button"
                disabled={savingAnnouncement}
                onClick={() => void handleSaveAnnouncement(announcementText)}
                className="rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B192C] hover:bg-[#e2be49] disabled:opacity-50"
              >
                {savingAnnouncement
                  ? t('Enregistrement...', 'جارٍ الحفظ...')
                  : t('Enregistrer', 'حفظ')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
