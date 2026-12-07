import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Brain,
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
import { useLanguage } from '../context/LanguageContext';

interface AdminLayoutProps {
  user: AuthUser;
}

const NAV_ITEMS = [
  { to: '/admin', labelFr: 'Tableau de bord', labelAr: 'لوحة التحكم', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', labelFr: 'Commandes', labelAr: 'الطلبات', icon: ShoppingBag, badge: true },
  { to: '/admin/products', labelFr: 'Produits', labelAr: 'المنتجات', icon: Package },
  { to: '/admin/categories', labelFr: 'Catégories', labelAr: 'الفئات', icon: FolderTree },
  { to: '/admin/customers', labelFr: 'Clients', labelAr: 'العملاء', icon: Users },
  { to: '/admin/matches', labelFr: 'Matchs & Annonces', labelAr: 'المباريات والإعلانات', icon: Trophy },
  { to: '/admin/analytics', labelFr: 'Analytique & Exports', labelAr: 'التحليلات والتصدير', icon: BarChart3 },
  { to: '/admin/ai', labelFr: 'IA & Prévisions', labelAr: 'الذكاء الاصطناعي والتوقعات', icon: Brain },
  { to: '/admin/settings', labelFr: 'Paramètres', labelAr: 'الإعدادات', icon: Settings },
];

function AdminLayoutInner({ user }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const navigate = useNavigate();
  const { lang, toggleLang, t } = useLanguage();
  const { soundEnabled, setSoundEnabled, alerts, unreadCount, markAllAlertsRead } =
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
      <div className="flex items-center justify-between border-b border-[#D4AF37]/20 px-5 py-4">
        <div className="flex items-center gap-3">
          <img
            src="/logo-diouan.png"
            alt={t('Café Diouan', 'مقهى ديوان')}
            className="h-11 w-auto object-contain drop-shadow-[0_2px_10px_rgba(212,175,55,0.3)]"
          />
          <div>
            <p className="text-sm font-bold tracking-wide text-[#D4AF37]">
              {t('CAFÉ DIOUAN', 'مقهى ديوان')}
            </p>
            <p className="text-[11px] text-[#F5EFE6]/60">{t('Administration', 'الإدارة')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-[#F5EFE6]/70 transition hover:bg-white/5 hover:text-[#F5EFE6] lg:hidden"
          aria-label={t('Fermer le menu', 'إغلاق القائمة')}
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
                `group relative flex items-center justify-between overflow-hidden rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'border border-[#D4AF37]/35 bg-gradient-to-r from-[#0D2622] via-[#0D2622]/85 to-[#0D2622]/45 text-[#D4AF37] shadow-[0_4px_16px_-6px_rgba(212,175,55,0.28)]'
                    : 'border border-transparent text-[#F5EFE6]/75 hover:border-white/5 hover:bg-white/[0.06] hover:text-[#F5EFE6]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={`absolute start-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-e-full bg-gradient-to-b from-[#E8CA64] via-[#D4AF37] to-[#B08D24] transition-all duration-200 ${
                      isActive
                        ? 'opacity-100 shadow-[0_0_10px_rgba(212,175,55,0.75)]'
                        : 'opacity-0 group-hover:h-4 group-hover:opacity-40'
                    }`}
                  />
                  <span className="flex items-center gap-3 ps-1">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isActive ? 'text-[#D4AF37]' : 'group-hover:scale-105 group-hover:text-[#D4AF37]/85'
                      }`}
                    />
                    <span>{t(item.labelFr, item.labelAr)}</span>
                  </span>
                  {item.badge && unreadCount > 0 && (
                    <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[11px] font-bold text-[#0B192C] shadow-sm">
                      {unreadCount}
                    </span>
                  )}
                </>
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
          <span>{t('Voir le site client', 'عرض موقع الزبائن')}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <div className="flex items-center justify-between rounded-xl bg-[#0B192C] px-3.5 py-2.5 border border-white/5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#F5EFE6]">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-[11px] text-[#D4AF37]/80">
              {user.role === 'SUPER_ADMIN'
                ? t('Super Admin', 'مدير عام')
                : t('Admin', 'الإدارة')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title={t('Déconnexion', 'تسجيل الخروج')}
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
      <aside className="hidden w-64 shrink-0 border-e border-[#D4AF37]/15 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full border-e border-[#D4AF37]/20">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#D4AF37]/20 bg-[#081322]/85 px-4 shadow-[0_8px_24px_-14px_rgba(0,0,0,0.65)] backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-[#F5EFE6]/80 transition hover:border-[#D4AF37]/35 hover:text-[#D4AF37] lg:hidden"
              aria-label={t('Ouvrir le menu', 'فتح القائمة')}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLang}
              className="pill-transition flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-wider text-[#F5EFE6] hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10"
              aria-label={t('Passer en arabe', 'التبديل إلى الفرنسية')}
              title={t('Passer en arabe', 'التبديل إلى الفرنسية')}
            >
              <span className={lang === 'fr' ? 'text-[#D4AF37]' : 'text-[#F5EFE6]/60'}>
                FR
              </span>
              <span className="text-[#D4AF37]/40">|</span>
              <span className={lang === 'ar' ? 'text-[#D4AF37]' : 'text-[#F5EFE6]/60'}>
                العربية
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={
                soundEnabled
                  ? t('Couper le son des alertes', 'كتم صوت التنبيهات')
                  : t('Activer le son des alertes', 'تفعيل صوت التنبيهات')
              }
              className="pill-transition rounded-xl border border-white/10 bg-white/5 p-2 text-[#F5EFE6]/80 hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 hover:text-[#D4AF37]"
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
                className="pill-transition relative rounded-xl border border-white/10 bg-white/5 p-2 text-[#F5EFE6]/80 hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 hover:text-[#D4AF37]"
                aria-label={t('Notifications', 'الإشعارات')}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-[#0B192C]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute end-0 mt-2 w-80 rounded-2xl border border-[#D4AF37]/25 bg-[#081322] p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                      {t('Alertes commandes', 'تنبيهات الطلبات')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      className="text-xs text-[#F5EFE6]/60 hover:text-[#F5EFE6]"
                    >
                      {t('Fermer', 'إغلاق')}
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#F5EFE6]/55">
                      {t('Aucune alerte récente.', 'لا توجد تنبيهات حديثة.')}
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
