import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronUp,
  ClipboardList,
  LogOut,
  MapPin,
  Menu as MenuIcon,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import OpeningHoursList from '../components/common/OpeningHoursList';

const NAV_LINKS = [
  { to: '/', labelFr: 'Accueil', labelAr: 'الرئيسية', end: true },
  { to: '/menu', labelFr: 'Menu', labelAr: 'القائمة', end: false },
  { to: '/matches', labelFr: 'Matchs', labelAr: 'المباريات', end: false },
  { to: '/cafe', labelFr: 'Le Café', labelAr: 'المقهى', end: false },
];

export default function ClientLayout() {
  const { user, logout, unreadNotifications } = useAuth();
  const { totalItems } = useCart();
  const { lang, toggleLang, t } = useLanguage();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const rawCafeName = settings?.name || 'Café Diouan';
  const normalizedCafeName = rawCafeName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const cafeName =
    lang === 'ar' && normalizedCafeName === 'cafe diouan'
      ? 'مقهى ديوان'
      : rawCafeName;
  const logoSrc = settings?.logoUrl || '/logo-diouan.png';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const hasArabicText = (value: string | null | undefined) =>
    Boolean(value && /[\u0600-\u06FF]/.test(value));
  const footerDescription =
    lang === 'ar'
      ? hasArabicText(settings?.description)
        ? settings!.description!
        : 'مقهاكم في حي النهضة 1 بالرباط. اطلبوا مشروباتكم مسبقاً قبل وصولكم وعيشوا أجواء المباريات الكبرى على الشاشة الكبيرة.'
      : settings?.description ||
        'Votre maison de café à Nahda 1, Rabat. Pré-commandez vos boissons avant votre arrivée et vivez les grands matchs sur grand écran.';
  const footerAddress =
    lang === 'ar'
      ? hasArabicText(settings?.address)
        ? settings!.address
        : 'النهضة 1، الرباط'
      : settings?.address || 'Nahda 1, Rabat';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    if (trimmed) {
      navigate(`/menu?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/menu');
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0A1118] text-[#F5EFE6]">
      {/* Sticky Editorial Navbar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-[#BE9C79]/30 bg-[#0A1118] shadow-xl shadow-black/30'
            : 'border-b border-[#BE9C79]/15 bg-[#0A1118]/75 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-3 text-[#F5EFE6] transition-opacity hover:opacity-90"
          >
            <img
              src={logoSrc}
              alt={cafeName}
              className="h-11 w-auto object-contain"
            />
            <div className="hidden sm:block">
              <span className="font-editorial block text-base tracking-[0.14em] text-[#F5EFE6]">
                {cafeName}
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.24em] text-[#BE9C79]">
                {t('Nahda 1 • Rabat', 'النهضة 1 • الرباط')}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `font-editorial relative py-1 text-xs tracking-[0.16em] transition-colors ${
                    isActive
                      ? 'text-[#BE9C79] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[1px] after:bg-[#BE9C79]'
                      : 'text-[#F5EFE6]/85 hover:text-[#BE9C79]'
                  }`
                }
              >
                {t(item.labelFr, item.labelAr)}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Actions + Inline Search */}
          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={toggleLang}
              className="flex h-9 items-center gap-1.5 border border-[#BE9C79]/30 bg-white/5 px-2.5 text-[11px] font-semibold tracking-wider text-[#F5EFE6] transition-colors hover:border-[#BE9C79]"
              aria-label={t('Passer en arabe', 'التبديل إلى الفرنسية')}
              title={t('Passer en arabe', 'التبديل إلى الفرنسية')}
            >
              <span className={lang === 'fr' ? 'text-[#BE9C79]' : 'text-[#C9C0B1]/70'}>
                FR
              </span>
              <span className="text-[#BE9C79]/40">|</span>
              <span className={lang === 'ar' ? 'text-[#BE9C79]' : 'text-[#C9C0B1]/70'}>
                العربية
              </span>
            </button>

            {searchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center border border-[#BE9C79]/50 bg-[#0A1118] px-2.5 py-1.5"
              >
                <Search className="me-2 h-3.5 w-3.5 text-[#BE9C79]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('Rechercher une boisson...', 'ابحث عن مشروب...')}
                  className="w-44 bg-transparent text-xs text-[#F5EFE6] placeholder:text-[#C9C0B1]/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="ms-1.5 text-[#C9C0B1] hover:text-[#F5EFE6]"
                  aria-label={t('Fermer la recherche', 'إغلاق البحث')}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex h-9 w-9 items-center justify-center border border-[#BE9C79]/25 bg-white/5 text-[#F5EFE6] transition-colors hover:border-[#BE9C79] hover:text-[#BE9C79]"
                aria-label={t('Rechercher une boisson', 'البحث عن مشروب')}
                title={t('Rechercher une boisson', 'البحث عن مشروب')}
              >
                <Search className="h-4 w-4" />
              </button>
            )}

            {!isAdmin && (
              <Link
                to="/cart"
                className="relative flex items-center gap-2 border border-[#BE9C79]/35 bg-[#0D2622]/70 px-3.5 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#F5EFE6] transition-colors hover:border-[#BE9C79]"
                aria-label={t('Panier', 'السلة')}
              >
                <ShoppingBag className="h-4 w-4 text-[#BE9C79]" />
                <span>{t('Panier', 'السلة')}</span>
                {totalItems > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center bg-[#BE9C79] px-1 text-[10px] font-bold text-[#0A1118]">
                    {totalItems}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              isAdmin ? (
                <div className="flex items-center gap-2">
                  <Link
                    to="/admin"
                    className="btn-caramel flex items-center gap-2 px-4 py-2 text-xs"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {t('Admin', 'الإدارة')}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="border border-white/15 p-2 text-[#C9C0B1] transition-colors hover:border-rose-400/50 hover:text-rose-300"
                    title={t('Déconnexion', 'تسجيل الخروج')}
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/orders"
                    className="relative flex items-center gap-1.5 border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F5EFE6] transition-colors hover:border-[#BE9C79]/50"
                  >
                    <ClipboardList className="h-4 w-4 text-[#BE9C79]" />
                    <span>{t('Mes commandes', 'طلباتي')}</span>
                    {unreadNotifications > 0 && (
                      <span className="flex items-center gap-0.5 bg-[#BE9C79] px-1.5 py-0.5 text-[10px] font-bold text-[#0A1118]">
                        <Bell className="h-2.5 w-2.5" />
                        {unreadNotifications}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/profile"
                    className="flex items-center gap-1.5 border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F5EFE6] transition-colors hover:border-[#BE9C79]/50"
                    title={t('Mon compte', 'حسابي')}
                  >
                    <UserIcon className="h-4 w-4 text-[#BE9C79]" />
                    <span>{user.firstName}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="border border-white/15 p-2 text-[#C9C0B1] transition-colors hover:border-rose-400/50 hover:text-rose-300"
                    title={t('Déconnexion', 'تسجيل الخروج')}
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              )
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="border border-[#BE9C79]/35 px-3.5 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#F5EFE6] transition-colors hover:border-[#BE9C79] hover:text-[#BE9C79]"
                >
                  {t('Connexion', 'تسجيل الدخول')}
                </Link>
                <Link
                  to="/register"
                  className="btn-caramel px-4 py-2 text-xs"
                >
                  {t('Inscription', 'إنشاء حساب')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile buttons */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleLang}
              className="flex h-9 items-center gap-1 border border-[#BE9C79]/30 bg-white/5 px-2 text-[11px] font-semibold text-[#F5EFE6]"
              aria-label={t('Passer en arabe', 'التبديل إلى الفرنسية')}
            >
              <span className={lang === 'fr' ? 'text-[#BE9C79]' : 'text-[#C9C0B1]/70'}>
                FR
              </span>
              <span className="text-[#BE9C79]/40">|</span>
              <span className={lang === 'ar' ? 'text-[#BE9C79]' : 'text-[#C9C0B1]/70'}>
                العربية
              </span>
            </button>
            {!isAdmin && (
              <Link
                to="/cart"
                className="relative border border-[#BE9C79]/35 bg-[#0D2622] p-2 text-[#F5EFE6]"
                aria-label={t('Panier', 'السلة')}
              >
                <ShoppingBag className="h-5 w-5 text-[#BE9C79]" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center bg-[#BE9C79] px-1 text-[11px] font-bold text-[#0A1118]">
                    {totalItems}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="border border-white/15 p-2 text-[#F5EFE6]"
              aria-label={t('Ouvrir le menu', 'فتح القائمة')}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#BE9C79]/25 bg-[#0A1118] px-4 py-4 md:hidden">
            <form onSubmit={handleSearchSubmit} className="mb-3 flex items-center border border-[#BE9C79]/35 bg-white/5 px-3 py-2">
              <Search className="me-2 h-4 w-4 text-[#BE9C79]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Rechercher une boisson...', 'ابحث عن مشروب...')}
                className="w-full bg-transparent text-sm text-[#F5EFE6] placeholder:text-[#C9C0B1]/60 focus:outline-none"
              />
            </form>

            <div className="flex flex-col space-y-1.5">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `font-editorial px-3 py-2.5 text-xs tracking-[0.15em] ${
                      isActive
                        ? 'bg-[#BE9C79]/15 text-[#BE9C79]'
                        : 'text-[#F5EFE6] hover:bg-white/5'
                    }`
                  }
                >
                  {t(item.labelFr, item.labelAr)}
                </NavLink>
              ))}

              <div className="my-2 border-t border-white/10 pt-2">
                {user ? (
                  isAdmin ? (
                    <>
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="btn-caramel mb-2 flex items-center gap-2 px-3 py-2.5 text-xs"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        {t('Admin', 'الإدارة')}
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-rose-300 hover:bg-white/5"
                      >
                        <LogOut className="h-4 w-4" />
                        {t('Déconnexion', 'تسجيل الخروج')}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/orders"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between px-3 py-2.5 text-sm text-[#F5EFE6] hover:bg-white/5"
                      >
                        <span>{t('Mes commandes', 'طلباتي')}</span>
                        {unreadNotifications > 0 && (
                          <span className="bg-[#BE9C79] px-2 py-0.5 text-xs font-bold text-[#0A1118]">
                            {unreadNotifications}
                          </span>
                        )}
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setMobileOpen(false)}
                        className="block px-3 py-2.5 text-sm text-[#F5EFE6] hover:bg-white/5"
                      >
                        {t('Mon compte', 'حسابي')} ({user.username})
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-rose-300 hover:bg-white/5"
                      >
                        <LogOut className="h-4 w-4" />
                        {t('Déconnexion', 'تسجيل الخروج')}
                      </button>
                    </>
                  )
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="border border-[#BE9C79]/35 px-3 py-2.5 text-center text-xs font-medium uppercase tracking-[0.12em] text-[#F5EFE6]"
                    >
                      {t('Connexion', 'تسجيل الدخول')}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="btn-caramel px-3 py-2.5 text-center text-xs"
                    >
                      {t('Inscription', 'إنشاء حساب')}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Heritage Dark Footer */}
      <footer className="border-t border-[#BE9C79]/25 bg-[#0A1118] py-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={logoSrc}
                alt={cafeName}
                className="h-12 w-auto object-contain"
              />
              <div>
                <span className="font-editorial block text-lg text-[#F5EFE6]">
                  {cafeName}
                </span>
                <span className="block text-[10px] uppercase tracking-[0.22em] text-[#BE9C79]">
                  {t('Artisan Café • Rabat', 'مقهى حرفي • الرباط')}
                </span>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#C9C0B1]">
              {footerDescription}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm text-[#BE9C79]">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{footerAddress}</span>
            </div>
          </div>

          <div>
            <h3 className="font-editorial text-sm text-[#BE9C79]">
              {t('Navigation', 'التصفح')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#C9C0B1]">
              <li>
                <Link to="/menu" className="transition-colors hover:text-[#BE9C79]">
                  {t('Carte & Pré-commande', 'القائمة والطلب المسبق')}
                </Link>
              </li>
              <li>
                <Link to="/matches" className="transition-colors hover:text-[#BE9C79]">
                  {t('Programme des matchs', 'برنامج المباريات')}
                </Link>
              </li>
              <li>
                <Link to="/cafe" className="transition-colors hover:text-[#BE9C79]">
                  {t('Notre Maison & Localisation', 'المقهى والموقع')}
                </Link>
              </li>
              <li>
                <Link to="/orders" className="transition-colors hover:text-[#BE9C79]">
                  {t('Suivre mes commandes', 'تتبع طلباتي')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-editorial text-sm text-[#BE9C79]">
              {t("Horaires d'ouverture", 'ساعات العمل')}
            </h3>
            <div className="mt-4">
              <OpeningHoursList openingHours={settings?.openingHours} compact />
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-white/10 px-4 pt-6 text-center text-xs tracking-wide text-[#C9C0B1]/70 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} {cafeName} —{' '}
          {t(
            'Nahda 1, Rabat. Retrait sur place uniquement.',
            'النهضة 1، الرباط. الاستلام من المقهى فقط.'
          )}
        </div>
      </footer>

      {/* Floating Back-to-top (^) Button - Bottom Left */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={t('Remonter en haut de la page', 'العودة إلى الأعلى')}
        title={t('Remonter en haut', 'العودة إلى الأعلى')}
        className={`fixed bottom-5 left-5 z-40 flex h-10 w-10 items-center justify-center border border-[#BE9C79]/50 bg-[#0A1118]/90 text-[#BE9C79] shadow-lg backdrop-blur-sm transition-all duration-300 hover:bg-[#BE9C79] hover:text-[#0A1118] ${
          scrolled
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <ChevronUp className="h-5 w-5" />
      </button>
    </div>
  );
}
