import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Calendar, Loader2, SlidersHorizontal } from 'lucide-react';
import { useOrdersPaginated, useGarments, useDebouncedValue } from '../hooks/useDB';
import { ORDER_STATUS_KEYS } from '../data/garments';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { garmentDisplayName } from './MeasurementForm';
import type { OrderStatus } from '../types';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { CardLoader } from '../components/PageLoader';
import ScrollPills from '../components/ScrollPills';
import MeasuringTape from '../components/MeasuringTape';
import { formatDateShort } from '../utils/formatDate';

function dueDateLabel(dueDate: string | null, status: string, t: any): { text: string; urgent: boolean } {
  if (status === 'delivered') return { text: t.status.delivered, urgent: false };
  if (status === 'ready') return { text: t.order.readyForPickup, urgent: false };
  if (!dueDate) return { text: t.order.inProgress, urgent: false };
  const now = new Date();
  const due = new Date(dueDate + 'T00:00:00');
  const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { text: t.order.overdue, urgent: true };
  if (diffDays === 0) return { text: t.order.dueToday, urgent: true };
  if (diffDays === 1) return { text: t.order.dueTomorrow, urgent: true };
  return { text: `${t.order.duePrefix} ${formatDateShort(dueDate)}`, urgent: false };
}

const AVATAR_COLORS = [
  { bg: 'bg-primary-50', text: 'text-primary-700' },
  { bg: 'bg-amber-50', text: 'text-amber-700' },
  { bg: 'bg-rose-50', text: 'text-rose-700' },
  { bg: 'bg-blue-50', text: 'text-blue-700' },
  { bg: 'bg-purple-50', text: 'text-purple-700' },
  { bg: 'bg-orange-50', text: 'text-orange-700' },
];

function avatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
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
  useAuth();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') as OrderStatus | null;
  const [filter, setFilter] = useState<OrderStatus | undefined>(initialStatus && ORDER_STATUS_KEYS.includes(initialStatus) ? initialStatus : undefined);
  const [showFilters, setShowFilters] = useState(false);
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
    <div className="relative pb-24 md:pb-0">
      {/* Mobile header */}
      <div className="md:hidden">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
          <MeasuringTape />
          <div className="relative z-10 px-5 pt-8 pb-4">
            <h1 className="text-2xl font-bold text-slate-900 mb-4">{t.order.title}</h1>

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
            {showFilters && <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
              <button
                onClick={() => setFilter(undefined)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${!filter ? 'bg-primary-600 text-white' : 'text-slate-500'}`}
              >
                All{orders.length > 0 ? ` ${orders.length}` : ''}
              </button>
              {ORDER_STATUS_KEYS.map(key => (
                <button
                  key={key}
                  onClick={() => setFilter(filter === key ? undefined : key as OrderStatus)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === key ? 'bg-primary-600 text-white' : 'text-slate-500'}`}
                >
                  {t.status[key]}
                </button>
              ))}
            </div>}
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
      <div className="md:px-0 mt-1">
        {loading ? (
          <div className="px-5 md:px-0"><CardLoader count={4} /></div>
        ) : orders.length === 0 ? (
          <div className="px-5 md:px-0">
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
          </div>
        ) : (
          <>
            {/* Mobile: card list */}
            <div className="md:hidden px-5 space-y-3">
              {orders.map(order => {
                const balance = order.totalAmount - order.paidAmount;
                const customerName = (order as any).customer?.name ?? '...';
                const initial = customerName ? customerName.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : '?';
                const displayName = garmentDisplayName(order.garmentType, apiGarments, t);
                const qty = (order as any).quantity ?? 1;
                const garmentLine = `${displayName} × ${qty}`;
                const dueInfo = dueDateLabel(order.dueDate, order.status, t);
                const color = avatarColor(customerName);

                let paymentLabel = '';
                let paymentCls = 'text-slate-400';
                if (balance <= 0) {
                  paymentLabel = t.order.fullyPaid;
                  paymentCls = 'text-slate-400';
                } else if (order.paidAmount > 0) {
                  paymentLabel = `₹${order.paidAmount.toLocaleString('en-IN')} ${t.order.paidSuffix}`;
                  paymentCls = 'text-slate-400';
                } else {
                  paymentLabel = `₹${balance.toLocaleString('en-IN')} ${t.order.dueSuffix}`;
                  paymentCls = 'text-rose-500';
                }

                return (
                  <button
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.orderNumber || order.id}`)}
                    className="w-full bg-white rounded-2xl border border-slate-100 p-4 active:bg-slate-50 transition-colors text-left"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-11 h-11 rounded-full ${color.bg} flex items-center justify-center shrink-0 text-sm font-bold ${color.text}`}>
                        {initial}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm font-bold text-slate-900 truncate">{customerName}</span>
                            <span className="text-xs text-slate-400 shrink-0">{order.orderNumber || `#${order.id}`}</span>
                          </div>
                          <StatusBadge status={order.status} />
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{garmentLine}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 ml-14">
                      <div className="flex items-center gap-1 text-xs">
                        <Calendar size={12} className={dueInfo.urgent ? 'text-rose-500' : 'text-slate-400'} />
                        <span className={dueInfo.urgent ? 'text-rose-500 font-semibold' : 'text-slate-400'}>{dueInfo.text}</span>
                      </div>
                      <div className="text-right">
                        <span dir="ltr" className="text-sm font-bold text-slate-900">₹{order.totalAmount.toLocaleString('en-IN')}</span>
                        <p dir="ltr" className={`text-[10px] ${paymentCls}`}>{paymentLabel}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop: card grid */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-3 mt-2">
              {orders.map(order => {
                const balance = order.totalAmount - order.paidAmount;
                const customerName = (order as any).customer?.name ?? '...';
                const fm = (order as any).familyMember;
                const familyMemberName = fm && fm.relation !== 'self' ? fm.name : null;
                const initial = customerName?.charAt(0)?.toUpperCase() || '?';
                const displayName = garmentDisplayName(order.garmentType, apiGarments, t);

                return (
                  <button
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.orderNumber || order.id}`)}
                    className="bg-white rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors text-left p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center shrink-0 text-sm font-bold text-primary-700">
                        {initial}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-800 truncate">
                            {customerName}
                            {familyMemberName && <span className="text-xs font-normal text-primary-600 ml-1">— {familyMemberName}</span>}
                          </span>
                          <span className="text-xs text-slate-400 shrink-0 ml-2">{order.orderNumber || `#${order.id}`}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{displayName}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-50">
                      <StatusBadge status={order.status} />
                      <div className="flex items-center gap-3 text-right">
                        {balance > 0 && <span dir="ltr" className="text-xs text-rose-500 font-semibold">₹{balance.toLocaleString('en-IN')}</span>}
                        {order.dueDate && <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Calendar size={11} />
                          {formatDateShort(order.dueDate)}
                        </div>}
                      </div>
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
          onClick={() => navigate('/orders/new')}
          className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-full active:bg-primary-700 transition-colors font-semibold text-sm shadow-lg shadow-primary-600/25"
        >
          <Plus size={18} />
          {t.order.newOrder}
        </button>
      </div>
    </div>
  );
}
