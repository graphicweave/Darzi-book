import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Shirt, Settings, LogOut, Scissors, CreditCard, ClipboardList, Ruler, Megaphone, Tag, Activity, IndianRupee, MessageCircle } from 'lucide-react';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/tailors', icon: Scissors, label: 'Tailors', end: false },
  { to: '/admin/customers', icon: Users, label: 'Customers', end: false },
  { to: '/admin/orders', icon: ClipboardList, label: 'Orders', end: false },
  { to: '/admin/subscriptions', icon: CreditCard, label: 'Subscriptions', end: false },
  { to: '/admin/measurements', icon: Ruler, label: 'Measurements', end: false },
  { to: '/admin/garments', icon: Shirt, label: 'Garments', end: false },
  { to: '/admin/announcements', icon: Megaphone, label: 'Announce', end: false },
  { to: '/admin/plans', icon: IndianRupee, label: 'Plans', end: false },
  { to: '/admin/offers', icon: Tag, label: 'Offers', end: false },
  { to: '/admin/messages', icon: MessageCircle, label: 'Messages', end: false },
  { to: '/admin/analytics', icon: Activity, label: 'Analytics', end: false },
  { to: '/admin/settings', icon: Settings, label: 'Settings', end: false },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  function logout() {
    const refreshToken = localStorage.getItem('darzibook-admin-refresh-token');
    const accessToken = localStorage.getItem('darzibook-admin-token');
    if (refreshToken) {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';
      fetch(`${API_URL}/api/admin/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    localStorage.removeItem('darzibook-admin-token');
    localStorage.removeItem('darzibook-admin-refresh-token');
    localStorage.removeItem('darzibook-admin');
    navigate('/', { replace: true });
  }

  return (
    <div className="min-h-dvh bg-slate-50 md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 bg-white border-r border-slate-200">
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-slate-200">
          <Scissors size={22} className="text-primary-600" />
          <span className="font-bold text-lg text-slate-900">DarziBook Admin</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-3 pb-4">
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 w-full transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Scissors size={20} className="text-primary-600" />
          <span className="font-bold text-slate-900">DarziBook Admin</span>
        </div>
        <button
          onClick={logout}
          className="p-2 text-slate-400 active:text-slate-600"
        >
          <LogOut size={18} />
        </button>
      </div>

      {/* Main content */}
      <main className="flex-1 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition-colors ${
                isActive ? 'text-primary-700' : 'text-slate-400'
              }`
            }
          >
            <item.icon size={20} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
