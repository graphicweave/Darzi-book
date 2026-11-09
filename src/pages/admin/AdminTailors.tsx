import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Phone, MapPin, Loader2, Users, ClipboardList, IndianRupee } from 'lucide-react';
import { adminApi } from '../../api/adminClient';
import { useDebouncedValue } from '../../hooks/useDB';
import type { StatsPeriod } from '../../hooks/useDB';
import ScrollPills from '../../components/ScrollPills';

interface Tailor {
  id: number;
  name: string;
  phone: string;
  shopName: string | null;
  address: string | null;
  customerCount: number;
  orderCount: number;
  totalRevenue: number;
  subscription: { plan: string; status: string; expiresAt: string } | null;
  createdAt: string;
}

const PERIOD_OPTIONS: { key: StatsPeriod; label: string }[] = [
  { key: 'all', label: 'All Time' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
];

export default function AdminTailors() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [period, setPeriod] = useState<StatsPeriod>('all');
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const pageRef = useRef(1);

  useEffect(() => {
    pageRef.current = 1;
    setLoading(true);
    const q = debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : '';
    const p = period !== 'all' ? `&period=${period}` : '';
    adminApi(`/api/admin/tailors?page=1${q}${p}`)
      .then(res => {
        setTailors(res.data);
        setTotal(res.total);
        setHasMore(res.hasMore);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [debouncedSearch, period]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    const nextPage = pageRef.current + 1;
    pageRef.current = nextPage;
    setLoadingMore(true);
    const q = debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : '';
    const p = period !== 'all' ? `&period=${period}` : '';
    adminApi(`/api/admin/tailors?page=${nextPage}${q}${p}`)
      .then(res => {
        setTailors(prev => [...prev, ...res.data]);
        setTotal(res.total);
        setHasMore(res.hasMore);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [debouncedSearch, period, loadingMore, hasMore]);

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="shrink-0">
          <h1 className="text-2xl font-bold text-slate-800">Tailors</h1>
          {!loading && <p className="text-sm text-slate-500">{total} total</p>}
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
      ) : tailors.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          {search ? 'No tailors match your search' : 'No tailors registered yet'}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Name</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Phone</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">Shop</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Customers</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Orders</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Revenue</th>
                  <th className="text-center px-4 py-3 text-slate-600 font-semibold">Plan</th>
                  <th className="text-right px-4 py-3 text-slate-600 font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody>
                {tailors.map(t => (
                  <tr key={t.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">{t.name}</td>
                    <td className="px-4 py-3 text-slate-600">{t.phone}</td>
                    <td className="px-4 py-3 text-slate-600">{t.shopName || '—'}</td>
                    <td className="px-4 py-3 text-right text-slate-700 font-medium">{t.customerCount}</td>
                    <td className="px-4 py-3 text-right text-slate-700 font-medium">{t.orderCount}</td>
                    <td className="px-4 py-3 text-right text-emerald-600 font-semibold">₹{t.totalRevenue.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-center">
                      {t.subscription ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          {t.subscription.plan}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
                          Free
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500">{formatDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-2">
            {tailors.map(t => (
              <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-semibold text-slate-800">{t.name}</div>
                    {t.shopName && <div className="text-xs text-slate-500">{t.shopName}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    {t.subscription ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                        {t.subscription.plan}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                        Free
                      </span>
                    )}
                    <span className="text-xs text-slate-400">{formatDate(t.createdAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-500 mb-3">
                  <Phone size={12} />
                  <span>{t.phone}</span>
                  {t.address && (
                    <>
                      <span className="mx-1">·</span>
                      <MapPin size={12} />
                      <span className="truncate">{t.address}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1 text-blue-600">
                    <Users size={13} /> {t.customerCount}
                  </span>
                  <span className="flex items-center gap-1 text-purple-600">
                    <ClipboardList size={13} /> {t.orderCount}
                  </span>
                  <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                    <IndianRupee size={13} /> {t.totalRevenue.toLocaleString('en-IN')}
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
