import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Loader2, Phone, MapPin, ClipboardList, Ruler } from 'lucide-react';
import { adminApi } from '../../api/adminClient';
import type { StatsPeriod } from '../../hooks/useDB';
import ScrollPills from '../../components/ScrollPills';

interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
  createdAt: string;
  tailor: { name: string; shopName: string | null } | null;
  orderCount: number;
  measurementCount: number;
  source?: 'tailor' | 'account';
}

const PERIOD_OPTIONS: { key: StatsPeriod; label: string }[] = [
  { key: 'all', label: 'All Time' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
];

export default function AdminCustomers() {
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<StatsPeriod>('all');
  const [data, setData] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const pageRef = useRef(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fetchData = useCallback((page: number, append = false) => {
    if (!append) setLoading(true);
    else setLoadingMore(true);

    const params = new URLSearchParams({ page: String(page) });
    if (search) params.set('search', search);
    if (period !== 'all') params.set('period', period);

    adminApi(`/api/admin/customers?${params}`)
      .then(res => {
        setData(prev => append ? [...prev, ...res.data] : res.data);
        setTotal(res.total);
        setHasMore(res.hasMore);
      })
      .catch(() => {})
      .finally(() => { setLoading(false); setLoadingMore(false); });
  }, [search, period]);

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
          <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
          {!loading && <p className="text-sm text-slate-500">{total} total (tailor-added + self-registered)</p>}
        </div>
        <ScrollPills options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
      </div>

      <div className="relative max-w-sm">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name or phone..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent placeholder:text-slate-400"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          {search ? 'No customers match your search' : 'No customers yet'}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Customer</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Phone</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Address</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Tailor</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Orders</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Measurements</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Added</th>
                </tr>
              </thead>
              <tbody>
                {data.map(c => (
                  <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">{c.name}</td>
                    <td className="px-4 py-3 text-slate-600">{c.phone}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{c.address || '—'}</td>
                    <td className="px-4 py-3">
                      {c.tailor ? (
                        <>
                          <div className="text-slate-700">{c.tailor.name}</div>
                          {c.tailor.shopName && <div className="text-xs text-slate-400">{c.tailor.shopName}</div>}
                        </>
                      ) : (
                        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Self-registered</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-purple-600 font-medium">{c.orderCount}</td>
                    <td className="px-4 py-3 text-right text-amber-600 font-medium">{c.measurementCount}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-2">
            {data.map(c => (
              <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-semibold text-slate-800">{c.name}</div>
                    <div className="text-xs text-slate-500">
                      {c.tailor ? `Tailor: ${c.tailor.name}` : <span className="font-medium text-blue-600">Self-registered</span>}
                    </div>
                  </div>
                  <span className="text-xs text-slate-400">{formatDate(c.createdAt)}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-500 mb-3">
                  <Phone size={12} />
                  <span>{c.phone}</span>
                  {c.address && (
                    <>
                      <span className="mx-1">·</span>
                      <MapPin size={12} />
                      <span className="truncate max-w-[150px]">{c.address}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1 text-purple-600">
                    <ClipboardList size={13} /> {c.orderCount} orders
                  </span>
                  <span className="flex items-center gap-1 text-amber-600">
                    <Ruler size={13} /> {c.measurementCount} measurements
                  </span>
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
