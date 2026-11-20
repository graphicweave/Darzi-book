import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, Phone, ChevronRight, Loader2 } from 'lucide-react';
import { useCustomersPaginated, useDebouncedValue } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { ListLoader } from '../components/PageLoader';

export default function Customers() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const { data: customers, loading, loadingMore, hasMore, loadMore } = useCustomersPaginated(debouncedSearch);
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <div>
      <PageHeader
        title={t.customer.title}
        action={
          customers.length > 0 || search.trim() ? (
            <button
              onClick={() => navigate('/customers/new')}
              className="p-2 rounded-xl bg-primary-600 text-white active:bg-primary-700 transition-colors"
              title={t.customer.addCustomer}
            >
              <UserPlus size={20} />
            </button>
          ) : undefined
        }
      />

      {(customers.length > 0 || search.trim()) && (
        <div className="px-4 md:px-0 py-3">
          <div className="relative md:max-w-sm">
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

      <div className="px-4 md:px-0">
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
            <div className="space-y-2 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:space-y-0">
              {customers.map(customer => (
                <button
                  key={customer.id}
                  onClick={() => navigate(`/customers/${customer.id}`)}
                  className="w-full flex items-center gap-3 p-3 md:p-4 bg-white rounded-xl border border-slate-100 active:bg-slate-50 md:hover:bg-slate-50 md:hover:border-slate-200 transition-colors text-left"
                >
                  <div className="w-11 h-11 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-lg font-bold text-primary-700">
                      {customer.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">{customer.name}</div>
                    <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                      <Phone size={12} />
                      <span>{customer.phone}</span>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-300 flex-shrink-0" />
                </button>
              ))}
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
    </div>
  );
}
