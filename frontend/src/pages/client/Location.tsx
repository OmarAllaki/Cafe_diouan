import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import OpeningHoursList from '../../components/common/OpeningHoursList';

export default function Location() {
  const { t } = useLanguage();
  const { settings, isLoading, refreshSettings } = useSettings();
  const cafeName = settings?.name || 'Café Diouan';
  const address = settings?.address || 'Nahda 1, Rabat';
  const whatsappClean = settings?.whatsapp?.replace(/\D/g, '');
  const mapsLink =
    settings?.mapsUrl || 'https://maps.app.goo.gl/kqGPr8HtKbfT5A5X6';
  const mapsEmbedUrl =
    settings?.latitude != null && settings?.longitude != null
      ? `https://maps.google.com/maps?q=${settings.latitude},${settings.longitude}&z=17&output=embed`
      : 'https://maps.google.com/maps?q=33.9790412,-6.817426&z=17&output=embed';

  return (
    <div>
      {/* Dark Editorial Header */}
      <section className="zellige-pattern border-b border-[#BE9C79]/25 bg-[#0A1118] py-14 text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <span className="animate-fade-up stagger-1 inline-block text-xs font-semibold uppercase tracking-[0.26em] text-[#BE9C79]">
            {t('Informations Pratiques & Accès', 'معلومات عملية والوصول')}
          </span>
          <h1 className="font-editorial animate-fade-up stagger-2 mt-3 text-3xl text-[#F5EFE6] sm:text-5xl">
            <span className="animate-shimmer-gold">{cafeName}</span> — {address}
          </h1>
          <div className="divider-3bean animate-fade-up stagger-3 mt-3">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#BE9C79]" />
          </div>
          <p className="animate-fade-up stagger-4 mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#C9C0B1]">
            {settings?.description ||
              t(
                'Un lieu chaleureux au cœur de Nahda 1 à Rabat, pensé pour vos pauses café, vos rencontres entre amis et vos soirées football.',
                'مكان دافئ في قلب حي النهضة 1 بالرباط، مخصص لاستراحات القهوة، لقاءات الأصدقاء وسهرات كرة القدم.'
              )}
          </p>
        </div>
      </section>

      {/* Warm Parchment Spaces & Contact */}
      <section className="band-parchment py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="space-y-6 lg:col-span-2">
              {/* Dark card for OpeningHoursList so light text remains high-contrast */}
              <div className="animate-fade-up stagger-1 card-hover-lift-dark border border-[#BE9C79]/30 bg-[#0A1118] p-6 text-[#F5EFE6] shadow-lg">
                <h2 className="font-editorial mb-4 flex items-center gap-2 text-lg text-[#F5EFE6]">
                  <Clock className="h-5 w-5 text-[#BE9C79]" />
                  {t("Horaires d'ouverture", 'أوقات العمل')}
                </h2>
                <OpeningHoursList
                  openingHours={settings?.openingHours}
                  isLoading={isLoading}
                  onRetry={refreshSettings}
                />
              </div>

              <div className="animate-fade-up stagger-2 card-hover-lift space-y-4 border border-[#E0D6C6] bg-white p-6 shadow-sm">
                <h2 className="font-editorial text-lg text-[#0A1118]">
                  {t('Contact & Accès', 'التواصل والموقع')}
                </h2>

                <div className="flex items-start gap-3 text-sm text-[#5C5449]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#BE9C79]" />
                  <span>
                    {address}, {settings?.city || 'Rabat'}
                  </span>
                </div>

                {settings?.phone && (
                  <div className="flex items-center gap-3 text-sm text-[#5C5449]">
                    <Phone className="h-4 w-4 shrink-0 text-[#BE9C79]" />
                    <a href={`tel:${settings.phone}`} className="hover:text-[#0A1118]" dir="ltr">
                      {settings.phone}
                    </a>
                  </div>
                )}

                {settings?.email && (
                  <div className="flex items-center gap-3 text-sm text-[#5C5449]">
                    <Mail className="h-4 w-4 shrink-0 text-[#BE9C79]" />
                    <a href={`mailto:${settings.email}`} className="hover:text-[#0A1118]" dir="ltr">
                      {settings.email}
                    </a>
                  </div>
                )}

                <div className="flex flex-col gap-2.5 pt-2">
                  <a
                    href={mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-caramel inline-flex items-center justify-center gap-2 px-4 py-3 text-xs"
                  >
                    <MapPin className="h-4 w-4" />
                    {t('Itinéraire Google Maps', 'الاتجاه عبر خرائط غوغل')}
                  </a>

                  {whatsappClean && (
                    <a
                      href={`https://wa.me/${whatsappClean}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-editorial inline-flex items-center justify-center gap-2 bg-emerald-700 px-4 py-3 text-xs text-white transition-colors hover:bg-emerald-600"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {t('Écrire sur WhatsApp', 'التواصل عبر واتساب')}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="animate-fade-up stagger-3 card-hover-lift overflow-hidden border border-[#E0D6C6] bg-[#0A1118] shadow-sm lg:col-span-3">
              <iframe
                title={t('Carte Café Diouan Nahda 1 Rabat', 'خريطة مقهى الديوان النهضة 1 الرباط')}
                src={mapsEmbedUrl}
                className="h-full min-h-[460px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
