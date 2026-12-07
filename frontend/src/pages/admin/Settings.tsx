import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAdminSettings,
  getApiErrorMessage,
  updateAdminSettings,
  uploadAdminImage,
  type CafeSettings,
  type OpeningHoursMap,
  type WeekdayKey,
} from '../../services/adminApi';
import { useLanguage } from '../../context/LanguageContext';
import { translateCompetition } from '../../utils/translateCatalog';

const WEEKDAYS: Array<{ key: WeekdayKey; fr: string; ar: string }> = [
  { key: 'monday', fr: 'Lundi', ar: 'الإثنين' },
  { key: 'tuesday', fr: 'Mardi', ar: 'الثلاثاء' },
  { key: 'wednesday', fr: 'Mercredi', ar: 'الأربعاء' },
  { key: 'thursday', fr: 'Jeudi', ar: 'الخميس' },
  { key: 'friday', fr: 'Vendredi', ar: 'الجمعة' },
  { key: 'saturday', fr: 'Samedi', ar: 'السبت' },
  { key: 'sunday', fr: 'Dimanche', ar: 'الأحد' },
];

const LEAGUE_PRESETS = [
  {
    id: 200,
    competition: 'Botola Pro',
    fr: 'Botola Pro (Maroc)',
    ar: 'البطولة الاحترافية (المغرب)',
  },
  { id: 2, competition: 'UEFA Champions League', fr: 'UEFA Champions League' },
  { id: 39, competition: 'English Premier League', fr: 'Premier League' },
  { id: 140, competition: 'La Liga', fr: 'La Liga' },
  { id: 12, competition: 'CAF Champions League', fr: 'CAF Champions League' },
];

const DEFAULT_HOURS: OpeningHoursMap = {
  monday: [{ open: '08:00', close: '23:00' }],
  tuesday: [{ open: '08:00', close: '23:00' }],
  wednesday: [{ open: '08:00', close: '23:00' }],
  thursday: [{ open: '08:00', close: '23:00' }],
  friday: [{ open: '08:00', close: '23:00' }],
  saturday: [{ open: '08:00', close: '23:00' }],
  sunday: [{ open: '08:00', close: '23:00' }],
};

export default function Settings() {
  const { lang, t } = useLanguage();
  const [settings, setSettings] = useState<CafeSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminSettings();
      setSettings({
        ...data,
        socials: data.socials ?? {},
        homepageContent: data.homepageContent ?? {},
        openingHours: { ...DEFAULT_HOURS, ...(data.openingHours ?? {}) },
        followedLeagues: Array.isArray(data.followedLeagues) ? data.followedLeagues : [],
      });
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Impossible de charger les paramètres.', 'تعذر تحميل الإعدادات.')
        )
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    setUploadingLogo(true);
    try {
      const res = await uploadAdminImage(file);
      setSettings({ ...settings, logoUrl: res.url });
      toast.success(t('Logo téléversé.', 'تم رفع الشعار بنجاح.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Échec du téléversement du logo.', 'فشل رفع الشعار.')
        )
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const addInterval = (day: WeekdayKey) => {
    if (!settings) return;
    const current = settings.openingHours[day] ?? [];
    setSettings({
      ...settings,
      openingHours: {
        ...settings.openingHours,
        [day]: [...current, { open: '08:00', close: '23:00' }],
      },
    });
  };

  const removeInterval = (day: WeekdayKey, index: number) => {
    if (!settings) return;
    const current = settings.openingHours[day] ?? [];
    setSettings({
      ...settings,
      openingHours: {
        ...settings.openingHours,
        [day]: current.filter((_, i) => i !== index),
      },
    });
  };

  const updateInterval = (
    day: WeekdayKey,
    index: number,
    field: 'open' | 'close',
    value: string
  ) => {
    if (!settings) return;
    const current = settings.openingHours[day] ?? [];
    const next = current.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    setSettings({
      ...settings,
      openingHours: {
        ...settings.openingHours,
        [day]: next,
      },
    });
  };

  const toggleLeague = (leagueId: number) => {
    if (!settings) return;
    const exists = settings.followedLeagues.includes(leagueId);
    setSettings({
      ...settings,
      followedLeagues: exists
        ? settings.followedLeagues.filter((id) => id !== leagueId)
        : [...settings.followedLeagues, leagueId],
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await updateAdminSettings({
        name: settings.name,
        logoUrl: settings.logoUrl || null,
        description: settings.description || null,
        address: settings.address || null,
        city: settings.city,
        mapsUrl: settings.mapsUrl || null,
        phone: settings.phone || null,
        whatsapp: settings.whatsapp || null,
        email: settings.email || null,
        socials: settings.socials,
        openingHours: settings.openingHours,
        homepageContent: settings.homepageContent,
        acceptingOrders: settings.acceptingOrders,
        orderMinLeadMinutes: Number(settings.orderMinLeadMinutes),
        orderMaxDaysAhead: Number(settings.orderMaxDaysAhead),
        maxItemsPerOrder: Number(settings.maxItemsPerOrder),
        clientCancelEnabled: settings.clientCancelEnabled,
        clientCancelMinMinutesBefore: Number(settings.clientCancelMinMinutesBefore),
        followedLeagues: settings.followedLeagues,
      });
      setSettings(updated);
      toast.success(t('Paramètres du café enregistrés.', 'تم حفظ إعدادات المقهى بنجاح.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, t('Erreur lors de la sauvegarde.', 'حدث خطأ أثناء الحفظ.'))
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-10 text-center text-sm text-[#F5EFE6]/60">
        {t('Chargement des paramètres du café...', 'جارٍ تحميل إعدادات المقهى...')}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">
            {t('Paramètres du café', 'إعدادات المقهى')}
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            {t(
              "Identité, coordonnées, horaires d'ouverture, règles de pré-commande et ligues suivies.",
              'الهوية، بيانات التواصل، أوقات العمل، قواعد الطلب المسبق والدوريات المتابعة.'
            )}
          </p>
        </div>
        <button
          type="submit"
          disabled={saving || uploadingLogo}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B192C] transition hover:bg-[#e2be49] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving
            ? t('Enregistrement...', 'جارٍ الحفظ...')
            : t('Enregistrer les modifications', 'حفظ التغييرات')}
        </button>
      </div>

      {/* Identity */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#D4AF37]">
          {t('Identité du café & Localisation', 'هوية المقهى والموقع')}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Nom du café', 'اسم المقهى')}
            </label>
            <input
              type="text"
              required
              value={settings.name}
              onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Logo', 'الشعار')}
            </label>
            <div className="flex items-center gap-3">
              {settings.logoUrl && (
                <img
                  src={settings.logoUrl}
                  alt={t('Logo du café', 'شعار المقهى')}
                  className="h-11 w-11 rounded-xl border border-white/15 object-cover"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-white/5 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10">
                <Upload className="h-4 w-4" />
                {uploadingLogo
                  ? t('Téléversement...', 'جارٍ الرفع...')
                  : t('Changer le logo', 'تغيير الشعار')}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Description', 'الوصف')}
            </label>
            <textarea
              rows={2}
              value={settings.description ?? ''}
              onChange={(e) => setSettings({ ...settings, description: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Adresse', 'العنوان')}
            </label>
            <input
              type="text"
              value={settings.address ?? ''}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              placeholder={t('Nahda 1, Rabat', 'النهضة 1، الرباط')}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Lien Google Maps', 'رابط خرائط Google')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={settings.mapsUrl ?? ''}
              onChange={(e) => setSettings({ ...settings, mapsUrl: e.target.value })}
              placeholder="https://maps.google.com/..."
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Contact & Socials */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#D4AF37]">
          {t('Contact & Réseaux sociaux', 'التواصل والشبكات الاجتماعية')}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Téléphone', 'الهاتف')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={settings.phone ?? ''}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('WhatsApp', 'واتساب')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={settings.whatsapp ?? ''}
              onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Email', 'البريد الإلكتروني')}
            </label>
            <input
              type="email"
              dir="ltr"
              value={settings.email ?? ''}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Instagram URL', 'رابط إنستغرام')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={settings.socials.instagram ?? ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socials: { ...settings.socials, instagram: e.target.value },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Facebook URL', 'رابط فيسبوك')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={settings.socials.facebook ?? ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socials: { ...settings.socials, facebook: e.target.value },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('TikTok URL', 'رابط تيك توك')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={settings.socials.tiktok ?? ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socials: { ...settings.socials, tiktok: e.target.value },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Opening Hours */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#D4AF37]">
            {t("Horaires d'ouverture", 'أوقات العمل')} (
            {lang === 'ar' && settings.timezone === 'Africa/Casablanca'
              ? 'توقيت الدار البيضاء'
              : settings.timezone}
            )
          </h2>
          <span className="text-xs text-[#F5EFE6]/55">
            {t('Aucun créneau = Fermé ce jour-là', 'بدون فترة زمنية = مغلق في هذا اليوم')}
          </span>
        </div>

        <div className="space-y-3">
          {WEEKDAYS.map(({ key, fr, ar }) => {
            const intervals = settings.openingHours[key] ?? [];
            return (
              <div
                key={key}
                className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#0B192C]/70 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="w-28 text-sm font-medium text-[#F5EFE6]">{t(fr, ar)}</span>

                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {intervals.length === 0 ? (
                    <span className="text-xs italic text-rose-300/80">{t('Fermé', 'مغلق')}</span>
                  ) : (
                    intervals.map((interval, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={interval.open}
                          onChange={(e) => updateInterval(key, idx, 'open', e.target.value)}
                          className="rounded-lg border border-white/15 bg-[#081322] px-2 py-1 text-xs text-[#F5EFE6]"
                        />
                        <span className="text-xs text-[#F5EFE6]/50">
                          {lang === 'ar' ? '←' : '→'}
                        </span>
                        <input
                          type="time"
                          value={interval.close}
                          onChange={(e) => updateInterval(key, idx, 'close', e.target.value)}
                          className="rounded-lg border border-white/15 bg-[#081322] px-2 py-1 text-xs text-[#F5EFE6]"
                        />
                        <button
                          type="button"
                          onClick={() => removeInterval(key, idx)}
                          className="rounded p-1 text-rose-300 hover:bg-rose-500/15"
                          title={t('Supprimer ce créneau', 'حذف هذه الفترة')}
                          aria-label={t('Supprimer ce créneau', 'حذف هذه الفترة')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => addInterval(key)}
                  className="inline-flex items-center gap-1 self-start rounded-lg border border-[#D4AF37]/30 px-2.5 py-1 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10 sm:self-center"
                >
                  <Plus className="h-3.5 w-3.5" /> {t('Ajouter créneau', 'إضافة فترة')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ordering & Cancellation Rules */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#D4AF37]">
          {t("Règles de pré-commande & d'annulation", 'قواعد الطلب المسبق والإلغاء')}
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0B192C]/70 p-3 text-sm">
            <input
              type="checkbox"
              checked={settings.acceptingOrders}
              onChange={(e) => setSettings({ ...settings, acceptingOrders: e.target.checked })}
              className="h-4 w-4 accent-[#D4AF37]"
            />
            {t('Accepter les pré-commandes', 'قبول الطلبات المسبقة')}
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0B192C]/70 p-3 text-sm">
            <input
              type="checkbox"
              checked={settings.clientCancelEnabled}
              onChange={(e) =>
                setSettings({ ...settings, clientCancelEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#D4AF37]"
            />
            {t(
              "Autoriser l'annulation par le client (En attente)",
              'السماح بالإلغاء من طرف الزبون (قيد الانتظار)'
            )}
          </label>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t(
                'Délai min. annulation (minutes avant arrivée)',
                'أقل مهلة للإلغاء (بالدقائق قبل الوصول)'
              )}
            </label>
            <input
              type="number"
              min={0}
              value={settings.clientCancelMinMinutesBefore}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  clientCancelMinMinutesBefore: Number.parseInt(e.target.value || '0', 10),
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t(
                'Délai min. avant arrivée (minutes)',
                'أقل مهلة قبل الوصول (بالدقائق)'
              )}
            </label>
            <input
              type="number"
              min={0}
              value={settings.orderMinLeadMinutes}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  orderMinLeadMinutes: Number.parseInt(e.target.value || '0', 10),
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t(
                "Réservation max. à l'avance (jours)",
                'أقصى مدة للحجز المسبق (بالأيام)'
              )}
            </label>
            <input
              type="number"
              min={1}
              value={settings.orderMaxDaysAhead}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  orderMaxDaysAhead: Number.parseInt(e.target.value || '1', 10),
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Articles max. par commande', 'الحد الأقصى للمنتجات في الطلب')}
            </label>
            <input
              type="number"
              min={1}
              value={settings.maxItemsPerOrder}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  maxItemsPerOrder: Number.parseInt(e.target.value || '1', 10),
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Homepage Content & Followed Leagues */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#D4AF37]">
            {t("Contenu d'accueil", 'محتوى الصفحة الرئيسية')}
          </h2>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Titre Hero', 'العنوان الرئيسي')}
            </label>
            <input
              type="text"
              value={settings.homepageContent.heroTitle ?? ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  homepageContent: { ...settings.homepageContent, heroTitle: e.target.value },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('Sous-titre Hero', 'العنوان الفرعي')}
            </label>
            <input
              type="text"
              value={settings.homepageContent.heroSubtitle ?? ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  homepageContent: {
                    ...settings.homepageContent,
                    heroSubtitle: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              {t('À propos du café', 'حول المقهى')}
            </label>
            <textarea
              rows={3}
              value={settings.homepageContent.about ?? ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  homepageContent: { ...settings.homepageContent, about: e.target.value },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </section>

        <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#D4AF37]">
            {t('Ligues suivies', 'الدوريات المتابعة')}
          </h2>
          <p className="text-xs text-[#F5EFE6]/60">
            {t(
              'Sélectionnez les compétitions synchronisées automatiquement pour vos clients.',
              'اختر البطولات التي تتم مزامنتها تلقائياً لزبائنك.'
            )}
          </p>
          <div className="space-y-2">
            {LEAGUE_PRESETS.map((league) => {
              const checked = settings.followedLeagues.includes(league.id);
              const label =
                lang === 'ar'
                  ? league.ar ?? translateCompetition(league.competition, lang)
                  : league.fr;
              return (
                <label
                  key={league.id}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0B192C]/70 px-3.5 py-2.5 text-sm"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleLeague(league.id)}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </form>
  );
}
