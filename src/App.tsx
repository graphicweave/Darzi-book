import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { useAuth } from './auth/context';
import { setSubscriptionExpiredHandler } from './api/client';
import { useSubscriptionStatus } from './hooks/useSubscription';
import { useKarigarStudioInfo } from './hooks/useDB';
import { useI18n } from './i18n/context';
import LanguagePicker from './pages/LanguagePicker';
import Layout from './components/Layout';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Subscription from './pages/Subscription';
import CustomerLayout from './components/CustomerLayout';
import CustomerDashboard from './pages/CustomerDashboard';
import CustomerTailorDetail from './pages/CustomerTailorDetail';
import CustomerSettings from './pages/CustomerSettings';
import CustomerTailors from './pages/CustomerTailors';
import Customers from './pages/Customers';
import CustomerForm from './pages/CustomerForm';
import CustomerDetail from './pages/CustomerDetail';
import MeasurementForm from './pages/MeasurementForm';
import Orders from './pages/Orders';
import OrderForm from './pages/OrderForm';
import OrderDetail from './pages/OrderDetail';
import Services from './pages/Services';
import ServiceForm from './pages/ServiceForm';
import Settings from './pages/Settings';
import MyTeam from './pages/MyTeam';
import KarigarDetailOwner from './pages/KarigarDetailOwner';
import KarigarDashboard from './pages/KarigarDashboard';
import KarigarOrderDetail from './pages/KarigarOrderDetail';
import KarigarCustomerDetail from './pages/KarigarCustomerDetail';
import KarigarLayout from './components/KarigarLayout';
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './components/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminTailors from './pages/admin/AdminTailors';
import AdminGarments from './pages/admin/AdminGarments';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminOrders from './pages/admin/AdminOrders';
import AdminSubscriptions from './pages/admin/AdminSubscriptions';
import AdminMeasurements from './pages/admin/AdminMeasurements';
import AdminAnnouncements from './pages/admin/AdminAnnouncements';
import AdminPlans from './pages/admin/AdminPlans';
import AdminOfferPlans from './pages/admin/AdminOfferPlans';
import AdminSettings from './pages/admin/AdminSettings';
import AdminUserAnalytics from './pages/admin/AdminUserAnalytics';
import AdminContactMessages from './pages/admin/AdminContactMessages';
import AdminResetPassword from './pages/admin/AdminResetPassword';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Refund from './pages/Refund';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';
import AnnouncementBanner from './components/AnnouncementBanner';
import OfferModal from './components/OfferModal';
import PaymentPage from './pages/PaymentPage';

function AdminGuard() {
  const token = localStorage.getItem('darzibook-admin-token');
  if (!token) {
    return <NotFound />;
  }
  return <Outlet />;
}

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.key]);
  return null;
}

function BackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let listener: { remove: () => void } | null = null;

    import('@capacitor/app').then(({ App }) => {
      App.addListener('backButton', ({ canGoBack }) => {
        const isRoot = location.pathname === '/' || location.pathname === '/auth';
        if (canGoBack && !isRoot) {
          navigate(-1);
        } else {
          App.exitApp();
        }
      }).then(l => { listener = l; });
    });

    return () => { listener?.remove(); };
  }, [navigate, location.pathname]);

  return null;
}

function hasLangChosen() {
  try {
    if (localStorage.getItem('darzibook-lang-picked')) return true;
    if (localStorage.getItem('darzibook-lang')) {
      localStorage.setItem('darzibook-lang-picked', '1');
      return true;
    }
    return false;
  } catch { return false; }
}

function isNativeApp() {
  return Capacitor.isNativePlatform();
}

function AppRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [langChosen, setLangChosen] = useState(hasLangChosen);

  if (location.pathname === '/pay') {
    return <Routes><Route path="/pay" element={<PaymentPage />} /></Routes>;
  }

  if (location.pathname.startsWith('/admin')) {
    return (
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/reset-password" element={<AdminResetPassword />} />
        <Route path="/admin" element={<AdminGuard />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="tailors" element={<AdminTailors />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="subscriptions" element={<AdminSubscriptions />} />
            <Route path="measurements" element={<AdminMeasurements />} />
            <Route path="garments" element={<AdminGarments />} />
            <Route path="announcements" element={<AdminAnnouncements />} />
            <Route path="plans" element={<AdminPlans />} />
            <Route path="offers" element={<AdminOfferPlans />} />
            <Route path="messages" element={<AdminContactMessages />} />
            <Route path="analytics" element={<AdminUserAnalytics />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    );
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-white">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user && !langChosen) {
    return <LanguagePicker onDone={() => setLangChosen(true)} />;
  }

  if (!user) {
    const native = isNativeApp();
    return (
      <>
        <AnnouncementBanner />
        <OfferModal />
        <Routes>
          <Route path="/" element={native ? <Auth /> : <Home />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/refund" element={<Refund />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </>
    );
  }

  if (user.role === 'CUSTOMER') {
    return (
      <>
      <AnnouncementBanner />
      <OfferModal />
      <Routes>
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<CustomerDashboard />} />
          <Route path="/tailors" element={<CustomerTailors />} />
          <Route path="/tailor/:tailorId" element={<CustomerTailorDetail />} />
          <Route path="/settings" element={<CustomerSettings />} />
        </Route>
        <Route path="/home" element={<Home />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/refund" element={<Refund />} />
        <Route path="/auth" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </>
    );
  }

  if (user.studioRole === 'KARIGAR') {
    return (
      <>
      <AnnouncementBanner />
      <OfferModal />
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/refund" element={<Refund />} />
        <Route element={<KarigarLayout />}>
          <Route element={<KarigarSubscriptionGate />}>
            <Route path="/" element={<KarigarDashboard />} />
            <Route path="/orders/:id" element={<KarigarOrderDetail />} />
            <Route path="/customers/:id" element={<KarigarCustomerDetail />} />
          </Route>
        </Route>
        <Route path="/auth" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </>
    );
  }

  return (
    <>
    <AnnouncementBanner />
    <OfferModal />
    <Routes>
      <Route path="/home" element={<Home />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/refund" element={<Refund />} />
      <Route path="/subscription" element={<Subscription />} />
      <Route element={<Layout />}>
        <Route element={<SubscriptionGate />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/new" element={<CustomerForm />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />
          <Route path="/customers/:id/edit" element={<CustomerForm />} />
          <Route path="/customers/:customerId/measurements/new" element={<MeasurementForm />} />
          <Route path="/customers/:customerId/measurements/:measurementId" element={<MeasurementForm />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/new" element={<OrderForm />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/new" element={<ServiceForm />} />
          <Route path="/services/:id/edit" element={<ServiceForm />} />
          <Route path="/team" element={<MyTeam />} />
          <Route path="/team/:userId" element={<KarigarDetailOwner />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="/auth" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}

function SubscriptionGate() {
  const navigate = useNavigate();
  const { data: sub, loading } = useSubscriptionStatus();

  useEffect(() => {
    setSubscriptionExpiredHandler(() => navigate('/subscription', { replace: true }));
    return () => setSubscriptionExpiredHandler(() => {});
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (sub && !sub.hasAccess) {
    return <Navigate to="/subscription" replace />;
  }

  return <Outlet />;
}

function KarigarSubscriptionGate() {
  const { data, loading } = useKarigarStudioInfo();
  const { logout } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (data && !data.ownerHasAccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">{t.studio.ownerSubExpired}</h2>
        <p className="text-sm text-slate-500 mb-6 max-w-xs">{t.studio.ownerSubExpiredDesc}</p>
        <button
          onClick={logout}
          className="text-sm text-slate-400 active:text-slate-600 py-2"
        >
          Logout
        </button>
      </div>
    );
  }

  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <BackButtonHandler />
      <AppRoutes />
    </BrowserRouter>
  );
}
