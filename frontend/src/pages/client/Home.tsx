import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Coffee, MapPin, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import OpeningHoursList from '../../components/common/OpeningHoursList';

const DEFAULT_MAPS_URL = 'https://maps.app.goo.gl/kqGPr8HtKbfT5A5X6';

function ThreeBeanDivider() {
  return (
    <div className="divider-3bean mt-3">
      <svg
        width="36"
        height="14"
        viewBox="0 0 36 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="text-[#BE9C79]"
      >
        <ellipse cx="6" cy="7" rx="4" ry="5.5" transform="rotate(-18 6 7)" stroke="currentColor" strokeWidth="1.2" />
        <path d="M5.5 2.5C6.5 5 5.5 9 6.5 11.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        <ellipse cx="18" cy="7" rx="4" ry="5.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M18 2C19 5 17 9 18 12" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        <ellipse cx="30" cy="7" rx="4" ry="5.5" transform="rotate(18 30 7)" stroke="currentColor" strokeWidth="1.2" />
        <path d="M30.5 2.5C29.5 5 30.5 9 29.5 11.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      </svg>
    </div>
  );
}

interface CafeIconItem {
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  to: string;
  renderIcon: () => ReactNode;
}

const CAFE_SHOWCASE_ITEMS: CafeIconItem[] = [
  {
    title: 'CAFÉ NOIR & ESPRESSO',
    titleAr: 'قهوة سوداء وإسبريسو',
    subtitle: 'Extraction intense & arômes torréfiés',
    subtitleAr: 'استخلاص غني ونكهات محمّصة أصيلة',
    to: '/menu',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <path d="M22 14c0-3 2-4 2-7M32 13c0-3 2-4 2-7M42 14c0-3 2-4 2-7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M16 24h28v13c0 7.732-6.268 14-14 14s-14-6.268-14-14V24Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M44 27h4.5a4.5 4.5 0 0 1 0 9H44" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 53h36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M20 30h20" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'CAFÉ CRÈME & LATTE',
    titleAr: 'قهوة كريم ولاتيه',
    subtitle: 'Mousse veloutée & douceur lactée',
    subtitleAr: 'رغوة ناعمة ومذاق كريمي متوازن',
    to: '/menu',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <path d="M15 24h30l-2.5 21a6 6 0 0 1-6 5.3H23.5a6 6 0 0 1-6-5.3L15 24Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M44.5 28h4a4.5 4.5 0 0 1 0 9h-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M30 39.5s-5.5-3.4-5.5-6.9a3.1 3.1 0 0 1 5.5-1.9 3.1 3.1 0 0 1 5.5 1.9c0 3.5-5.5 6.9-5.5 6.9Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M12 54h36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'THÉ MAROCAIN',
    titleAr: 'الشاي المغربي',
    subtitle: 'Menthe fraîche & tradition du Diouan',
    subtitleAr: 'نعناع طازج وأصالة مقهى الديوان',
    to: '/menu',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <path d="M28 13c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M23 20c1.5-4 5-6 9-6s7.5 2 9 6H23Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M20 20h24c2.5 5 3 11 1.5 16.5C44 42 39 46 32 46s-12-4-13.5-9.5C17 31 17.5 25 20 20Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M18.5 27c-4.5 0-7.5-3-8.5-7 0 5.5 2 10 7.5 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M45 24c4.5 0 7.5 2.8 7.5 6.5S49.5 37 44.5 37" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M24 46l-2 5h20l-2-5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'JUS FRAIS PRESSÉS',
    titleAr: 'عصائر طازجة معصورة',
    subtitle: 'Agrumes & fruits de saison minute',
    subtitleAr: 'حوامض وفواكه موسمية محضّرة فورياً',
    to: '/menu',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <circle cx="43" cy="19" r="9" stroke="currentColor" strokeWidth="1.4" />
        <path d="M43 13v12M37 19h12M38.8 14.8l8.4 8.4M47.2 14.8l-8.4 8.4" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        <path d="M18 22h22l-3 30H21l-3-30Z" fill="white" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M19.2 33h19.6" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2.5" strokeLinecap="round" />
        <path d="M31 11l-3 18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'BOISSONS FRAÎCHES',
    titleAr: 'مشروبات باردة',
    subtitle: 'Café glacé, smoothies & fraîcheur',
    subtitleAr: 'قهوة مثلجة، سموذي وانتعاش',
    to: '/menu',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <path d="M38 9l-4 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M38 9h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M20 22h24l-3 31H23l-3-31Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="25" y="29" width="6" height="6" rx="1" transform="rotate(-10 25 29)" stroke="currentColor" strokeWidth="1.2" />
        <rect x="33" y="34" width="6" height="6" rx="1" transform="rotate(12 33 34)" stroke="currentColor" strokeWidth="1.2" />
        <path d="M21.5 27h21" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 2" />
      </svg>
    ),
  },
  {
    title: 'GRAINS & TORRÉFACTION',
    titleAr: 'حبوب القهوة والتحميص',
    subtitle: 'Sélection arabica & savoir-faire artisanal',
    subtitleAr: 'حبوب أرابيكا مختارة وحرفية تقليدية',
    to: '/menu',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <ellipse cx="23" cy="27" rx="9" ry="13" transform="rotate(-22 23 27)" stroke="currentColor" strokeWidth="1.5" />
        <path d="M19.5 16c3 6 1.5 14 6.5 21.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
        <ellipse cx="41" cy="37" rx="9" ry="13" transform="rotate(20 41 37)" fill="white" stroke="currentColor" strokeWidth="1.5" />
        <path d="M44 26c-3 6-1.5 14-6 21.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'SALON & TERRASSE',
    titleAr: 'الصالون والتراس',
    subtitle: 'Espace chaleureux au cœur de Nahda 1',
    subtitleAr: 'فضاء دافئ في قلب حي النهضة 1',
    to: '/cafe',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <path d="M12 22l5-9h30l5 9H12Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M12 22a4 4 0 0 0 8 0 4 4 0 0 0 8 0 4 4 0 0 0 8 0 4 4 0 0 0 8 0 4 4 0 0 0 8 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M16 26v24M48 26v24M10 50h44" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M26 50V36h12v14" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'PRÉCOMMANDE EXPRESS',
    titleAr: 'طلب مسبق سريع',
    subtitle: 'Prêt à l’heure exacte de votre passage',
    subtitleAr: 'جاهز في الوقت المحدد لوصولك',
    to: '/menu',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 text-[#BE9C79]" aria-hidden="true">
        <circle cx="26" cy="34" r="14" stroke="currentColor" strokeWidth="1.5" />
        <path d="M26 26v8l5 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M22 15h8M26 15v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M43 32h11l-1.5 14a3.5 3.5 0 0 1-3.5 3h-1a3.5 3.5 0 0 1-3.5-3L43 32Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M42 32l1-4h11l1 4" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function Home() {
  const { user } = useAuth();
  const { t, isRtl } = useLanguage();
  const { settings, isLoading, refreshSettings } = useSettings();

  const cafeName = settings?.name || 'Café Diouan';
  const logoSrc = settings?.logoUrl || '/logo-diouan.png';
  const mapsLink = settings?.mapsUrl || DEFAULT_MAPS_URL;

  return (
    <div>
      {/* Full-Bleed Dark Editorial Hero */}
      <section className="zellige-pattern relative flex min-h-[82vh] items-center overflow-hidden border-b border-[#BE9C79]/30 bg-[#0A1118]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(190,156,121,0.18)_0%,_rgba(13,38,34,0.35)_45%,_rgba(10,17,24,0.96)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0A1118]/70 via-transparent to-[#0A1118]"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <img
            src={logoSrc}
            alt={cafeName}
            className="animate-float-slow mx-auto mb-6 h-20 w-auto object-contain drop-shadow-lg sm:h-24"
          />

          <p className="animate-fade-up stagger-1 text-xs font-semibold uppercase tracking-[0.3em] text-[#BE9C79]">
            {t('Nahda 1 • Rabat • Retrait sur place', 'النهضة 1 • الرباط • الاستلام من المقهى')}
          </p>

          <h1 className="font-editorial animate-fade-up stagger-2 mt-4 text-3xl leading-tight text-[#F5EFE6] sm:text-5xl lg:text-6xl">
            {t("L'art du café marocain,", 'فن القهوة المغربية،')}{' '}
            <span className="animate-shimmer-gold">
              {t('prêt à votre arrivée', 'جاهز عند وصولك')}
            </span>
          </h1>

          <p className="animate-fade-up stagger-3 mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-[#E5DDD0] sm:text-base">
            {settings?.description ||
              t(
                `Bienvenue au ${cafeName}. Commandez vos boissons chaudes, thés marocains et jus frais à l'avance, choisissez votre heure de passage et vivez les grands matchs sur grand écran.`,
                `مرحباً بك في ${cafeName}. اطلب مشروباتك الساخنة والشاي المغربي والعصائر الطازجة مسبقاً، اختر وقت وصولك واستمتع بأقوى المباريات على الشاشة الكبيرة.`
              )}
          </p>

          <div className="animate-fade-up stagger-4 mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/menu"
              className="btn-caramel animate-pulse-glow inline-flex items-center gap-2.5 px-7 py-4 text-xs"
            >
              <Coffee className="h-4 w-4" />
              {t('Découvrir la carte & Pré-commander', 'تصفح القائمة والطلب المسبق')}
              <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
            </Link>

            {!user && (
              <Link
                to="/register"
                className="font-editorial pill-transition inline-flex items-center gap-2 border border-[#BE9C79]/60 bg-[#0A1118]/70 px-7 py-4 text-xs text-[#F5EFE6] backdrop-blur-sm hover:border-[#D4AF37] hover:bg-[#BE9C79]/15"
              >
                <UserPlus className="h-4 w-4 text-[#BE9C79]" />
                {t('Créer un compte', 'إنشاء حساب')}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Crisp White Band: Cafés Carrion-inspired Café Icons Showcase */}
      <section className="border-b border-[#E5DDD0] bg-[#FFFFFF] py-20 text-[#1A1A1A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-[#BE9C79]">
              {t('Maison & Savoir-Faire', 'أصالة وحرفية')}
            </span>
            <h2 className="font-editorial mt-2 text-3xl uppercase text-[#0A1118] sm:text-4xl">
              {t("L'Art du Café Marocain", 'فن القهوة المغربية')}
            </h2>
            <ThreeBeanDivider />
            <p className="mt-5 text-sm leading-relaxed text-[#5C5449] sm:text-base">
              {t(
                `De l'espresso corsé au thé à la menthe fraîchement infusé, découvrez les spécialités préparées chaque jour au ${cafeName}.`,
                `من الإسبريسو القوي إلى الشاي بالنعناع الطازج، اكتشف التشكيلة المحضّرة يومياً في ${cafeName}.`
              )}
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {CAFE_SHOWCASE_ITEMS.map((item, idx) => (
              <Link
                key={item.title}
                to={item.to}
                className={`animate-fade-up stagger-${(idx % 6) + 1} card-hover-lift group flex flex-col items-center border border-[#EFE9DF] bg-white px-4 py-6 text-center hover:bg-[#FAF7F2]`}
              >
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-[#BE9C79]/30 bg-[#FAF7F2] transition-all duration-300 group-hover:scale-105 group-hover:border-[#D4AF37] group-hover:shadow-[0_0_20px_-4px_rgba(190,156,121,0.45)]">
                  {item.renderIcon()}
                </div>
                <h3 className="font-editorial text-sm uppercase tracking-[0.14em] text-[#0A1118] transition-colors group-hover:text-[#A68460]">
                  {t(item.title, item.titleAr)}
                </h3>
                <p className="mt-1.5 text-xs italic text-[#5C5449]">
                  {t(item.subtitle, item.subtitleAr)}
                </p>
              </Link>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link
              to="/menu"
              className="font-editorial inline-flex items-center gap-2.5 border border-[#0A1118] bg-transparent px-8 py-3.5 text-xs uppercase tracking-[0.16em] text-[#0A1118] transition-colors hover:border-[#BE9C79] hover:bg-[#BE9C79] hover:text-white"
            >
              {t('Voir toute la carte', 'تصفح القائمة الكاملة')}
              <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
            </Link>
          </div>
        </div>
      </section>

      {/* Warm Parchment Band: Notre Maison à Nahda 1 */}
      <section className="band-parchment py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.26em] text-[#BE9C79]">
              {t('Savoir-faire & Hospitalité', 'ضيافة وجودة')}
            </span>
            <h2 className="font-editorial mt-2 text-3xl text-[#0A1118] sm:text-4xl">
              {t('Notre Maison à Nahda 1', 'مقهانا في النهضة 1')}
            </h2>
            <ThreeBeanDivider />
            <p className="mt-5 text-sm leading-relaxed text-[#5C5449] sm:text-base">
              {t(
                `Au cœur de Nahda 1 à Rabat, ${cafeName} perpétue la tradition du café de quartier marocain : espresso corsé, thé à la menthe fraîchement infusé et jus pressés minute, à savourer sur place sans attente.`,
                `في قلب حي النهضة 1 بالرباط، يواصل ${cafeName} تقاليد المقهى المغربي الأصيل: إسبريسو غني، شاي بالنعناع الطازج وعصائر معصورة فورياً للاستمتاع بها دون انتظار.`
              )}
            </p>
          </div>

          {/* Opening Hours & "Nous Trouver" Card */}
          <div className="mt-12 grid gap-6 lg:grid-cols-5">
            <div className="animate-fade-up stagger-1 card-hover-lift-dark border border-[#BE9C79]/30 bg-[#0A1118] p-7 text-[#F5EFE6] shadow-sm lg:col-span-2">
              <h3 className="font-editorial mb-4 flex items-center gap-2 text-base uppercase tracking-[0.12em] text-[#F5EFE6]">
                <Clock className="h-4 w-4 text-[#BE9C79]" />
                {t("Horaires d'ouverture", 'أوقات العمل')}
              </h3>
              <OpeningHoursList
                openingHours={settings?.openingHours}
                isLoading={isLoading}
                onRetry={refreshSettings}
                compact
              />
            </div>

            <div className="animate-fade-up stagger-2 card-hover-lift flex flex-col justify-between gap-6 border border-[#E0D6C6] bg-white p-8 shadow-sm lg:col-span-3">
              <div className="flex items-start gap-4 text-start">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#BE9C79]/40 bg-[#F7F3EC] text-[#BE9C79]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-editorial text-lg uppercase tracking-[0.12em] text-[#0A1118]">
                    {t('Nous Trouver', 'موقعنا')}
                  </h3>
                  <p className="mt-1 text-sm text-[#5C5449]">
                    {settings?.address || 'Nahda 1, Rabat'} — {settings?.city || 'Rabat'}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#5C5449]/85">
                    {t(
                      'Pré-commandez vos boissons en ligne et récupérez-les au comptoir sans attente, ou installez-vous pour suivre les grands matchs.',
                      'اطلب مشروباتك مسبقاً عبر الإنترنت واستلمها مباشرة دون انتظار، أو استمتع بمتابعة أقوى المباريات.'
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-caramel inline-flex items-center gap-2 px-6 py-3.5 text-xs"
                >
                  <MapPin className="h-4 w-4" />
                  {t('Ouvrir dans Google Maps', 'فتح في خرائط غوغل')}
                </a>
                <Link
                  to="/cafe"
                  className="font-editorial inline-flex items-center gap-2 border border-[#0A1118] px-6 py-3.5 text-xs uppercase tracking-[0.14em] text-[#0A1118] transition-colors hover:bg-[#0A1118] hover:text-[#F5EFE6]"
                >
                  {t("Horaires & Carte d'accès", 'الأوقات وخريطة الوصول')}
                  <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
