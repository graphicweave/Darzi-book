import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Users, ClipboardList, Settings, Scissors, UsersRound, Shirt } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { useAuth } from '../auth/context';

export default function Layout() {
  return (
    <>
      {/* Mobile layout */}
      <div className="md:hidden min-h-dvh flex flex-col bg-white">
        <main className="flex-1 pb-20">
          <Outlet />
        </main>
        <MobileBottomNav />
      </div>

      {/* Desktop layout */}
      <div className="hidden md:flex min-h-dvh flex-col bg-slate-50">
        <DesktopHeader />
        <div className="flex flex-1">
          <DesktopSidebar />
          <main className="flex-1 p-6 lg:p-8">
            <div className="max-w-5xl mx-auto">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

// ─── Mobile ────────────────────────────────────────────────────

function useTabs() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isStudioOwner = user?.businessType === 'STUDIO' && user?.studioRole === 'OWNER';

  const tabs = [
    { path: '/', icon: Home, label: t.nav.home },
    { path: '/customers', icon: Users, label: t.nav.customers },
    { path: '/orders', icon: ClipboardList, label: t.nav.orders },
    { path: '/services', icon: Shirt, label: t.nav.services || 'Services' },
    ...(isStudioOwner ? [{ path: '/team', icon: UsersRound, label: t.studio.myTeam }] : []),
    { path: '/settings', icon: Settings, label: t.nav.settings },
  ];
  return tabs;
}

function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const tabs = useTabs();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 px-5 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-around max-w-md mx-auto bg-white rounded-full shadow-[0_2px_20px_rgba(0,0,0,0.1)] border border-slate-100/80 px-3 py-1">
        {tabs.map(tab => {
          const active = isActive(tab.path, location.pathname);
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center py-2 px-3 min-w-[48px] transition-colors ${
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

// ─── Desktop ────────────────────────────────────────────────────

function DesktopHeader() {
  const { t } = useI18n();

  return (
    <header className="bg-primary-600 text-white px-6 py-3 flex items-center shadow-sm z-50" dir="ltr">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-primary-500 rounded-lg flex items-center justify-center">
          <Scissors size={20} />
        </div>
        <div>
          <h1 className="text-lg font-bold leading-tight">{t.app.name}</h1>
          <p className="text-[11px] text-primary-200 leading-tight">{t.app.tagline}</p>
        </div>
      </div>
    </header>
  );
}

function DesktopSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const tabs = useTabs();

  return (
    <aside className="w-56 lg:w-64 bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
      <nav className="flex-1 py-4 px-3 space-y-1">
        {tabs.map(tab => {
          const active = isActive(tab.path, location.pathname);
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-primary-50 text-primary-700 font-semibold'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              <tab.icon size={20} strokeWidth={active ? 2.5 : 1.5} />
              {tab.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function isActive(path: string, pathname: string) {
  if (path === '/') return pathname === '/';
  return pathname.startsWith(path);
}
