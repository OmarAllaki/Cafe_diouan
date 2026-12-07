import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiErrorMessage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import { translateCategory, translateProduct } from '../../utils/translateCatalog';
import type {
  AvailabilityResponse,
  ClientOrder,
  ProductRecommendation,
  RecommendationsResponse,
} from '../../types/api';

function getTodayCasablanca(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export default function Checkout() {
  const { items, totalItems, addItem, clearCart } = useCart();
  const { settings } = useSettings();
  const { lang, t, isRtl } = useLanguage();

  const today = useMemo(() => getTodayCasablanca(), []);
  const maxDate = useMemo(
    () => addDays(today, settings?.orderMaxDaysAhead ?? 7),
    [today, settings?.orderMaxDaysAhead]
  );

  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(true);
  const [selectedArrivalAt, setSelectedArrivalAt] = useState<string>('');
  const [partySize, setPartySize] = useState<string>('');
  const [clientNote, setClientNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ClientOrder | null>(null);
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([]);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setSelectedArrivalAt('');

    api
      .get<AvailabilityResponse>('/public/availability', {
        params: { date: selectedDate },
      })
      .then((res) => {
        if (active) {
          setAvailability(res.data);
          if (res.data.slots.length > 0) {
            setSelectedArrivalAt(res.data.slots[0].arrivalAt);
          }
        }
      })
      .catch(() => {
        if (active) setAvailability(null);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate]);

  useEffect(() => {
    let active = true;
    api
      .get<RecommendationsResponse>('/recommendations/me')
      .then((res) => {
        if (active && res.data.status === 'ok') {
          setRecommendations(res.data.items ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (confirmedOrder) {
    const arrivalFormatted = new Date(confirmedOrder.arrivalAt).toLocaleString(
      lang === 'ar' ? 'ar-MA' : 'fr-FR',
      {
        timeZone: 'Africa/Casablanca',
        dateStyle: 'full',
        timeStyle: 'short',
      }
    );

    return (
      <div className="zellige-pattern flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
        <div className="gold-border-glow w-full max-w-lg rounded-2xl bg-[#0D2622]/90 p-8 text-center backdrop-blur-md">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            {t('Pré-commande enregistrée', 'تم تسجيل الطلب المسبق')}
          </span>
          <h1 className="font-display mt-2 text-3xl font-bold text-[#F5EFE6]">
            {t(
              'Demande envoyée, en attente de validation du café',
              'تم إرسال الطلب، في انتظار تأكيد المقهى'
            )}
          </h1>
          <p className="mt-3 text-sm text-[#C9C0B1]">
            {t(
              "Vous recevrez une notification en temps réel dès que l'équipe du Café Diouan aura validé votre commande.",
              'ستتوصل بإشعار فوري بمجرد تأكيد فريق مقهى ديوان لطلبك.'
            )}
          </p>

          <div className="my-6 space-y-2 rounded-xl border border-[#D4AF37]/30 bg-[#0B192C] p-4 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[#C9C0B1]">{t('Code commande', 'رمز الطلب')}</span>
              <span dir="ltr" className="font-mono font-bold text-[#D4AF37]">
                {confirmedOrder.code}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#C9C0B1]">
                {t('Arrivée prévue', 'وقت الوصول المتوقع')}
              </span>
              <span className="font-medium text-[#F5EFE6]">{arrivalFormatted}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to={`/orders/${confirmedOrder.id}`}
              className="flex-1 rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
            >
              {t('Suivre ma commande', 'تتبع طلبي')}
            </Link>
            <Link
              to="/orders"
              className="flex-1 rounded-xl border border-[#D4AF37]/35 py-3 text-sm font-medium text-[#F5EFE6] hover:border-[#D4AF37]"
            >
              {t('Mes commandes', 'طلباتي')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#F5EFE6]">
          {t('Votre panier est vide', 'سلتك فارغة')}
        </h1>
        <p className="mt-2 text-sm text-[#C9C0B1]">
          {t(
            "Ajoutez au moins un produit avant de choisir votre heure d'arrivée.",
            'أضف منتجاً واحداً على الأقل قبل اختيار وقت وصولك.'
          )}
        </p>
        <Link
          to="/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0B192C]"
        >
          {t('Retour au menu', 'العودة إلى القائمة')}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedArrivalAt) {
      setError(
        t(
          "Veuillez sélectionner un créneau horaire d'arrivée.",
          'يرجى اختيار وقت للوصول.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        arrivalAt: selectedArrivalAt,
        partySize: partySize ? Number(partySize) : undefined,
        clientNote: clientNote.trim() ? clientNote.trim() : undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          note: item.note.trim() ? item.note.trim() : undefined,
        })),
      };

      const res = await api.post<{ order: ClientOrder }>('/orders', payload);
      clearCart();
      setConfirmedOrder(res.data.order);
      toast.success(
        t('Demande envoyée au Café Diouan !', 'تم إرسال طلبك إلى مقهى ديوان!')
      );
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t("Impossible d'envoyer la pré-commande.", 'تعذر إرسال الطلب المسبق.')
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/cart"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-[#D4AF37] hover:underline"
      >
        <ArrowLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
        {t('Retour au panier', 'العودة إلى السلة')}
      </Link>

      <h1 className="font-display mb-8 text-4xl font-bold text-[#F5EFE6]">
        {t('Finaliser la pré-commande', 'إتمام الطلب المسبق')}
      </h1>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Date & Time Slots */}
          <div className="gold-border-glow rounded-2xl bg-[#0D2622]/75 p-6">
            <h2 className="font-display mb-4 flex items-center gap-2 text-2xl font-bold text-[#F5EFE6]">
              <Calendar className="h-5 w-5 text-[#D4AF37]" />
              {t("Date & heure d'arrivée", 'تاريخ ووقت الوصول')}
            </h2>

            <div className="mb-5">
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                {t('Date de passage', 'تاريخ الزيارة')}
              </label>
              <input
                type="date"
                value={selectedDate}
                min={today}
                max={maxDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-4 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none sm:max-w-xs"
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
                {t(
                  'Créneaux disponibles (heure de Casablanca)',
                  'الأوقات المتاحة (بتوقيت الدار البيضاء)'
                )}
              </label>

              {loadingSlots ? (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-10 animate-pulse rounded-xl bg-[#0B192C]/70"
                    />
                  ))}
                </div>
              ) : !availability || !availability.acceptingOrders ? (
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  {t(
                    'Les pré-commandes sont momentanément fermées.',
                    'الطلبات المسبقة مغلقة مؤقتاً.'
                  )}
                </div>
              ) : !availability.isOpen || availability.slots.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-4 text-sm text-[#C9C0B1]">
                  {t(
                    "Aucun créneau disponible pour cette date selon nos horaires d'ouverture. Essayez une autre date.",
                    'لا يوجد أي وقت متاح لهذا التاريخ حسب ساعات العمل. جرّب تاريخاً آخر.'
                  )}
                </div>
              ) : (
                <div className="grid max-h-60 grid-cols-4 gap-2 overflow-y-auto pe-1 sm:grid-cols-6">
                  {availability.slots.map((slot) => {
                    const active = selectedArrivalAt === slot.arrivalAt;
                    return (
                      <button
                        key={slot.arrivalAt}
                        type="button"
                        onClick={() => setSelectedArrivalAt(slot.arrivalAt)}
                        dir="ltr"
                        className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                          active
                            ? 'bg-[#D4AF37] text-[#0B192C]'
                            : 'border border-white/15 bg-[#0B192C] text-[#F5EFE6] hover:border-[#D4AF37]/60'
                        }`}
                      >
                        {slot.time}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Optional Details */}
          <div className="gold-border-glow space-y-4 rounded-2xl bg-[#0D2622]/75 p-6">
            <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
              {t('Précisions (optionnel)', 'تفاصيل إضافية (اختياري)')}
            </h2>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
                {t('Nombre de personnes', 'عدد الأشخاص')}
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
                placeholder={t('Ex: 2', 'مثال: 2')}
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-4 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none sm:max-w-[180px]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                {t('Note pour le café', 'ملاحظة للمقهى')}
              </label>
              <textarea
                rows={3}
                maxLength={300}
                value={clientNote}
                onChange={(e) => setClientNote(e.target.value)}
                placeholder={t(
                  "Ex: Table près de l'écran si possible...",
                  'مثال: طاولة قريبة من الشاشة إن أمكن...'
                )}
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-4 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#C9C0B1]/50 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Summary & Recommendations */}
        <div className="space-y-6">
          <div className="gold-border-glow rounded-2xl bg-[#0D2622]/85 p-6">
            <h2 className="font-display mb-4 text-2xl font-bold text-[#F5EFE6]">
              {t(`Votre sélection (${totalItems})`, `اختياراتك (${totalItems})`)}
            </h2>
            <ul className="space-y-3 border-b border-white/10 pb-4">
              {items.map((item) => (
                <li key={item.productId} className="text-sm">
                  <div className="flex justify-between gap-2 text-[#F5EFE6]">
                    <span className="font-medium">
                      {translateProduct(item.name, lang)}
                    </span>
                    <span className="font-semibold text-[#D4AF37]">
                      × {item.quantity}
                    </span>
                  </div>
                  {item.note && (
                    <p className="text-xs text-[#C9C0B1]">
                      {t('Note :', 'ملاحظة :')} {item.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>

            <button
              type="submit"
              disabled={submitting || !selectedArrivalAt}
              className="mt-5 w-full rounded-xl bg-[#D4AF37] py-3.5 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#E8CA64] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? t('Envoi en cours...', 'جارٍ الإرسال...')
                : t('Confirmer la pré-commande', 'تأكيد الطلب المسبق')}
            </button>
          </div>

          {recommendations.length > 0 && (
            <div className="gold-border-glow rounded-2xl bg-[#0D2622]/75 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
                <Sparkles className="h-4 w-4" />
                {t('Suggestions pour vous', 'اقتراحات لك')}
              </div>
              <div className="space-y-2.5">
                {recommendations.slice(0, 2).map((rec) => {
                  const recName = translateProduct(rec.name, lang);
                  const recSubtext =
                    lang === 'ar'
                      ? translateCategory(rec.categoryName, 'ar')
                      : rec.reason || rec.categoryName;

                  return (
                    <div
                      key={rec.productId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B192C]/80 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#F5EFE6]">
                          {recName}
                        </p>
                        <p className="truncate text-[11px] text-[#C9C0B1]">
                          {recSubtext}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addItem(
                            {
                              id: rec.productId,
                              name: rec.name,
                              categoryName: rec.categoryName,
                              imageUrl: rec.imageUrl,
                            },
                            1
                          );
                          toast.success(t(`${recName} ajouté`, `تمت إضافة ${recName}`));
                        }}
                        aria-label={t(`Ajouter ${recName}`, `إضافة ${recName}`)}
                        className="shrink-0 rounded-lg bg-[#D4AF37]/20 px-2 py-1 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B192C]"
                      >
                        +
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
