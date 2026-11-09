import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Loader2, Filter, CreditCard, Calendar } from 'lucide-react';
import { adminApi } from '../../api/adminClient';
import type { StatsPeriod } from '../../hooks/useDB';
import ScrollPills from '../../components/ScrollPills';

interface Subscription {
  id: number;
  plan: string;
  status: string;
  amount: number;
  startsAt: string;
  expiresAt: string;
  createdAt: string;
  user: { id: number; name: string; phone: string; shopName: string | null };
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-700',
  EXPIRED: 'bg-slate-100 text-slate-600',
  PENDING: 'bg-amber-100 text-amber-700',
  CANCELLED: 'bg-red-100 text-red-600',
};

const PLAN_COLORS: Record<string, string> = {
  MONTHLY: 'bg-blue-100 text-blue-700',
  YEARLY: 'bg-indigo-100 text-indigo-700',
};

const PERIOD_OPTIONS: { key: StatsPeriod; label: string }[] = [
  { key: 'all', label: 'All Time' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
];

export default function AdminSubscriptions() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [period, setPeriod] = useState<StatsPeriod>('all');
  const [data, setData] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const pageRef = useRef(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const fetchData = useCallback((page: number, append = false) => {
    if (!append) setLoading(true);
    else setLoadingMore(true);

    const params = new URLSearchParams({ page: String(page) });
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    if (planFilter) params.set('plan', planFilter);
    if (period !== 'all') params.set('period', period);

    adminApi(`/api/admin/subscriptions?${params}`)
      .then(res => {
        setData(prev => append ? [...prev, ...res.data] : res.data);
        setTotal(res.total);
        setHasMore(res.hasMore);
      })
      .catch(() => {})
      .finally(() => { setLoading(false); setLoadingMore(false); });
  }, [search, statusFilter, planFilter, period]);

  useEffect(() => {
    pageRef.current = 1;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchData(1), 300);
    return () => clearTimeout(debounceRef.current);
  }, [fetchData]);

  function loadMore() {
    if (loadingMore || !hasMore) return;
    const next = pageRef.current + 1;
    pageRef.current = next;
    fetchData(next, true);
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="shrink-0">
          <h1 className="text-2xl font-bold text-slate-800">Subscriptions</h1>
          {!loading && <p className="text-sm text-slate-500">{total} total</p>}
        </div>
        <ScrollPills options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tailor name or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="EXPIRED">Expired</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select
            value={planFilter}
            onChange={e => setPlanFilter(e.target.value)}
            className="px-3 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Plans</option>
            <option value="MONTHLY">Monthly</option>
            <option value="YEARLY">Yearly</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          {search || statusFilter || planFilter ? 'No subscriptions match your filters' : 'No subscriptions yet'}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Tailor</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Phone</th>
                  <th className="text-center px-4 py-3 text-slate-600 font-semibold">Plan</th>
                  <th className="text-center px-4 py-3 text-slate-600 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Amount</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Started</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Expires</th>
                </tr>
              </thead>
              <tbody>
                {data.map(s => (
                  <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{s.user.name}</div>
                      {s.user.shopName && <div className="text-xs text-slate-400">{s.user.shopName}</div>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.user.phone}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${PLAN_COLORS[s.plan] || 'bg-slate-100 text-slate-600'}`}>
                        {s.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[s.status] || 'bg-slate-100 text-slate-600'}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-600">₹{(s.amount / 100).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{formatDate(s.startsAt)}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{formatDate(s.expiresAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-2">
            {data.map(s => (
              <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-semibold text-slate-800">{s.user.name}</div>
                    {s.user.shopName && <div className="text-xs text-slate-500">{s.user.shopName}</div>}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[s.status] || ''}`}>
                    {s.status}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mb-3">{s.user.phone}</div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded-full font-semibold ${PLAN_COLORS[s.plan] || ''}`}>{s.plan}</span>
                    <span className="font-bold text-emerald-600">₹{(s.amount / 100).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-400">
                    <Calendar size={12} />
                    <span>{formatDate(s.expiresAt)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center py-2">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-semibold active:bg-slate-50 transition-colors disabled:opacity-50"
              >
                {loadingMore && <Loader2 size={16} className="animate-spin" />}
                Load more
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
