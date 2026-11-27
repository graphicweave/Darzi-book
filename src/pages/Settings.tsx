import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, LogOut, Plus, Pencil, Trash2, X, Upload, UploadCloud, Loader2, CreditCard, Crown, ChevronRight, Download, AlertTriangle, Globe, Search, UserPlus } from 'lucide-react';
import { useI18n, type Lang } from '../i18n/context';
import { useToast } from '../components/Toast';
import { useAuth } from '../auth/context';
import { api } from '../api/client';
import { useGarmentsLoading, useUpiId, saveUpiId, addGarment, updateGarment, deleteGarment, uploadGarmentImage } from '../hooks/useDB';
import { imageUrl } from '../api/client';
import type { ApiGarment } from '../hooks/useDB';
import { useSubscriptionStatus } from '../hooks/useSubscription';
import PageHeader from '../components/PageHeader';
import ConfirmDialog from '../components/ConfirmDialog';
import { ListLoader } from '../components/PageLoader';
import MeasuringTape from '../components/MeasuringTape';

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
              <h1 className="text-2xl font-bold text-slate-900">{t.settings.garments || 'Services'}</h1>
              <p className="text-xs text-slate-400 mt-0.5">{t.settings.myGarmentsDesc || 'The garments you stitch'}</p>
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
        {/* Garments section first on mobile */}
        <GarmentManager />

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

function DataExport() {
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

const GARMENT_CARD_COLORS = [
  { bg: 'bg-green-50', icon: 'text-green-600' },
  { bg: 'bg-teal-50', icon: 'text-teal-600' },
  { bg: 'bg-purple-50', icon: 'text-purple-600' },
  { bg: 'bg-amber-50', icon: 'text-amber-600' },
  { bg: 'bg-blue-50', icon: 'text-blue-600' },
  { bg: 'bg-rose-50', icon: 'text-rose-600' },
];

function GarmentManager() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { data: garments, loading: garmentsLoading } = useGarmentsLoading();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ApiGarment | null>(null);
  const [deleting, setDeleting] = useState<ApiGarment | null>(null);
  const [garmentSearch, setGarmentSearch] = useState('');

  function handleSaved() {
    setShowForm(false);
    setEditing(null);
  }

  async function handleDelete() {
    if (!deleting) return;
    await deleteGarment(deleting.id);
    setDeleting(null);
  }

  const filtered = garments?.filter(g =>
    !garmentSearch.trim() || g.name.toLowerCase().includes(garmentSearch.toLowerCase())
  ) ?? [];

  return (
    <div>
      {/* Search for services — mobile */}
      <div className="md:hidden mb-3">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search services"
            value={garmentSearch}
            onChange={e => setGarmentSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
          />
        </div>
      </div>

      {(showForm || editing) && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-4">
          <GarmentForm
            existing={editing}
            onSaved={handleSaved}
            onCancel={() => { setShowForm(false); setEditing(null); }}
          />
        </div>
      )}

      {garmentsLoading ? (
        <ListLoader count={3} />
      ) : filtered.length > 0 ? (
        <>
          {/* Mobile: 2-column grid with colored cards */}
          <div className="md:hidden grid grid-cols-2 gap-3">
            {filtered.map((g, i) => {
              const color = GARMENT_CARD_COLORS[i % GARMENT_CARD_COLORS.length];
              const fieldsCount = Array.isArray(g.fields) ? g.fields.length : 0;
              return (
                <button
                  key={g.id}
                  onClick={() => { setShowForm(false); setEditing(g); }}
                  className="bg-white rounded-2xl border border-slate-100 p-3 text-left active:bg-slate-50 transition-colors"
                >
                  <div className={`w-full aspect-[4/3] ${color.bg} rounded-xl flex items-center justify-center mb-2.5 overflow-hidden`}>
                    {g.imageUrl ? (
                      <img src={imageUrl(g.imageUrl)!} alt={g.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className={`text-3xl ${color.icon}`}>👕</span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{g.name}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {fieldsCount} measurement fields
                  </p>
                </button>
              );
            })}
          </div>

          {/* Desktop: list view */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">{t.settings.myGarments}</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{t.settings.myGarmentsDesc}</p>
              </div>
              <button
                onClick={() => { setEditing(null); setShowForm(true); }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-semibold active:bg-primary-700 md:hover:bg-primary-700 transition-colors"
              >
                <Plus size={14} /> {t.common.add}
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {filtered.map(g => (
                <div key={g.id} className="px-4 py-3 flex items-center gap-3">
                  <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {g.imageUrl ? (
                      <img src={imageUrl(g.imageUrl)!} alt={g.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-slate-400 text-lg">🧵</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-800">{g.name}</div>
                    {Array.isArray(g.fields) && g.fields.length > 0 && (
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {t.settings.fieldsCount.replace('{count}', String(g.fields.length))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => { setShowForm(false); setEditing(g); }}
                      className="p-2 rounded-lg hover:bg-slate-100 active:bg-slate-200 transition-colors"
                      title={t.common.edit}
                    >
                      <Pencil size={14} className="text-slate-400" />
                    </button>
                    <button
                      onClick={() => setDeleting(g)}
                      className="p-2 rounded-lg hover:bg-rose-50 active:bg-rose-100 transition-colors"
                      title={t.common.delete}
                    >
                      <Trash2 size={14} className="text-rose-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : garments && garments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-8 text-center">
          <span className="text-3xl">🧵</span>
          <p className="text-sm text-slate-500 mt-2 font-medium">{t.settings.noGarments}</p>
          <p className="text-xs text-slate-400 mt-1">{t.settings.noGarmentsDesc}</p>
        </div>
      ) : null}

      {/* Mobile: floating add button */}
      <div className="md:hidden fixed bottom-20 left-0 right-0 px-5 z-30">
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary-600 text-white rounded-2xl active:bg-primary-700 transition-colors font-semibold text-sm shadow-lg shadow-primary-600/25"
        >
          <Plus size={18} />
          Add service
        </button>
      </div>

      <ConfirmDialog
        open={!!deleting}
        title={t.settings.deleteGarmentTitle}
        message={t.settings.deleteGarmentMessage.replace('{name}', deleting?.name ?? '')}
        confirmLabel={t.common.delete}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function initFields(existing: ApiGarment | null): string[] {
  if (!existing?.fields) return [''];
  let raw: any = existing.fields;
  if (typeof raw === 'string') try { raw = JSON.parse(raw); } catch { raw = []; }
  if (!Array.isArray(raw) || raw.length === 0) return [''];
  return raw.map((f: any) => typeof f === 'string' ? f : f.label ?? f.key ?? '');
}

function GarmentForm({ existing, onSaved, onCancel }: {
  existing: ApiGarment | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(existing?.name ?? '');
  const [imgPath, setImgPath] = useState(existing?.imageUrl ?? '');
  const [fields, setFields] = useState<string[]>(() => initFields(existing));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const path = await uploadGarmentImage(file);
      setImgPath(path);
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  }

  function updateField(i: number, val: string) {
    setFields(fields.map((f, j) => j === i ? val : f));
  }

  function removeField(i: number) {
    if (fields.length <= 1) return;
    setFields(fields.filter((_, j) => j !== i));
  }

  function addField() {
    setFields([...fields, '']);
  }

  function buildFieldsPayload(): { key: string; label: string }[] {
    return fields
      .map(f => f.trim())
      .filter(Boolean)
      .map(label => ({
        key: label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
        label,
      }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);

    const fieldsPayload = buildFieldsPayload();
    try {
      if (existing) {
        await updateGarment(existing.id, { name: name.trim(), imageUrl: imgPath || undefined, fields: fieldsPayload });
      } else {
        await addGarment({ name: name.trim(), imageUrl: imgPath || undefined, fields: fieldsPayload });
      }
      onSaved();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  const previewSrc = imageUrl(imgPath);
  const hasNoFields = fields.every(f => !f.trim());

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-slate-50 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-slate-700">
          {existing ? t.settings.editGarment : t.settings.newGarment}
        </h4>
        <button type="button" onClick={onCancel} className="p-1 text-slate-400 active:text-slate-600" title={t.common.cancel}>
          <X size={18} />
        </button>
      </div>

      <div>
        <label className="text-xs font-medium text-slate-600 mb-1 block">{t.settings.garmentName} *</label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. Phiran, Sherwani, Kurta..."
          className="w-full px-3 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-slate-600 mb-1.5 block">
          {t.settings.imageLabel} <span className="text-slate-400">{t.settings.imageOptional}</span>
        </label>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleImagePick} className="hidden" />

        {previewSrc ? (
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
              <img src={previewSrc} alt="preview" className="w-full h-full object-cover" />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 active:bg-slate-50 transition-colors"
              >
                {t.settings.changeImage}
              </button>
              <button
                type="button"
                onClick={() => setImgPath('')}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-rose-500 active:bg-rose-50 transition-colors"
              >
                {t.settings.removeImage}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="w-full flex items-center justify-center gap-2 py-4 bg-white border-2 border-dashed border-slate-200 rounded-xl text-sm text-slate-500 active:bg-slate-50 transition-colors disabled:opacity-50"
          >
            {uploading ? (
              <><Loader2 size={16} className="animate-spin" /> {t.settings.uploading}</>
            ) : (
              <><Upload size={16} /> {t.settings.uploadImage}</>
            )}
          </button>
        )}
      </div>

      <div>
        <label className="text-xs font-medium text-slate-600 mb-1 block">{t.settings.measurementFields} <span className="text-rose-500">*</span></label>
        <p className="text-[11px] text-primary-500 mb-2">{t.settings.measurementFieldsHint}</p>
        <div className="space-y-2">
          {fields.map((field, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={field}
                onChange={e => updateField(i, e.target.value)}
                placeholder={`${t.settings.fieldName} (e.g. Chest, Length)`}
                className="flex-1 px-3 py-2 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => removeField(i)}
                className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors flex-shrink-0"
              >
                <X size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addField}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg active:bg-slate-200 transition-colors"
          >
            <Plus size={14} /> {t.settings.addMeasurementField}
          </button>
          {hasNoFields && (
            <p className="text-[11px] text-rose-500 font-medium">{t.settings.measurementFieldsRequired}</p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving || uploading || !name.trim() || hasNoFields}
        className="w-full py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors disabled:opacity-50"
      >
        {saving ? '...' : existing ? t.common.saveChanges : t.settings.addGarment}
      </button>
    </form>
  );
}
