import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import OpeningHoursList from '../../components/common/OpeningHoursList';

export default function Location() {
  const { settings } = useSettings();
  const cafeName = settings?.name || 'Café Diouan';
  const address = settings?.address || 'Nahda 1, Rabat';
  const whatsappClean = settings?.whatsapp?.replace(/\D/g, '');
  const mapsLink =
    settings?.mapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${address}, Maroc`
    )}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
          Informations pratiques
        </span>
        <h1 className="font-display mt-1 text-4xl font-bold text-[#F5EFE6] sm:text-5xl">
          {cafeName} — {address}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9C0B1]">
          {settings?.description ||
            'Un lieu chaleureux au cœur de Nahda 1 à Rabat, pensé pour vos pauses café, vos rencontres entre amis et vos soirées football.'}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          <div className="gold-border-glow rounded-2xl bg-[#0D2622]/75 p-6">
            <h2 className="font-display mb-4 flex items-center gap-2 text-2xl font-bold text-[#F5EFE6]">
              <Clock className="h-5 w-5 text-[#D4AF37]" />
              Horaires d'ouverture
            </h2>
            <OpeningHoursList openingHours={settings?.openingHours} />
          </div>

          <div className="gold-border-glow space-y-4 rounded-2xl bg-[#0D2622]/75 p-6">
            <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
              Contact & Accès
            </h2>

            <div className="flex items-start gap-3 text-sm text-[#C9C0B1]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
              <span>{address}, {settings?.city || 'Rabat'}</span>
            </div>

            {settings?.phone && (
              <div className="flex items-center gap-3 text-sm text-[#C9C0B1]">
                <Phone className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                <a href={`tel:${settings.phone}`} className="hover:text-[#F5EFE6]">
                  {settings.phone}
                </a>
              </div>
            )}

            {settings?.email && (
              <div className="flex items-center gap-3 text-sm text-[#C9C0B1]">
                <Mail className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                <a href={`mailto:${settings.email}`} className="hover:text-[#F5EFE6]">
                  {settings.email}
                </a>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
              >
                <MapPin className="h-4 w-4" />
                Itinéraire Google Maps
              </a>

              {whatsappClean && (
                <a
                  href={`https://wa.me/${whatsappClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  Écrire sur WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="gold-border-glow overflow-hidden rounded-2xl bg-[#0D2622]/60 lg:col-span-3">
          <iframe
            title="Carte Café Diouan Nahda 1 Rabat"
            src={`https://www.google.com/maps?q=${encodeURIComponent(
              `${address}, Maroc`
            )}&output=embed`}
            className="h-full min-h-[420px] w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </div>
  );
}
