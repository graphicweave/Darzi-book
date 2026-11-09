import { useState, useEffect } from 'react';
import { Tag, Plus, Pencil, Trash2, X, Loader2 } from 'lucide-react';
import { adminApi } from '../../api/adminClient';

interface OfferPlan {
  id: number;
  name: string;
  description: string;
  plan: string;
  originalAmount: number;
  offerAmount: number;
  currency: string;
  active: boolean;
  startsAt: string;
  expiresAt: string;
  createdAt: string;
}

const PLAN_OPTIONS = [
  { value: 'MONTHLY', label: 'Solo Monthly (₹149)' },
  { value: 'YEARLY', label: 'Solo Yearly (₹1199)' },
  { value: 'STUDIO_MONTHLY', label: 'Studio Monthly (₹499)' },
  { value: 'STUDIO_YEARLY', label: 'Studio Yearly (₹3999)' },
];

const PLAN_COLORS: Record<string, string> = {
  MONTHLY: 'bg-blue-100 text-blue-700',
  YEARLY: 'bg-cyan-100 text-cyan-700',
  STUDIO_MONTHLY: 'bg-purple-100 text-purple-700',
  STUDIO_YEARLY: 'bg-violet-100 text-violet-700',
};

const emptyForm = {
  name: '',
  description: '',
  plan: 'MONTHLY',
  originalAmount: '',
  offerAmount: '',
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

function paise(rupees: string): number {
  const n = parseFloat(rupees);
  return isNaN(n) ? 0 : Math.round(n * 100);
}

function rupees(p: number): string {
  return (p / 100).toFixed(2);
}

export default function AdminOfferPlans() {
  const [items, setItems] = useState<OfferPlan[]>([]);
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
      const res = await adminApi('/api/admin/offer-plans');
      const data = res?.data ?? res;
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setError('Failed to load offer plans');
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

  function openEdit(o: OfferPlan) {
    setEditId(o.id);
    setForm({
      name: o.name,
      description: o.description,
      plan: o.plan,
      originalAmount: rupees(o.originalAmount),
      offerAmount: rupees(o.offerAmount),
      active: o.active,
      startsAt: toLocal(o.startsAt),
      expiresAt: toLocal(o.expiresAt),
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
    if (!form.name.trim() || !form.startsAt || !form.expiresAt) {
      setError('Name, start date, and end date are required');
      return;
    }
    const origPaise = paise(form.originalAmount);
    const offerPaise = paise(form.offerAmount);
    if (origPaise <= 0 || offerPaise <= 0) {
      setError('Amounts must be greater than 0');
      return;
    }
    if (offerPaise >= origPaise) {
      setError('Offer amount must be less than original amount');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        plan: form.plan,
        originalAmount: origPaise,
        offerAmount: offerPaise,
        active: form.active,
        startsAt: new Date(form.startsAt).toISOString(),
        expiresAt: new Date(form.expiresAt).toISOString(),
      };
      if (editId) {
        await adminApi(`/api/admin/offer-plans/${editId}`, { method: 'PUT', body: JSON.stringify(body) });
        setSuccess('Offer plan updated successfully');
      } else {
        await adminApi('/api/admin/offer-plans', { method: 'POST', body: JSON.stringify(body) });
        setSuccess('Offer plan created successfully');
      }
      closeForm();
      await load();
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Failed to save offer plan');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setSaving(true);
    try {
      await adminApi(`/api/admin/offer-plans/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      setSuccess('Offer plan deleted');
      await load();
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Failed to delete offer plan');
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
        <h1 className="text-2xl font-bold text-slate-800">Offer Plans</h1>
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
            <h2 className="text-lg font-semibold text-slate-700">{editId ? 'Edit' : 'New'} Offer Plan</h2>
            <button type="button" onClick={closeForm} className="p-1 text-slate-400 hover:text-slate-600"><X size={18} /></button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Name</label>
              <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Diwali Special" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Plan</label>
              <select value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
                {PLAN_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Description <span className="text-slate-400">(optional)</span></label>
            <input type="text" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short promo text" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Original Price (₹)</label>
              <input type="number" step="0.01" min="0" value={form.originalAmount} onChange={e => setForm(f => ({ ...f, originalAmount: e.target.value }))} placeholder="149.00" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Offer Price (₹)</label>
              <input type="number" step="0.01" min="0" value={form.offerAmount} onChange={e => setForm(f => ({ ...f, offerAmount: e.target.value }))} placeholder="99.00" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Starts At</label>
              <input type="datetime-local" value={form.startsAt} onChange={e => setForm(f => ({ ...f, startsAt: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Expires At</label>
              <input type="datetime-local" value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
              <span className="text-sm font-medium text-slate-600">Active</span>
            </label>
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
          <span className="text-sm text-red-700">Delete this offer plan?</span>
          <div className="flex gap-2">
            <button onClick={() => setDeleteId(null)} className="px-3 py-1.5 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-white">Cancel</button>
            <button onClick={handleDelete} disabled={saving} className="px-3 py-1.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50">Delete</button>
          </div>
        </div>
      )}

      {/* List */}
      {items.length === 0 ? (
        <div className="text-center py-16 text-slate-500">No offer plans yet</div>
      ) : (
        <div className="space-y-3">
          {items.map(o => {
            const discount = o.originalAmount > 0 ? Math.round((1 - o.offerAmount / o.originalAmount) * 100) : 0;
            return (
              <div key={o.id} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Tag size={16} className="text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800">{o.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${PLAN_COLORS[o.plan] || 'bg-slate-100 text-slate-600'}`}>{o.plan.replace('_', ' ')}</span>
                      {discount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-100 text-green-700">{discount}% OFF</span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${o.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {o.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    {o.description && <p className="text-sm text-slate-600 mt-1">{o.description}</p>}
                    <div className="flex items-center gap-3 mt-1.5 text-sm">
                      <span className="text-slate-400 line-through">₹{(o.originalAmount / 100).toLocaleString('en-IN')}</span>
                      <span className="font-bold text-emerald-700">₹{(o.offerAmount / 100).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {fmtDate(o.startsAt)} — {fmtDate(o.expiresAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => openEdit(o)} className="p-2 text-slate-400 hover:text-primary-600 rounded-lg hover:bg-slate-50"><Pencil size={15} /></button>
                    <button onClick={() => setDeleteId(o.id)} className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-50"><Trash2 size={15} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
