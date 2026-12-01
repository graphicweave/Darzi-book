import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, LogOut, UploadCloud, Loader2, CreditCard, Crown, ChevronRight, Download, AlertTriangle, Globe, Pencil } from 'lucide-react';
import { useI18n, type Lang } from '../i18n/context';
import { useToast } from '../components/Toast';
import { useAuth } from '../auth/context';
import { api } from '../api/client';
import { useUpiId, saveUpiId } from '../hooks/useDB';
import { useSubscriptionStatus } from '../hooks/useSubscription';
import PageHeader from '../components/PageHeader';
import ConfirmDialog from '../components/ConfirmDialog';

const LANGUAGES: { value: Lang; native: string }[] = [
  { value: 'en', native: 'English' },
  { value: 'hi', native: 'हिन्दी' },
  { value: 'ur', native: 'اردو' },
];

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const { data: sub } = useSubscriptionStatus();

  const subLabel = sub?.subscription?.status === 'ACTIVE'
    ? (sub.subscription.plan === 'MONTHLY' ? t.subscription.monthly : t.subscription.yearly)
    : sub?.trial.expired
      ? t.subscription.trialExpired
      : sub
        ? `${t.subscription.freeTrial} · ${sub.trial.daysLeft <= 1 ? t.subscription.trialLastDay : t.subscription.trialDaysLeft.replace('{days}', String(sub.trial.daysLeft))}`
        : '';

  return (
    <div className="pb-20 md:pb-0">
      {/* Mobile header */}
      <div className="md:hidden">
        <div className="px-5 pt-6 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{t.settings.title}</h1>
            </div>
            <button className="w-9 h-9 rounded-full flex items-center justify-center active:bg-slate-100">
              <Info size={20} className="text-slate-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden md:block">
        <PageHeader title={t.settings.title} />
      </div>

      <div className="px-5 md:px-0 py-4 space-y-4 md:max-w-3xl">
        {user && (
          <div className="bg-primary-50 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-200 rounded-full flex items-center justify-center">
                <span className="text-primary-800 font-bold text-base">{user.name.charAt(0).toUpperCase()}</span>
              </div>
              <div>
                <div className="text-sm font-bold text-primary-900">{user.name}</div>
                <div className="text-xs text-primary-600">{user.phone}{user.shopName ? ` · ${user.shopName}` : ''}</div>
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

        {/* Language */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2.5">
            <Globe size={18} className="text-primary-600" />
            <h3 className="text-sm font-bold text-slate-800">{t.settings.language}</h3>
          </div>
          <div className="px-4 py-3 flex gap-2">
            {LANGUAGES.map(l => (
              <button
                key={l.value}
                onClick={() => setLang(l.value)}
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
        </div>

        {/* Subscription */}
        <button
          onClick={() => navigate('/subscription')}
          className="w-full bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 active:bg-slate-50 transition-colors"
        >
          <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Crown size={20} className="text-amber-600" />
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="text-sm font-bold text-slate-800">{t.subscription.manageSub}</div>
            {subLabel && <div className="text-xs text-slate-400 mt-0.5 truncate">{subLabel}</div>}
          </div>
          <ChevronRight size={16} className="text-slate-300 flex-shrink-0" />
        </button>

        <UpiManager />
        {/* <DataExport /> */}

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

export function DataExport() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleExport() {
    setExporting(true);
    try {
      const data = await api.get('/api/tailor/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `darzibook-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast(t.settings.backupDone);
    } catch {
      toast(t.settings.exportFailed, 'error');
    } finally {
      setExporting(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.json')) {
      toast(t.settings.invalidFile, 'error');
      return;
    }
    setPendingFile(file);
    setShowRestoreConfirm(true);
    e.target.value = '';
  }

  async function handleRestore() {
    if (!pendingFile) return;
    setShowRestoreConfirm(false);
    setRestoring(true);
    try {
      const text = await pendingFile.text();
      const data = JSON.parse(text);
      if (!data.version || !Array.isArray(data.customers)) {
        toast(t.settings.invalidFile, 'error');
        return;
      }
      await api.post('/api/tailor/import', data);
      toast(t.settings.restored);
    } catch {
      toast(t.settings.restoreFailed, 'error');
    } finally {
      setRestoring(false);
      setPendingFile(null);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Download size={18} className="text-primary-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">{t.settings.exportBackup}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{t.settings.exportDesc}</p>
          </div>
        </div>
      </div>
      <div className="px-4 py-3 space-y-3">
        {/* Backup recommendation hint */}
        <div className="relative">
          <div className="burning-border-glow" />
          <div className="burning-border flex gap-2.5 rounded-xl px-3 py-3">
            <AlertTriangle size={20} className="text-red-600 shrink-0 mt-0.5 animate-bounce" />
            <p className="text-[13px] text-amber-900 leading-relaxed font-bold">{t.settings.backupHint}</p>
          </div>
        </div>

        <button
          onClick={handleExport}
          disabled={exporting}
          className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors disabled:opacity-50"
        >
          {exporting ? (
            <><Loader2 size={16} className="animate-spin" /> {t.common.loading}</>
          ) : (
            <><Download size={16} /> {t.settings.exportBackup}</>
          )}
        </button>

        {/* Restore section */}
        <div className="border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2 mb-2">
            <UploadCloud size={16} className="text-slate-500" />
            <div>
              <h4 className="text-sm font-bold text-slate-800">{t.settings.restoreBackup}</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">{t.settings.restoreDesc}</p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={restoring}
            className="w-full flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm active:bg-slate-200 transition-colors disabled:opacity-50"
          >
            {restoring ? (
              <><Loader2 size={16} className="animate-spin" /> {t.settings.restoring}</>
            ) : (
              <><UploadCloud size={16} /> {t.settings.restoreBackup}</>
            )}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={showRestoreConfirm}
        title={t.settings.restoreTitle}
        message={t.settings.restoreMessage}
        confirmLabel={t.settings.restoreConfirm}
        danger
        onConfirm={handleRestore}
        onCancel={() => { setShowRestoreConfirm(false); setPendingFile(null); }}
      />
    </div>
  );
}

function UpiManager() {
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

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <CreditCard size={18} className="text-primary-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">{t.settings.upiId}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{t.settings.upiIdDesc}</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-3">
        {loading ? (
          <div className="animate-pulse h-10 bg-slate-100 rounded-xl" />
        ) : editing ? (
          <div className="space-y-3">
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
        ) : (
          <button
            onClick={startEdit}
            className="w-full flex items-center justify-between p-3 bg-slate-50 rounded-xl active:bg-slate-100 transition-colors"
          >
            <span className="text-sm text-slate-600">
              {upiData?.upiId || t.settings.upiPlaceholder}
            </span>
            <Pencil size={14} className="text-slate-400" />
          </button>
        )}

      </div>
    </div>
  );
}

