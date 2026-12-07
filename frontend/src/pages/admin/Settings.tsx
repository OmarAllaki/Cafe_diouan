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

const WEEKDAYS: Array<{ key: WeekdayKey; label: string }> = [
  { key: 'monday', label: 'Lundi' },
  { key: 'tuesday', label: 'Mardi' },
  { key: 'wednesday', label: 'Mercredi' },
  { key: 'thursday', label: 'Jeudi' },
  { key: 'friday', label: 'Vendredi' },
  { key: 'saturday', label: 'Samedi' },
  { key: 'sunday', label: 'Dimanche' },
];

const LEAGUE_PRESETS = [
  { id: 200, label: 'Botola Pro (Maroc)' },
  { id: 2, label: 'UEFA Champions League' },
  { id: 39, label: 'Premier League' },
  { id: 140, label: 'La Liga' },
  { id: 12, label: 'CAF Champions League' },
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
      toast.error(getApiErrorMessage(err, 'Impossible de charger les paramètres.'));
    } finally {
      setLoading(false);
    }
  }, []);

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
      toast.success('Logo téléversé.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Échec du téléversement du logo.'));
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
      toast.success('Paramètres du café enregistrés.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors de la sauvegarde.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-10 text-center text-sm text-[#F5EFE6]/60">
        Chargement des paramètres du café...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">Paramètres du café</h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            Identité, coordonnées, horaires d&apos;ouverture, règles de pré-commande et ligues
            suivies.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving || uploadingLogo}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B192C] transition hover:bg-[#e2be49] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </button>
      </div>

      {/* Identity */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#D4AF37]">Identité &amp; Localisation</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Nom du café</label>
            <input
              type="text"
              required
              value={settings.name}
              onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Logo</label>
            <div className="flex items-center gap-3">
              {settings.logoUrl && (
                <img
                  src={settings.logoUrl}
                  alt="Logo"
                  className="h-11 w-11 rounded-xl border border-white/15 object-cover"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-white/5 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10">
                <Upload className="h-4 w-4" />
                {uploadingLogo ? 'Téléversement...' : 'Changer le logo'}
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
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Description</label>
            <textarea
              rows={2}
              value={settings.description ?? ''}
              onChange={(e) => setSettings({ ...settings, description: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Adresse</label>
            <input
              type="text"
              value={settings.address ?? ''}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              placeholder="Nahda 1, Rabat"
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Lien Google Maps</label>
            <input
              type="url"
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
        <h2 className="text-base font-semibold text-[#D4AF37]">Contact &amp; Réseaux sociaux</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Téléphone</label>
            <input
              type="text"
              value={settings.phone ?? ''}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">WhatsApp</label>
            <input
              type="text"
              value={settings.whatsapp ?? ''}
              onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Email</label>
            <input
              type="email"
              value={settings.email ?? ''}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Instagram URL</label>
            <input
              type="url"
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
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Facebook URL</label>
            <input
              type="url"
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
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">TikTok URL</label>
            <input
              type="url"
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
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#D4AF37]">
            Horaires d&apos;ouverture ({settings.timezone})
          </h2>
          <span className="text-xs text-[#F5EFE6]/55">
            Aucun créneau = Fermé ce jour-là
          </span>
        </div>

        <div className="space-y-3">
          {WEEKDAYS.map(({ key, label }) => {
            const intervals = settings.openingHours[key] ?? [];
            return (
              <div
                key={key}
                className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#0B192C]/70 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="w-28 text-sm font-medium text-[#F5EFE6]">{label}</span>

                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {intervals.length === 0 ? (
                    <span className="text-xs italic text-rose-300/80">Fermé</span>
                  ) : (
                    intervals.map((interval, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={interval.open}
                          onChange={(e) => updateInterval(key, idx, 'open', e.target.value)}
                          className="rounded-lg border border-white/15 bg-[#081322] px-2 py-1 text-xs text-[#F5EFE6]"
                        />
                        <span className="text-xs text-[#F5EFE6]/50">→</span>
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
                          title="Supprimer ce créneau"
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
                  <Plus className="h-3.5 w-3.5" /> Ajouter créneau
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ordering & Cancellation Rules */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#D4AF37]">
          Règles de pré-commande &amp; d&apos;annulation client
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0B192C]/70 p-3 text-sm">
            <input
              type="checkbox"
              checked={settings.acceptingOrders}
              onChange={(e) => setSettings({ ...settings, acceptingOrders: e.target.checked })}
              className="h-4 w-4 accent-[#D4AF37]"
            />
            Accepter les pré-commandes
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
            Autoriser l&apos;annulation par le client (En attente)
          </label>

          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">
              Délai min. annulation (minutes avant arrivée)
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
              Délai min. avant arrivée (minutes)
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
              Réservation max. à l&apos;avance (jours)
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
              Articles max. par commande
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
          <h2 className="text-base font-semibold text-[#D4AF37]">Contenu page d&apos;accueil</h2>
          <div>
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Titre Hero</label>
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
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">Sous-titre Hero</label>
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
            <label className="mb-1 block text-xs text-[#F5EFE6]/75">À propos du café</label>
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
            Ligues API-Football suivies
          </h2>
          <p className="text-xs text-[#F5EFE6]/60">
            Sélectionnez les compétitions synchronisées automatiquement pour vos clients.
          </p>
          <div className="space-y-2">
            {LEAGUE_PRESETS.map((league) => {
              const checked = settings.followedLeagues.includes(league.id);
              return (
                <label
                  key={league.id}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0B192C]/70 px-3.5 py-2.5 text-sm"
                >
                  <span>{league.label}</span>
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
