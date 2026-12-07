import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Brain,
  Coffee,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  ExternalLink,
} from 'lucide-react';
import { logoutSession, type AuthUser } from '../services/adminApi';
import { AdminSocketProvider, useAdminSocket } from '../components/admin/AdminSocketContext';
import { formatTimeOnly } from '../components/admin/formatters';

interface AdminLayoutProps {
  user: AuthUser;
}

const NAV_ITEMS = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Commandes', icon: ShoppingBag, badge: true },
  { to: '/admin/products', label: 'Produits', icon: Package },
  { to: '/admin/categories', label: 'Catégories', icon: FolderTree },
  { to: '/admin/customers', label: 'Clients', icon: Users },
  { to: '/admin/matches', label: 'Matchs & Annonces', icon: Trophy },
  { to: '/admin/analytics', label: 'Analytique & Exports', icon: BarChart3 },
  { to: '/admin/ai', label: 'IA & Prévisions', icon: Brain },
  { to: '/admin/settings', label: 'Paramètres', icon: Settings },
];

function AdminLayoutInner({ user }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const navigate = useNavigate();
  const { connected, soundEnabled, setSoundEnabled, alerts, unreadCount, markAllAlertsRead } =
    useAdminSocket();

  const handleLogout = async () => {
    try {
      await logoutSession();
    } catch {
      // ignore network error on logout
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('token');
    sessionStorage.removeItem('accessToken');
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#081322] text-[#F5EFE6]">
      <div className="flex items-center justify-between border-b border-[#D4AF37]/20 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#0D2622] to-[#0B192C] text-[#D4AF37] shadow-inner">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide text-[#D4AF37]">CAFÉ DIOUAN</p>
            <p className="text-[11px] text-[#F5EFE6]/60">Administration</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-[#F5EFE6]/70 hover:bg-white/5 lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'border border-[#D4AF37]/35 bg-gradient-to-r from-[#0D2622] to-[#0D2622]/60 text-[#D4AF37] shadow-sm'
                    : 'text-[#F5EFE6]/75 hover:bg-white/5 hover:text-[#F5EFE6]'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge && unreadCount > 0 && (
                <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[11px] font-bold text-[#0B192C]">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-[#D4AF37]/15 p-4 space-y-3">
        <a
          href="/"
          className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F5EFE6]/80 transition hover:border-[#D4AF37]/30 hover:text-[#D4AF37]"
        >
          <span>Voir le site client</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <div className="flex items-center justify-between rounded-xl bg-[#0B192C] px-3.5 py-2.5 border border-white/5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#F5EFE6]">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-[11px] text-[#D4AF37]/80">
              {user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Se déconnecter"
            className="rounded-lg p-1.5 text-[#F5EFE6]/60 transition hover:bg-rose-500/15 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B192C] text-[#F5EFE6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#D4AF37]/15 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full border-r border-[#D4AF37]/20">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#D4AF37]/15 bg-[#0B192C]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-white/10 p-2 text-[#F5EFE6]/80 hover:bg-white/5 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#F5EFE6]/70">
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400'
                }`}
              />
              <span className="hidden sm:inline">
                {connected ? 'Temps réel actif' : 'Connexion temps réel...'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? 'Couper le son des alertes' : 'Activer le son des alertes'}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-[#F5EFE6]/80 transition hover:border-[#D4AF37]/30 hover:text-[#D4AF37]"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAlertsOpen((v) => !v);
                  if (!alertsOpen && unreadCount > 0) {
                    markAllAlertsRead();
                  }
                }}
                className="relative rounded-xl border border-white/10 bg-white/5 p-2 text-[#F5EFE6]/80 transition hover:border-[#D4AF37]/30 hover:text-[#D4AF37]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-[#0B192C]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#D4AF37]/25 bg-[#081322] p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                      Alertes commandes
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      className="text-xs text-[#F5EFE6]/60 hover:text-[#F5EFE6]"
                    >
                      Fermer
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#F5EFE6]/55">
                      Aucune alerte récente.
                    </p>
                  ) : (
                    <ul className="max-h-72 space-y-2 overflow-y-auto">
                      {alerts.map((alert) => (
                        <li
                          key={`${alert.id}-${alert.createdAt}`}
                          onClick={() => {
                            setAlertsOpen(false);
                            navigate('/admin/orders');
                          }}
                          className="cursor-pointer rounded-xl border border-white/5 bg-white/5 p-2.5 text-xs transition hover:border-[#D4AF37]/30"
                        >
                          <p className="font-medium text-[#F5EFE6]">{alert.message}</p>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-[#F5EFE6]/55">
                            <span>{alert.code}</span>
                            <span>{formatTimeOnly(alert.createdAt)}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ user }: AdminLayoutProps) {
  return (
    <AdminSocketProvider>
      <AdminLayoutInner user={user} />
    </AdminSocketProvider>
  );
}
