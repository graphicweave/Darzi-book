import { useState } from 'react';
import { LogOut, Info } from 'lucide-react';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import PageHeader from '../components/PageHeader';
import ConfirmDialog from '../components/ConfirmDialog';

export default function CustomerSettings() {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const [showLogout, setShowLogout] = useState(false);

  return (
    <div>
      <PageHeader title={t.settings.title} />

      <div className="px-4 md:px-0 py-4 space-y-3 md:max-w-2xl">
        {/* User info */}
        {user && (
          <div className="bg-primary-50 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-200 rounded-full flex items-center justify-center">
                <span className="text-primary-800 font-bold text-base">{user.name.charAt(0).toUpperCase()}</span>
              </div>
              <div>
                <div className="text-sm font-bold text-primary-900">{user.name}</div>
                <div className="text-xs text-primary-600">{user.phone}</div>
              </div>
            </div>
            <button
              onClick={() => setShowLogout(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-xl text-rose-600 text-xs font-semibold active:bg-rose-50 transition-colors"
            >
              <LogOut size={14} />
              {t.auth.logout}
            </button>
          </div>
        )}

        <div className="bg-primary-50/60 rounded-2xl p-4 flex items-start gap-3">
          <Info size={20} className="text-primary-600 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-primary-800">{t.settings.about}</h3>
            <p className="text-xs text-primary-600 mt-0.5">{t.app.tagline}</p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showLogout}
        title={t.auth.logoutTitle}
        message={t.auth.logoutMessage}
        confirmLabel={t.auth.logoutConfirm}
        danger
        onConfirm={() => logout()}
        onCancel={() => setShowLogout(false)}
      />
    </div>
  );
}
