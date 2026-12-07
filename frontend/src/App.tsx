import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { LanguageProvider } from './context/LanguageContext';
import { SettingsProvider } from './context/SettingsContext';
import ClientLayout from './layouts/ClientLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

import Home from './pages/client/Home';
import Menu from './pages/client/Menu';
import Location from './pages/client/Location';
import Matches from './pages/client/Matches';
import Login from './pages/client/Login';
import Register from './pages/client/Register';
import ForgotPassword from './pages/client/ForgotPassword';
import ResetPassword from './pages/client/ResetPassword';
import Cart from './pages/client/Cart';
import Checkout from './pages/client/Checkout';
import MyOrders from './pages/client/MyOrders';
import OrderDetail from './pages/client/OrderDetail';
import Profile from './pages/client/Profile';

const AdminRoutes = lazy(() => import('./routes/AdminRoutes'));

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#D4AF37] border-t-transparent" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <SettingsProvider>
          <AuthProvider>
            <CartProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: '#0D2622',
                  color: '#F5EFE6',
                  border: '1px solid rgba(212, 175, 55, 0.35)',
                },
              }}
            />
            <Routes>
              <Route element={<ClientLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/menu" element={<Menu />} />
                <Route path="/cafe" element={<Location />} />
                <Route path="/location" element={<Location />} />
                <Route path="/matches" element={<Matches />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/orders" element={<MyOrders />} />
                  <Route path="/orders/:id" element={<OrderDetail />} />
                  <Route path="/profile" element={<Profile />} />
                </Route>
              </Route>

              <Route
                path="/admin/*"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminRoutes />
                  </Suspense>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </CartProvider>
          </AuthProvider>
        </SettingsProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
