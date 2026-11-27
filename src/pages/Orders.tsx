import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Calendar, Loader2, UserPlus, Phone } from 'lucide-react';
import { useOrdersPaginated, useGarments, useDebouncedValue } from '../hooks/useDB';
import { ORDER_STATUS_KEYS } from '../data/garments';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { resolveGarment, GarmentIcon, garmentDisplayName } from './MeasurementForm';
import type { OrderStatus } from '../types';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { CardLoader } from '../components/PageLoader';
import ScrollPills from '../components/ScrollPills';
import MeasuringTape from '../components/MeasuringTape';

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

type DateRange = 'all' | 'week' | 'month' | '3months';

function dateFromRange(range: DateRange): string | undefined {
  if (range === 'all') return undefined;
  const d = new Date();
  if (range === 'week') d.setDate(d.getDate() - 7);
  else if (range === 'month') d.setMonth(d.getMonth() - 1);
  else if (range === '3months') d.setMonth(d.getMonth() - 3);
  return d.toISOString();
}

export default function Orders() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isStudioOwner = user?.businessType === 'STUDIO' && user?.studioRole === 'OWNER';
  const [filter, setFilter] = useState<OrderStatus | undefined>();
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const debouncedSearch = useDebouncedValue(search);
  const dateFrom = useMemo(() => dateFromRange(dateRange), [dateRange]);
  const { data: orders, loading, loadingMore, hasMore, loadMore } = useOrdersPaginated({
    status: filter,
    search: debouncedSearch || undefined,
    dateFrom,
  });
  const apiGarments = useGarments();
  const navigate = useNavigate();

  const hasFilters = !!filter || !!search.trim() || dateRange !== 'all';
  const showControls = orders.length > 0 || hasFilters || loading;

  return (
    <div className="relative pb-20 md:pb-0">
      {/* Mobile header */}
      <div className="md:hidden">
        <div className="px-5 pt-6 pb-4">
          <h1 className="text-xl font-bold text-slate-900">{t.order.title}</h1>

          <div className="relative mt-4">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t.order.searchCustomer}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
            />
          </div>

          {/* Filter pills */}
          <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setFilter(undefined)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${!filter ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600'}`}
            >
              {t.status.all}
            </button>
            {ORDER_STATUS_KEYS.map(key => (
              <button
                key={key}
                onClick={() => setFilter(filter === key ? undefined : key as OrderStatus)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === key ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                {t.status[key]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop header + controls */}
      <div className="hidden md:block">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-slate-900">{t.order.title}</h1>
          {showControls && (
            <button
              onClick={() => navigate('/orders/new')}
              className="p-2 rounded-xl bg-primary-600 text-white active:bg-primary-700 transition-colors"
              title={t.order.newOrder}
            >
              <Plus size={20} />
            </button>
          )}
        </div>

        {showControls && (
          <div className="py-3 space-y-3">
            <div className="relative max-w-sm">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t.order.searchCustomer}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              <ScrollPills
                options={[
                  { key: 'all', label: t.status.all },
                  ...ORDER_STATUS_KEYS.map(key => ({ key, label: t.status[key] })),
                ]}
                value={filter ?? 'all'}
                onChange={k => setFilter(k === 'all' ? undefined : k as OrderStatus)}
              />
            </div>

            <ScrollPills
              options={[
                { key: 'all' as DateRange, label: t.dashboard.allTime },
                { key: 'week' as DateRange, label: t.order.thisWeek },
                { key: 'month' as DateRange, label: t.order.thisMonth },
                { key: '3months' as DateRange, label: t.order.last3Months },
              ]}
              value={dateRange}
              onChange={k => setDateRange(k as DateRange)}
            />
          </div>
        )}
      </div>

      {/* Order list */}
      <div className="px-5 md:px-0 mt-2">
        {loading ? (
          <CardLoader count={4} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon="📋"
            title={t.order.noOrders}
            description={hasFilters ? t.order.noStatusOrders.replace('{status}', filter ? t.status[filter] : '') : t.order.createFirst}
            action={
              !hasFilters ? (
                <button
                  onClick={() => navigate('/orders/new')}
                  className="px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors"
                >
                  {t.order.newOrder}
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="space-y-3 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:space-y-0">
              {orders.map(order => {
                const garment = resolveGarment(order.garmentType, apiGarments);
                const pending = order.totalAmount - order.paidAmount;
                const customerName = (order as any).customer?.name ?? '...';
                const customerPhone = (order as any).customer?.phone ?? '';
                const fm = (order as any).familyMember;
                const familyMemberName = fm && fm.relation !== 'self' ? fm.name : null;
                const initial = customerName?.charAt(0)?.toUpperCase() || '?';

                return (
                  <button
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className="w-full bg-white rounded-2xl border border-slate-100 active:bg-slate-50 md:hover:bg-slate-50 transition-colors text-left p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center flex-shrink-0 text-sm font-bold text-primary-700">
                        {initial}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-800 truncate">
                            {customerName}
                            {familyMemberName && (
                              <span className="text-xs font-normal text-primary-600 ml-1">— {familyMemberName}</span>
                            )}
                          </span>
                          <span className="text-xs text-slate-400 shrink-0 ml-2">#{order.id}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {garmentDisplayName(order.garmentType, apiGarments, t)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-50">
                      <StatusBadge status={order.status} />
                      <div className="flex items-center gap-3 text-right">
                        {pending > 0 && (
                          <span className="text-xs text-rose-500 font-semibold">₹{pending.toLocaleString('en-IN')}</span>
                        )}
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Calendar size={11} />
                          {formatDate(order.dueDate)}
                        </div>
                      </div>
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
          onClick={() => navigate('/orders/new')}
          className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary-600 text-white rounded-xl active:bg-primary-700 transition-colors font-semibold text-sm shadow-lg shadow-primary-600/25"
        >
          <Plus size={18} />
          New order
        </button>
      </div>
    </div>
  );
}
