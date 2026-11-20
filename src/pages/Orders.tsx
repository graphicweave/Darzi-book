import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ChevronRight, Calendar, Loader2 } from 'lucide-react';
import { useOrdersPaginated, useGarments, useDebouncedValue } from '../hooks/useDB';
import { ORDER_STATUS_KEYS } from '../data/garments';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { resolveGarment, GarmentIcon, garmentDisplayName } from './MeasurementForm';
import type { OrderStatus } from '../types';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { CardLoader } from '../components/PageLoader';
import ScrollPills from '../components/ScrollPills';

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
    <div>
      <PageHeader
        title={t.order.title}
        action={
          showControls ? (
            <button
              onClick={() => navigate('/orders/new')}
              className="p-2 rounded-xl bg-primary-600 text-white active:bg-primary-700 transition-colors"
              title={t.order.newOrder}
            >
              <Plus size={20} />
            </button>
          ) : undefined
        }
      />

      {showControls && (
        <div className="px-4 md:px-0 py-3 space-y-3">
          <div className="relative md:max-w-sm">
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

      <div className="px-4 md:px-0">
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
            <div className="space-y-2 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:space-y-0">
              {orders.map(order => {
                const garment = resolveGarment(order.garmentType, apiGarments);
                const pending = order.totalAmount - order.paidAmount;
                const customerName = (order as any).customer?.name ?? '...';
                const fm = (order as any).familyMember;
                const familyMemberName = fm && fm.relation !== 'self' ? fm.name : null;
                return (
                  <button
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className="w-full flex items-center gap-3 p-3 md:p-4 bg-white rounded-xl border border-slate-100 active:bg-slate-50 md:hover:bg-slate-50 md:hover:border-slate-200 transition-colors text-left"
                  >
                    <span className="flex-shrink-0"><GarmentIcon garment={garment} /></span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-800 truncate">
                        {customerName}
                        {familyMemberName && (
                          <span className="text-xs font-normal text-primary-600 ml-1">
                            — {familyMemberName}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {garmentDisplayName(order.garmentType, apiGarments, t)}
                        {isStudioOwner && (order as any).assignedTo?.name && (
                          <span className="text-violet-500 ml-1">· {(order as any).assignedTo.name}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <StatusBadge status={order.status} />
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Calendar size={11} />
                          {formatDate(order.dueDate)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-sm font-bold text-slate-800">₹{order.totalAmount.toLocaleString('en-IN')}</div>
                      {pending > 0 && (
                        <div className="text-xs text-rose-500 font-medium">₹{pending.toLocaleString('en-IN')} {t.common.due}</div>
                      )}
                    </div>
                    <ChevronRight size={16} className="text-slate-300 flex-shrink-0" />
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
    </div>
  );
}
