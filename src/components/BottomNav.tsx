import { Home, Users, ClipboardList, Scissors, Settings } from 'lucide-react';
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
    { path: '/services', icon: Scissors, label: t.nav.services },
    { path: '/settings', icon: Settings, label: t.nav.settings },
  ];

  function isActive(path: string) {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 px-5 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="flex justify-around items-center max-w-md mx-auto bg-white rounded-full shadow-[0_2px_20px_rgba(0,0,0,0.1)] border border-slate-100/80 px-3 py-1">
        {tabs.map(tab => {
          const active = isActive(tab.path);
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center py-2.5 px-3 min-w-[56px] transition-colors ${
                active ? 'text-primary-600' : 'text-slate-400'
              }`}
            >
              <tab.icon size={22} strokeWidth={active ? 2.5 : 1.5} />
              <span className={`text-[10px] mt-0.5 ${active ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
