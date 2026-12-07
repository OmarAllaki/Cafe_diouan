import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Coffee,
  LogOut,
  MapPin,
  Menu as MenuIcon,
  ShoppingBag,
  User as UserIcon,
  X,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import OpeningHoursList from '../components/common/OpeningHoursList';

const NAV_LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/menu', label: 'Menu', end: false },
  { to: '/matches', label: 'Matchs', end: false },
  { to: '/cafe', label: 'Le Café', end: false },
];

export default function ClientLayout() {
  const { user, logout, unreadNotifications } = useAuth();
  const { totalItems } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cafeName = settings?.name || 'Café Diouan';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#D4AF37]/20 bg-[#0B192C]/90 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-3 text-[#F5EFE6] transition-opacity hover:opacity-90"
          >
            {settings?.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={cafeName}
                className="h-10 w-10 rounded-full border border-[#D4AF37]/40 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#0D2622]">
                <Coffee className="h-5 w-5 text-[#D4AF37]" />
              </div>
            )}
            <div>
              <span className="font-display block text-xl font-bold tracking-wide text-[#F5EFE6]">
                {cafeName}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
                Nahda 1 • Rabat
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#D4AF37]'
                      : 'text-[#F5EFE6]/85 hover:text-[#D4AF37]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Actions */}
          <div className="hidden items-center gap-3 md:flex">
            {!isAdmin && (
              <Link
                to="/cart"
                className="relative flex items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#0D2622]/80 px-3.5 py-2 text-sm font-medium text-[#F5EFE6] transition-colors hover:border-[#D4AF37]"
                aria-label="Panier"
              >
                <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
                <span>Panier</span>
                {totalItems > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-xs font-bold text-[#0B192C]">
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
                    className="flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Espace Admin
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-white/10 p-2 text-[#C9C0B1] hover:border-rose-400/40 hover:text-rose-300"
                    title="Se déconnecter"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/orders"
                    className="relative flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-[#F5EFE6] hover:border-[#D4AF37]/40"
                  >
                    <ClipboardList className="h-4 w-4 text-[#D4AF37]" />
                    <span>Commandes</span>
                    {unreadNotifications > 0 && (
                      <span className="flex items-center gap-0.5 rounded-full bg-[#D4AF37] px-1.5 py-0.5 text-[10px] font-bold text-[#0B192C]">
                        <Bell className="h-2.5 w-2.5" />
                        {unreadNotifications}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/profile"
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-[#F5EFE6] hover:border-[#D4AF37]/40"
                  >
                    <UserIcon className="h-4 w-4 text-[#D4AF37]" />
                    <span>{user.firstName}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-white/10 p-2 text-[#C9C0B1] hover:border-rose-400/40 hover:text-rose-300"
                    title="Se déconnecter"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              )
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl border border-[#D4AF37]/30 px-4 py-2 text-sm font-medium text-[#F5EFE6] hover:border-[#D4AF37]"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
                >
                  Inscription
                </Link>
              </div>
            )}
          </div>

          {/* Mobile buttons */}
          <div className="flex items-center gap-2 md:hidden">
            {!isAdmin && (
              <Link
                to="/cart"
                className="relative rounded-xl border border-[#D4AF37]/30 bg-[#0D2622] p-2 text-[#F5EFE6]"
                aria-label="Panier"
              >
                <ShoppingBag className="h-5 w-5 text-[#D4AF37]" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[11px] font-bold text-[#0B192C]">
                    {totalItems}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-xl border border-white/10 p-2 text-[#F5EFE6]"
              aria-label="Ouvrir le menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#D4AF37]/20 bg-[#0B192C] px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-2">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                        : 'text-[#F5EFE6] hover:bg-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="my-2 border-t border-white/10 pt-2">
                {user ? (
                  isAdmin ? (
                    <>
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="mb-2 flex items-center gap-2 rounded-xl bg-[#D4AF37] px-3 py-2.5 text-sm font-semibold text-[#0B192C]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Espace Admin
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-white/5"
                      >
                        <LogOut className="h-4 w-4" />
                        Se déconnecter
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/orders"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-[#F5EFE6] hover:bg-white/5"
                      >
                        <span>Mes commandes</span>
                        {unreadNotifications > 0 && (
                          <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-xs font-bold text-[#0B192C]">
                            {unreadNotifications}
                          </span>
                        )}
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-xl px-3 py-2.5 text-sm text-[#F5EFE6] hover:bg-white/5"
                      >
                        Mon compte ({user.username})
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-white/5"
                      >
                        <LogOut className="h-4 w-4" />
                        Se déconnecter
                      </button>
                    </>
                  )
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-[#D4AF37]/30 px-3 py-2.5 text-center text-sm font-medium text-[#F5EFE6]"
                    >
                      Connexion
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-[#D4AF37] px-3 py-2.5 text-center text-sm font-semibold text-[#0B192C]"
                    >
                      Inscription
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

      {/* Footer */}
      <footer className="border-t border-[#D4AF37]/20 bg-[#081220] py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <Coffee className="h-5 w-5 text-[#D4AF37]" />
              <span className="font-display text-2xl font-bold text-[#F5EFE6]">
                {cafeName}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#C9C0B1]">
              {settings?.description ||
                'Votre café de quartier à Nahda 1, Rabat. Pré-commandez vos boissons et pâtisseries avant votre arrivée et vivez les grands matchs sur grand écran.'}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm text-[#D4AF37]">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{settings?.address || 'Nahda 1, Rabat'}</span>
            </div>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D4AF37]">
              Navigation
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#C9C0B1]">
              <li>
                <Link to="/menu" className="hover:text-[#F5EFE6]">
                  Carte & Pré-commande
                </Link>
              </li>
              <li>
                <Link to="/matches" className="hover:text-[#F5EFE6]">
                  Programme des matchs
                </Link>
              </li>
              <li>
                <Link to="/cafe" className="hover:text-[#F5EFE6]">
                  Localisation & Contact
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-[#F5EFE6]">
                  Suivre mes commandes
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D4AF37]">
              Horaires d'ouverture
            </h3>
            <div className="mt-3">
              <OpeningHoursList openingHours={settings?.openingHours} compact />
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 px-4 pt-6 text-center text-xs text-[#C9C0B1]/70 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} {cafeName} — Nahda 1, Rabat. Retrait sur place uniquement.
        </div>
      </footer>
    </div>
  );
}
