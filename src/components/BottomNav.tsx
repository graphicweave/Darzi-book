import { Home, Users, ClipboardList, Settings } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/context';

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();

  const tabs = [
    { path: '/', icon: Home, label: t.nav.home },
    { path: '/customers', icon: Users, label: t.nav.customers },
    { path: '/orders', icon: ClipboardList, label: t.nav.orders },
    { path: '/settings', icon: Settings, label: t.nav.settings },
  ];

  function isActive(path: string) {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-50 pb-[env(safe-area-inset-bottom)]">
      <div className="flex justify-around items-center max-w-lg mx-auto">
        {tabs.map(tab => {
          const active = isActive(tab.path);
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center py-2 px-4 min-w-[64px] transition-colors ${
                active ? 'text-primary-600' : 'text-slate-400'
              }`}
            >
              <tab.icon size={24} strokeWidth={active ? 2.5 : 1.5} />
              <span className={`text-xs mt-0.5 ${active ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
