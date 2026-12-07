import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { fetchCurrentUser, getStoredToken, type AuthUser } from '../services/adminApi';
import Dashboard from '../pages/admin/Dashboard';
import Orders from '../pages/admin/Orders';
import Products from '../pages/admin/Products';
import Categories from '../pages/admin/Categories';
import Customers from '../pages/admin/Customers';
import Matches from '../pages/admin/Matches';
import Analytics from '../pages/admin/Analytics';
import AiInsights from '../pages/admin/AiInsights';
import Settings from '../pages/admin/Settings';

export default function AdminRoutes() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const [unauthenticated, setUnauthenticated] = useState(() => !getStoredToken());

  useEffect(() => {
    let mounted = true;
    const token = getStoredToken();
    if (!token) {
      return () => {
        mounted = false;
      };
    }

    fetchCurrentUser()
      .then((u) => {
        if (mounted) {
          setUser(u);
        }
      })
      .catch(() => {
        if (mounted) {
          setUnauthenticated(true);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B192C] text-[#F5EFE6]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#D4AF37]/30 border-t-[#D4AF37]" />
          <p className="text-sm text-[#F5EFE6]/70">Vérification des accès administrateur...</p>
        </div>
      </div>
    );
  }

  if (unauthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B192C] px-4 text-[#F5EFE6]">
        <div className="max-w-md rounded-2xl border border-rose-500/30 bg-[#081322] p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/15 text-rose-300">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-[#F5EFE6]">Accès refusé</h1>
          <p className="mt-2 text-sm text-[#F5EFE6]/70">
            Cet espace est réservé aux administrateurs de Café Diouan.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0B192C] transition hover:bg-[#e3be47]"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<AdminLayout user={user} />}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="products" element={<Products />} />
        <Route path="categories" element={<Categories />} />
        <Route path="customers" element={<Customers />} />
        <Route path="matches" element={<Matches />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="ai" element={<AiInsights />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
