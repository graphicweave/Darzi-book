import { useState, useEffect } from 'react';
import { CreditCard, Pencil, X, Loader2, Check } from 'lucide-react';
import { adminApi } from '../../api/adminClient';
import { useToast } from '../../components/Toast';

interface Plan {
  id: number;
  key: string;
  name: string;
  tier: string;
  duration: string;
  amount: number;
  currency: string;
  features: string[];
  active: boolean;
  updatedAt: string;
}

const TIER_COLORS: Record<string, string> = {
  SOLO: 'bg-blue-100 text-blue-700',
  STUDIO: 'bg-violet-100 text-violet-700',
};

const DURATION_LABELS: Record<string, string> = {
  MONTHLY: 'Monthly',
  YEARLY: 'Yearly',
};

export default function AdminPlans() {
  const { toast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [saving, setSaving] = useState(false);

  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editFeatures, setEditFeatures] = useState('');
  const [editActive, setEditActive] = useState(true);

  async function fetchPlans() {
    try {
      const res = await adminApi('/api/admin/plans');
      setPlans(res.data);
    } catch {
      toast('Failed to load plans');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchPlans(); }, []);

  function startEdit(plan: Plan) {
    setEditing(plan);
    setEditName(plan.name);
    setEditAmount(String(plan.amount / 100));
    setEditFeatures(plan.features.join('\n'));
    setEditActive(plan.active);
  }

  function cancelEdit() {
    setEditing(null);
  }

  async function saveEdit() {
    if (!editing) return;
    const amount = Math.round(parseFloat(editAmount) * 100);
    if (isNaN(amount) || amount < 100) {
      toast('Amount must be at least ₹1');
      return;
    }
    setSaving(true);
    try {
      await adminApi(`/api/admin/plans/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editName.trim(),
          amount,
          features: editFeatures.split('\n').map(f => f.trim()).filter(Boolean),
          active: editActive,
        }),
      });
      toast('Plan updated');
      setEditing(null);
      fetchPlans();
    } catch {
      toast('Failed to update plan');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <CreditCard size={22} className="text-primary-600" />
        <h1 className="text-xl font-bold text-slate-900">Subscription Plans</h1>
      </div>

      <p className="text-sm text-slate-500 mb-6">
        Update plan names, prices, and features. Changes take effect immediately for new subscriptions.
      </p>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-slate-400" />
        </div>
      ) : (
      <div className="grid gap-4">
        {plans.map(plan => (
          <div key={plan.id} className="bg-white rounded-xl border border-slate-200 p-5">
            {editing?.id === plan.id ? (
              /* Edit mode */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${TIER_COLORS[plan.tier] || 'bg-slate-100 text-slate-600'}`}>
                      {plan.tier}
                    </span>
                    <span className="text-xs text-slate-400">{DURATION_LABELS[plan.duration] || plan.duration}</span>
                    <span className="text-xs text-slate-300">({plan.key})</span>
                  </div>
                  <button onClick={cancelEdit} className="p-1.5 text-slate-400 hover:text-slate-600">
                    <X size={18} />
                  </button>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Plan Name</label>
                  <input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Price (₹)</label>
                  <input
                    type="number"
                    value={editAmount}
                    onChange={e => setEditAmount(e.target.value)}
                    min="1"
                    step="1"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Amount in rupees (stored as paise internally)</p>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Features (one per line)</label>
                  <textarea
                    value={editFeatures}
                    onChange={e => setEditFeatures(e.target.value)}
                    rows={5}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editActive}
                      onChange={e => setEditActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:bg-primary-600 transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                  </label>
                  <span className="text-sm text-slate-600">{editActive ? 'Active' : 'Inactive'}</span>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={saveEdit}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 disabled:opacity-60 transition-colors"
                  >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    Save Changes
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="px-4 py-2 bg-slate-100 text-slate-600 text-sm font-semibold rounded-lg hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* View mode */
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${TIER_COLORS[plan.tier] || 'bg-slate-100 text-slate-600'}`}>
                        {plan.tier}
                      </span>
                      <span className="text-xs text-slate-400">{DURATION_LABELS[plan.duration] || plan.duration}</span>
                      {!plan.active && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600">Inactive</span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1">
                      ₹{(plan.amount / 100).toLocaleString('en-IN')}
                      <span className="text-sm font-normal text-slate-400 ml-1">
                        /{plan.duration === 'MONTHLY' ? 'month' : 'year'}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(plan)}
                    className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                  >
                    <Pencil size={16} />
                  </button>
                </div>

                {plan.features.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {plan.features.map((f, i) => (
                      <span key={i} className="text-xs bg-slate-50 text-slate-600 px-2 py-1 rounded-md border border-slate-100">
                        {f}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-[11px] text-slate-300 mt-3">
                  Last updated: {new Date(plan.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
