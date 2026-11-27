import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, Phone, Plus, Loader2 } from 'lucide-react';
import { useCustomersPaginated, useDebouncedValue } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import EmptyState from '../components/EmptyState';
import { ListLoader } from '../components/PageLoader';
import MeasuringTape from '../components/MeasuringTape';

function daysAgo(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diff === 0) return 'Today';
  if (diff === 1) return '1 day ago';
  return `${diff} days ago`;
}

export default function Customers() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const { data: customers, loading, loadingMore, hasMore, total, loadMore } = useCustomersPaginated(debouncedSearch);
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <div className="relative pb-20 md:pb-0">
      {/* Mobile header */}
      <div className="md:hidden">
        <div className="px-5 pt-6 pb-4">
          <h1 className="text-xl font-bold text-slate-900">{t.customer.title}</h1>

          <div className="relative mt-4">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t.customer.searchPlaceholder}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
            />
          </div>

          {/* Filter pills */}
          <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
            <span className="shrink-0 px-3 py-1.5 rounded-full bg-primary-600 text-white text-xs font-semibold">
              All {total > 0 ? total : ''}
            </span>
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
          <div className="py-3">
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
          </div>
        )}
      </div>

      {/* Customer list */}
      <div className="px-5 md:px-0 mt-2">
        {loading ? (
          <ListLoader count={5} />
        ) : customers.length === 0 ? (
          search.trim() ? (
            <EmptyState
              icon="🔍"
              title={t.customer.noResults}
              description={t.customer.noResultsDesc}
            />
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
          )
        ) : (
          <>
            <div className="space-y-3 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:space-y-0">
              {customers.map(customer => {
                const orderCount = (customer as any).orderCount ?? (customer as any)._count?.orders ?? 0;
                const lastOrderDate = (customer as any).lastOrderDate ?? null;
                const lastOrderStr = daysAgo(lastOrderDate);
                const initial = customer.name?.charAt(0)?.toUpperCase() || '?';

                return (
                  <button
                    key={customer.id}
                    onClick={() => navigate(`/customers/${customer.id}`)}
                    className="w-full bg-white rounded-2xl border border-slate-100 active:bg-slate-50 md:hover:bg-slate-50 transition-colors text-left p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center flex-shrink-0 text-sm font-bold text-primary-700">
                        {initial}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-800 truncate">{customer.name}</span>
                          <span className="text-xs font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md shrink-0 ml-2">
                            {orderCount} {orderCount === 1 ? 'Order' : 'Orders'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                          <Phone size={11} />
                          <span>{customer.phone}</span>
                        </div>
                        {lastOrderStr && (
                          <p className="text-xs text-slate-400 mt-1">Last order {lastOrderStr}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-50">
                      {orderCount === 0 ? (
                        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">New</span>
                      ) : (
                        <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md">
                          {orderCount} {orderCount === 1 ? 'order' : 'orders'}
                        </span>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); navigate(`/orders/new?customer=${customer.id}`); }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600"
                      >
                        <Plus size={14} />
                        Add Order
                      </button>
                    </div>
                  </button>
                );
              })}
            </div>
            {hasMore && (
              <div className="flex justify-center py-4">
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
      <div className="md:hidden fixed bottom-20 left-0 right-0 px-5 z-30">
        <button
          onClick={() => navigate('/customers/new')}
          className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary-600 text-white rounded-xl active:bg-primary-700 transition-colors font-semibold text-sm shadow-lg shadow-primary-600/25"
        >
          <Plus size={18} />
          New customer
        </button>
      </div>
    </div>
  );
}
