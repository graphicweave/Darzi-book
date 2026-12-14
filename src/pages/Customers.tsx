import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, Phone, Plus, Loader2, ArrowRight, SlidersHorizontal, User } from 'lucide-react';
import { useCustomersPaginated, useDebouncedValue } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import EmptyState from '../components/EmptyState';
import { ListLoader } from '../components/PageLoader';
import MeasuringTape from '../components/MeasuringTape';

function daysAgo(dateStr: string | null, t: any): string | null {
  if (!dateStr) return null;
  const s = String(dateStr);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diff === 0) return t.customer.today;
  if (diff === 1) return t.customer.dayAgo;
  if (diff < 7) return t.customer.daysAgo.replace('{n}', String(diff));
  if (diff < 14) return t.customer.weekAgo;
  return t.customer.weeksAgo.replace('{n}', String(Math.floor(diff / 7)));
}

type CustomerFilter = 'all' | 'dues' | 'new';

export default function Customers() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CustomerFilter>('all');
  const [showFilters, setShowFilters] = useState(false);
  const debouncedSearch = useDebouncedValue(search);
  const { data: customers, loading, loadingMore, hasMore, loadMore } = useCustomersPaginated(debouncedSearch);
  const navigate = useNavigate();
  const { t } = useI18n();

  const enriched = customers.map(c => {
    const orderCount = (c as any).orderCount ?? (c as any)._count?.orders ?? 0;
    const lastOrderDate = (c as any).lastOrderDate ?? null;
    const lastOrderStatus = (c as any).lastOrderStatus ?? null;
    const dueAmount = (c as any).dueAmount ?? 0;
    const readyCount = (c as any).readyCount ?? 0;
    return { ...c, orderCount, lastOrderDate, lastOrderStatus, dueAmount, readyCount };
  });

  const withDues = enriched.filter(c => c.dueAmount > 0);
  const newCustomers = enriched.filter(c => c.orderCount === 0);

  const filtered = filter === 'dues' ? withDues : filter === 'new' ? newCustomers : enriched;

  return (
    <div className="relative pb-24 md:pb-0">
      {/* Mobile header */}
      <div className="md:hidden">
        {/* Measuring tape + gradient */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
          <MeasuringTape />
          <div className="relative z-10 px-5 pt-8 pb-4">
            <h1 className="text-2xl font-bold text-slate-900 mb-4">{t.customer.title}</h1>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={t.order.searchPlaceholder}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
                />
              </div>
              <button onClick={() => setShowFilters(v => !v)} className="flex items-center gap-1.5 shrink-0 px-3 py-2.5 text-xs font-medium text-slate-500">
                <SlidersHorizontal size={14} className="text-slate-400" />
                {t.order.filters}
              </button>
            </div>

            {/* Filter pills */}
            {showFilters && <div className="flex gap-2 mt-3">
              <button
                onClick={() => setFilter('all')}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === 'all' ? 'bg-primary-600 text-white' : 'text-slate-500'}`}
              >
                {t.customer.filterAll}
              </button>
              <button
                onClick={() => setFilter('dues')}
                title={t.customer.filterUnpaidTip}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === 'dues' ? 'bg-primary-600 text-white' : 'text-slate-500'}`}
              >
                {t.customer.filterUnpaid}
              </button>
              <button
                onClick={() => setFilter('new')}
                title={t.customer.filterNoOrdersTip}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === 'new' ? 'bg-primary-600 text-white' : 'text-slate-500'}`}
              >
                {t.customer.filterNoOrders}
              </button>
            </div>}
          </div>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden md:block">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-slate-900">{t.customer.title}</h1>
          {(customers.length > 0 || search.trim()) && (
            <button
              onClick={() => navigate('/customers/new')}
              className="p-2 rounded-xl bg-primary-600 text-white active:bg-primary-700 transition-colors"
              title={t.customer.addCustomer}
            >
              <UserPlus size={20} />
            </button>
          )}
        </div>
        {(customers.length > 0 || search.trim()) && (
          <div className="py-3 flex items-center gap-4">
            <div className="relative max-w-sm">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t.customer.searchPlaceholder}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === 'all' ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {t.customer.filterAll}
              </button>
              <button
                onClick={() => setFilter('dues')}
                title={t.customer.filterUnpaidTip}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === 'dues' ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {t.customer.filterUnpaid}
              </button>
              <button
                onClick={() => setFilter('new')}
                title={t.customer.filterNoOrdersTip}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === 'new' ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {t.customer.filterNoOrders}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Customer list */}
      <div className="md:px-0">
        {loading ? (
          <div className="px-5 md:px-0 mt-2"><ListLoader count={5} /></div>
        ) : filtered.length === 0 ? (
          <div className="px-5 md:px-0 mt-2">
            {search.trim() ? (
              <EmptyState icon="🔍" title={t.customer.noResults} description={t.customer.noResultsDesc} />
            ) : (
              <EmptyState
                icon="👥"
                title={t.customer.noCustomers}
                description={t.customer.addFirst}
                action={
                  <button
                    onClick={() => navigate('/customers/new')}
                    className="px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors"
                  >
                    {t.customer.addCustomer}
                  </button>
                }
              />
            )}
          </div>
        ) : (
          <>
            {/* Mobile: card list */}
            <div className="md:hidden px-5 space-y-3">
              {filtered.map(customer => {
                const lastStr = daysAgo(customer.lastOrderDate, t);

                let badge: { text: string; cls: string } | null = null;
                if (customer.readyCount > 0) {
                  badge = { text: `${customer.readyCount} ${t.customer.readyBadge}`, cls: 'bg-emerald-50 text-emerald-700' };
                } else if (customer.dueAmount > 0) {
                  badge = { text: t.customer.dueBadge, cls: 'bg-amber-50 text-amber-700' };
                } else if (customer.orderCount === 0) {
                  badge = { text: t.customer.newBadge, cls: 'bg-teal-50 text-teal-700' };
                }

                let subtitle = '';
                if (customer.dueAmount > 0 && filter === 'dues') {
                  subtitle = `${customer.orderCount} ${t.order.title} · ${t.order.duePrefix} ₹${new Intl.NumberFormat('en-IN').format(customer.dueAmount)}`;
                } else if (lastStr) {
                  subtitle = `${customer.orderCount} ${t.order.title} · ${lastStr}`;
                } else if (customer.orderCount > 0) {
                  subtitle = `${customer.orderCount} ${t.order.title}`;
                } else {
                  subtitle = `${customer.orderCount} ${t.order.title} · ${t.customer.newCustomerBtn}`;
                }

                return (
                  <div
                    key={customer.id}
                    className="bg-white rounded-2xl border border-slate-100 p-4 active:bg-slate-50 transition-colors"
                  >
                    {/* Top row: avatar, info, arrow */}
                    <button
                      onClick={() => navigate(`/customers/${customer.id}`)}
                      className="w-full flex items-center gap-3 text-left"
                    >
                      <div className="w-11 h-11 rounded-full bg-primary-50 flex items-center justify-center shrink-0">
                        <User size={20} className="text-primary-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-slate-900 truncate block">{customer.name}</span>
                        <div className="flex items-center gap-1 text-xs text-primary-600 mt-0.5">
                          <Phone size={11} />
                          <span>+91 {customer.phone}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
                      </div>
                      <div className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center shrink-0">
                        <ArrowRight size={16} className="text-white" />
                      </div>
                    </button>

                    {/* Bottom row: badge + add order */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                      <div>
                        {badge && (
                          <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${badge.cls}`}>{badge.text}</span>
                        )}
                      </div>
                      <button
                        onClick={() => navigate(`/orders/new?customer=${customer.id}`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-full text-xs font-semibold text-slate-600"
                      >
                        <Plus size={12} className="text-slate-500" />
                        {t.order.addOrder}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop: card grid */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-3 px-0 mt-2">
              {filtered.map(customer => {
                const initial = customer.name?.charAt(0)?.toUpperCase() || '?';
                const lastStr = daysAgo(customer.lastOrderDate, t);

                return (
                  <button
                    key={customer.id}
                    onClick={() => navigate(`/customers/${customer.id}`)}
                    className="bg-white rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors text-left p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center shrink-0 text-sm font-bold text-primary-700">
                        {initial}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-slate-800 truncate block">{customer.name}</span>
                        <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                          <Phone size={11} />
                          <span>{customer.phone}</span>
                        </div>
                        {lastStr && <p className="text-xs text-slate-400 mt-1">{t.customer.lastOrder} {lastStr}</p>}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-50">
                      <span className="text-xs font-medium text-slate-500">
                        {customer.orderCount} {customer.orderCount === 1 ? t.customer.orderSingular : t.customer.orderPlural}
                      </span>
                      <span
                        onClick={e => { e.stopPropagation(); navigate(`/orders/new?customer=${customer.id}`); }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600"
                      >
                        <Plus size={14} /> {t.order.addOrder}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {hasMore && (
              <div className="flex justify-center py-4 px-5 md:px-0">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="flex items-center gap-2 px-6 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold active:bg-slate-200 transition-colors disabled:opacity-50"
                >
                  {loadingMore && <Loader2 size={16} className="animate-spin" />}
                  {t.common.loadMore}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Floating add button — mobile only */}
      <div className="md:hidden fixed bottom-20 left-0 right-0 flex justify-center z-30">
        <button
          onClick={() => navigate('/customers/new')}
          className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-full active:bg-primary-700 transition-colors font-semibold text-sm shadow-lg shadow-primary-600/25"
        >
          <Plus size={18} />
          {t.customer.newCustomerBtn}
        </button>
      </div>
    </div>
  );
}
