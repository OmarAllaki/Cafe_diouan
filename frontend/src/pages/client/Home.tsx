import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Coffee,
  MapPin,
  MessageCircle,
  Sparkles,
  Tv,
  UserPlus,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import type { PublicMatch, PublicProduct } from '../../types/api';
import ProductCard from '../../components/common/ProductCard';
import MatchCard from '../../components/common/MatchCard';
import OpeningHoursList from '../../components/common/OpeningHoursList';

export default function Home() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [matches, setMatches] = useState<PublicMatch[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingMatches, setLoadingMatches] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get<{ products: PublicProduct[] }>('/public/products', {
        params: { availableOnly: true },
      })
      .then((res) => {
        if (active) setProducts(res.data.products ?? []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    api
      .get<{ matches: PublicMatch[] }>('/public/matches', {
        params: { limit: 6 },
      })
      .then((res) => {
        if (active) setMatches(res.data.matches ?? []);
      })
      .catch(() => {
        if (active) setMatches([]);
      })
      .finally(() => {
        if (active) setLoadingMatches(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const popularProducts = products.slice(0, 4);
  const newProducts = products.slice(4, 8);
  const featuredMatches = matches.filter((m) => m.isFeatured).slice(0, 3);
  const displayedMatches =
    featuredMatches.length > 0 ? featuredMatches : matches.slice(0, 3);

  const cafeName = settings?.name || 'Café Diouan';
  const whatsappClean = settings?.whatsapp?.replace(/\D/g, '');
  const mapsLink =
    settings?.mapsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Nahda+1+Rabat+Morocco';

  return (
    <div>
      {/* Hero Section */}
      <section className="zellige-pattern relative overflow-hidden border-b border-[#D4AF37]/20 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#0D2622]/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              <Sparkles className="h-3.5 w-3.5" />
              Nahda 1 • Rabat
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#F5EFE6] sm:text-6xl">
              L'art du café marocain,{' '}
              <span className="text-[#D4AF37]">prêt à votre arrivée</span>
            </h1>
            <p className="mt-6 text-base leading-relaxed text-[#C9C0B1] sm:text-lg">
              {settings?.description ||
                `Bienvenue au ${cafeName}. Commandez vos boissons chaudes, jus frais et douceurs à l'avance, choisissez votre heure d'arrivée et profitez des plus grands matchs sur grand écran.`}
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3.5 text-sm font-semibold text-[#0B192C] shadow-lg shadow-[#D4AF37]/15 transition-all hover:bg-[#E8CA64]"
              >
                <Coffee className="h-4 w-4" />
                Découvrir le menu & Pré-commander
                <ArrowRight className="h-4 w-4" />
              </Link>

              {!user && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0D2622]/80 px-6 py-3.5 text-sm font-semibold text-[#F5EFE6] transition-all hover:border-[#D4AF37]"
                >
                  <UserPlus className="h-4 w-4 text-[#D4AF37]" />
                  Créer un compte
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Products */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              La Carte du Diouan
            </span>
            <h2 className="font-display mt-1 text-3xl font-bold text-[#F5EFE6] sm:text-4xl">
              Nos incontournables
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D4AF37] hover:text-[#E8CA64]"
          >
            Voir toute la carte
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingProducts ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-white/10 bg-[#0D2622]/50"
              />
            ))}
          </div>
        ) : popularProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0D2622]/50 p-10 text-center text-[#C9C0B1]">
            La carte est en cours de préparation. Revenez très bientôt.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {popularProducts.map((product) => (
              <ProductCard key={product.id} product={product} badgeText="Populaire" />
            ))}
          </div>
        )}

        {newProducts.length > 0 && (
          <div className="mt-14">
            <div className="mb-6">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                À découvrir
              </span>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#F5EFE6]">
                Nouveautés & suggestions
              </h3>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {newProducts.map((product) => (
                <ProductCard key={product.id} product={product} badgeText="Nouveau" />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Matches Section */}
      <section className="border-y border-[#D4AF37]/15 bg-[#0D2622]/35 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                Soirées Sportives
              </span>
              <h2 className="font-display mt-1 text-3xl font-bold text-[#F5EFE6] sm:text-4xl">
                Prochains matchs diffusés
              </h2>
            </div>
            <Link
              to="/matches"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D4AF37] hover:text-[#E8CA64]"
            >
              Tout le programme
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingMatches ? (
            <div className="grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-48 animate-pulse rounded-2xl border border-white/10 bg-[#0B192C]/60"
                />
              ))}
            </div>
          ) : displayedMatches.length === 0 ? (
            <div className="gold-border-glow flex flex-col items-center rounded-2xl bg-[#0B192C]/70 p-10 text-center">
              <Tv className="mb-3 h-10 w-10 text-[#D4AF37]/70" />
              <p className="font-display text-xl font-semibold text-[#F5EFE6]">
                Aucun match programmé pour le moment
              </p>
              <p className="mt-1 max-w-md text-sm text-[#C9C0B1]">
                Le programme des diffusions sera affiché ici dès que les prochaines rencontres seront synchronisées.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {displayedMatches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Hours & Location */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="gold-border-glow rounded-2xl bg-[#0D2622]/70 p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
                  Horaires d'ouverture
                </h2>
                <p className="text-xs text-[#C9C0B1]">
                  Pré-commandes disponibles selon nos horaires
                </p>
              </div>
            </div>
            <OpeningHoursList openingHours={settings?.openingHours} />
          </div>

          <div className="gold-border-glow flex flex-col justify-between rounded-2xl bg-[#0D2622]/70 p-7">
            <div>
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
                    Nous trouver à Rabat
                  </h2>
                  <p className="text-xs text-[#C9C0B1]">
                    {settings?.address || 'Nahda 1, Rabat'}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#D4AF37]/20 bg-[#0B192C]">
                <iframe
                  title="Localisation Café Diouan Nahda 1 Rabat"
                  src={`https://www.google.com/maps?q=${encodeURIComponent(
                    settings?.address || 'Nahda 1, Rabat, Maroc'
                  )}&output=embed`}
                  className="h-52 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-[#F5EFE6] hover:border-[#D4AF37]"
              >
                <MapPin className="h-4 w-4 text-[#D4AF37]" />
                Ouvrir dans Google Maps
              </a>

              {whatsappClean && (
                <a
                  href={`https://wa.me/${whatsappClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
