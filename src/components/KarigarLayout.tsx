import { Outlet } from 'react-router-dom';
import { Scissors, LogOut } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { useAuth } from '../auth/context';
import LangDropdown from './LangDropdown';

export default function KarigarLayout() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();

  return (
    <div className="min-h-dvh flex flex-col bg-white md:bg-slate-50">
      {/* Header */}
      <div className="bg-violet-600 text-white px-4 py-3 flex items-center justify-between" dir="ltr">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-violet-500 rounded-lg flex items-center justify-center">
            <Scissors size={18} />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight">{t.app.name}</h1>
            <p className="text-[10px] text-violet-200 leading-tight">
              {user?.name} · {t.studio.karigar}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LangDropdown lang={lang} setLang={setLang} />
          <button
            onClick={logout}
            className="p-2 rounded-lg bg-violet-500/50 active:bg-violet-500 transition-colors"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1">
        <div className="max-w-2xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
