import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Crown, ChevronRight, Globe, Scissors, MessageCircle, HelpCircle, FileText } from 'lucide-react';
import { useI18n, type Lang } from '../i18n/context';
import { useToast } from '../components/Toast';
import { useAuth } from '../auth/context';
import { useUpiId, saveUpiId } from '../hooks/useDB';
import { useSubscriptionStatus } from '../hooks/useSubscription';
import { Capacitor } from '@capacitor/core';
import ConfirmDialog from '../components/ConfirmDialog';
import MeasuringTape from '../components/MeasuringTape';

const LANGUAGES: { value: Lang; native: string }[] = [
  { value: 'en', native: 'English' },
  { value: 'hi', native: 'हिन्दी' },
  { value: 'ur', native: 'اردو' },
];

const BASE_URL = 'https://mydarzibook.vercel.app';

function openExternal(url: string) {
  if (Capacitor.isNativePlatform()) {
    import('@capacitor/browser').then(({ Browser }) => Browser.open({ url }));
  } else {
    window.open(url, '_blank', 'noopener');
  }
}

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const { data: sub } = useSubscriptionStatus();

  const subLabel = sub?.subscription?.status === 'ACTIVE'
    ? (sub.subscription.plan === 'MONTHLY' ? t.subscription.monthly : t.subscription.yearly)
    : sub?.trial.expired
      ? t.subscription.trialExpired
      : sub
        ? `${t.subscription.trialDaysLeft.replace('{days}', String(sub.trial.daysLeft))}`
        : '';

  const subBadge = sub?.subscription?.status === 'ACTIVE'
    ? null
    : sub?.trial.expired
      ? null
      : t.subscription.freeTrial;

  const currentLangLabel = LANGUAGES.find(l => l.value === lang)?.native ?? 'English';

  return (
    <div className="pb-20 md:pb-0">
      {/* Mobile header */}
      <div className="relative md:hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
        <MeasuringTape />
        <div className="relative z-10 px-5 pt-6 pb-2">
          <h1 className="text-2xl font-bold text-slate-900">{t.settings.profile}</h1>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden md:block">
        <div className="px-0 h-16 flex items-center">
          <h1 className="text-xl font-bold text-slate-900">{t.settings.title}</h1>
        </div>
      </div>

      <div className="px-5 md:px-0 py-4 space-y-6 md:max-w-3xl">
        {/* Profile card */}
        {user && (
          <div className="bg-primary-50/60 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-200 rounded-full flex items-center justify-center">
                <span className="text-primary-800 font-bold text-lg">{user.name.charAt(0).toUpperCase()}</span>
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">{user.name}</div>
                <div className="text-xs text-slate-500">+91 {user.phone}{user.shopName ? ` · ${user.shopName}` : ''}</div>
              </div>
            </div>
            <button
              onClick={() => setShowLogout(true)}
              className="flex items-center gap-1 text-rose-500 text-xs font-semibold"
            >
              → {t.auth.logout}
            </button>
          </div>
        )}

        {/* Settings section */}
        <div>
          <h2 className="text-sm font-semibold text-slate-400 mb-3 px-1">{t.settings.title}</h2>
          <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
            {/* Language */}
            <button
              onClick={() => setShowLangPicker(!showLangPicker)}
              className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 transition-colors text-left"
            >
              <Globe size={18} className="text-slate-500" />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-800">{t.settings.language}</span>
              </div>
              <span className="text-xs text-slate-400 mr-1">{currentLangLabel}</span>
              <ChevronRight size={16} className="text-slate-300" />
            </button>

            {showLangPicker && (
              <div className="px-4 py-3 flex gap-2">
                {LANGUAGES.map(l => (
                  <button
                    key={l.value}
                    onClick={() => { setLang(l.value); setShowLangPicker(false); }}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      lang === l.value
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-100 text-slate-600 active:bg-slate-200'
                    }`}
                  >
                    {l.native}
                  </button>
                ))}
              </div>
            )}

            {/* Subscription */}
            <button
              onClick={() => navigate('/subscription')}
              className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 transition-colors text-left"
            >
              <Crown size={18} className="text-slate-500" />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-800">{t.subscription.manageSub}</span>
                {subLabel && <p className="text-xs text-slate-400 mt-0.5">{subLabel}</p>}
              </div>
              {subBadge && (
                <span className="text-[11px] font-semibold text-primary-700 bg-primary-50 px-2.5 py-1 rounded-full">{subBadge}</span>
              )}
              <ChevronRight size={16} className="text-slate-300" />
            </button>

            {/* UPI Payment */}
            <UpiRow />

            {/* About Darzi */}
            <button
              onClick={() => openExternal(`${BASE_URL}/home#about`)}
              className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 transition-colors text-left"
            >
              <Scissors size={18} className="text-slate-500" />
              <span className="flex-1 text-sm font-medium text-slate-800">{t.settings.aboutDarzi}</span>
              <ChevronRight size={16} className="text-slate-300" />
            </button>

            {/* Contact Us */}
            <button
              onClick={() => openExternal(`${BASE_URL}/home#contact`)}
              className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 transition-colors text-left"
            >
              <MessageCircle size={18} className="text-slate-500" />
              <span className="flex-1 text-sm font-medium text-slate-800">{t.settings.contactUs}</span>
              <ChevronRight size={16} className="text-slate-300" />
            </button>

            {/* FAQ */}
            <button
              onClick={() => openExternal(`${BASE_URL}/home#faq`)}
              className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 transition-colors text-left"
            >
              <HelpCircle size={18} className="text-slate-500" />
              <span className="flex-1 text-sm font-medium text-slate-800">{t.settings.faq}</span>
              <ChevronRight size={16} className="text-slate-300" />
            </button>

            {/* Legal & Policies */}
            <button
              onClick={() => openExternal(`${BASE_URL}/terms`)}
              className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 transition-colors text-left rounded-b-2xl"
            >
              <FileText size={18} className="text-slate-500" />
              <span className="flex-1 text-sm font-medium text-slate-800">{t.settings.legalPolicies}</span>
              <ChevronRight size={16} className="text-slate-300" />
            </button>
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

function UpiRow() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { data: upiData, loading } = useUpiId();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  function startEdit() {
    setValue(upiData?.upiId ?? '');
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const trimmed = value.trim() || null;
      await saveUpiId(trimmed);
      toast(trimmed ? t.settings.upiSaved : t.settings.upiRemoved);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="px-4 py-3 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <CreditCard size={18} className="text-slate-500" />
          <span className="text-sm font-medium text-slate-800">{t.settings.upiId}</span>
        </div>
        <input
          type="text"
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder={t.settings.upiPlaceholder}
          className="w-full px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          autoFocus
        />
        <div className="flex gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors disabled:opacity-50"
          >
            {saving ? '...' : t.common.save}
          </button>
          <button
            onClick={() => setEditing(false)}
            className="px-4 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-sm font-medium active:bg-slate-200 transition-colors"
          >
            {t.common.cancel}
          </button>
        </div>
        {upiData?.upiId && (
          <button
            onClick={async () => { setSaving(true); await saveUpiId(null); toast(t.settings.upiRemoved); setEditing(false); setSaving(false); }}
            className="w-full py-2 text-rose-500 text-xs font-medium active:text-rose-700 transition-colors"
          >
            {t.settings.removeUpi}
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={startEdit}
      className="w-full flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 transition-colors text-left"
    >
      <CreditCard size={18} className="text-slate-500" />
      <div className="flex-1 min-w-0">
        <span className="text-sm font-medium text-slate-800">{t.settings.upiId}</span>
        {!loading && upiData?.upiId && (
          <p className="text-xs text-slate-400 mt-0.5">{upiData.upiId}</p>
        )}
      </div>
      <ChevronRight size={16} className="text-slate-300" />
    </button>
  );
}

export function DataExport() {
  return null;
}
