import { useState, useEffect } from 'react';
import { Megaphone, Plus, Pencil, Trash2, X, Loader2 } from 'lucide-react';
import { adminApi } from '../../api/adminClient';

interface Announcement {
  id: number;
  title: string;
  message: string;
  type: string;
  active: boolean;
  startsAt: string;
  expiresAt: string | null;
  createdAt: string;
}

const TYPES = ['info', 'warning', 'promo'] as const;

const TYPE_COLORS: Record<string, string> = {
  info: 'bg-blue-100 text-blue-700',
  warning: 'bg-amber-100 text-amber-700',
  promo: 'bg-purple-100 text-purple-700',
};

const emptyForm = {
  title: '',
  message: '',
  type: 'info',
  active: true,
  startsAt: '',
  expiresAt: '',
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function toLocal(iso: string) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function AdminAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  async function load() {
    try {
      const res = await adminApi('/api/admin/announcements');
      const data = res?.data ?? res;
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setError('Failed to load announcements');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setEditId(null);
    setForm({ ...emptyForm, startsAt: toLocal(new Date().toISOString()) });
    setShowForm(true);
    setError('');
  }

  function openEdit(a: Announcement) {
    setEditId(a.id);
    setForm({
      title: a.title,
      message: a.message,
      type: a.type,
      active: a.active,
      startsAt: toLocal(a.startsAt),
      expiresAt: a.expiresAt ? toLocal(a.expiresAt) : '',
    });
    setShowForm(true);
    setError('');
  }

  function closeForm() {
    setShowForm(false);
    setEditId(null);
    setForm(emptyForm);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!form.title.trim() || !form.message.trim() || !form.startsAt) {
      setError('Title, message, and start date are required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
        active: form.active,
        startsAt: new Date(form.startsAt).toISOString(),
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      };
      if (editId) {
        await adminApi(`/api/admin/announcements/${editId}`, { method: 'PUT', body: JSON.stringify(body) });
        setSuccess('Announcement updated successfully');
      } else {
        await adminApi('/api/admin/announcements', { method: 'POST', body: JSON.stringify(body) });
        setSuccess('Announcement created successfully');
      }
      closeForm();
      await load();
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Failed to save announcement');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setSaving(true);
    try {
      await adminApi(`/api/admin/announcements/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      setSuccess('Announcement deleted');
      await load();
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Failed to delete announcement');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-primary-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Announcements</h1>
        {!showForm && (
          <button onClick={openNew} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 active:bg-primary-800 transition-colors">
            <Plus size={16} /> Add
          </button>
        )}
      </div>

      {success && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{success}</div>}
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-700">{editId ? 'Edit' : 'New'} Announcement</h2>
            <button type="button" onClick={closeForm} className="p-1 text-slate-400 hover:text-slate-600"><X size={18} /></button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Title</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Message</label>
            <textarea rows={3} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Type</label>
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
                {TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                <span className="text-sm font-medium text-slate-600">Active</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Starts At</label>
              <input type="datetime-local" value={form.startsAt} onChange={e => setForm(f => ({ ...f, startsAt: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Expires At <span className="text-slate-400">(optional)</span></label>
              <input type="datetime-local" value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={closeForm} className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50">
              {saving && <Loader2 size={14} className="animate-spin" />}
              {editId ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between">
          <span className="text-sm text-red-700">Delete this announcement?</span>
          <div className="flex gap-2">
            <button onClick={() => setDeleteId(null)} className="px-3 py-1.5 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-white">Cancel</button>
            <button onClick={handleDelete} disabled={saving} className="px-3 py-1.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50">Delete</button>
          </div>
        </div>
      )}

      {/* List */}
      {items.length === 0 ? (
        <div className="text-center py-16 text-slate-500">No announcements yet</div>
      ) : (
        <div className="space-y-3">
          {items.map(a => (
            <div key={a.id} className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Megaphone size={16} className="text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-800 truncate">{a.title}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${TYPE_COLORS[a.type] || TYPE_COLORS.info}`}>{a.type}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${a.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {a.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{a.message}</p>
                  <div className="text-xs text-slate-400 mt-1.5">
                    {fmtDate(a.startsAt)}{a.expiresAt ? ` — ${fmtDate(a.expiresAt)}` : ' — No expiry'}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => openEdit(a)} className="p-2 text-slate-400 hover:text-primary-600 rounded-lg hover:bg-slate-50"><Pencil size={15} /></button>
                  <button onClick={() => setDeleteId(a.id)} className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-50"><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
