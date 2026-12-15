import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Plus, IndianRupee, Clock, Users, ClipboardList, AlertCircle, CheckCircle, Wallet, Ruler, Scissors, Search, Bell, TrendingUp, ChevronDown } from 'lucide-react';
import { useStatsLoading, useMonthlyStats, type StatsPeriod, type MonthlyBucket } from '../hooks/useDB';
import ScrollPills from '../components/ScrollPills';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { StatsLoader, CardLoader } from '../components/PageLoader';
import AppTour, { useShouldShowTour, markTourDone } from '../components/AppTour';
import TrialBanner from '../components/TrialBanner';
import MeasuringTape from '../components/MeasuringTape';

function formatAmount(amount: number) {
  if (amount >= 10_00_000) return `${(amount / 10_00_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return new Intl.NumberFormat('en-IN').format(amount);
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatTodayDate(): string {
  return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function growthPercent(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 100 * 10) / 10;
}

export default function Dashboard() {
  const [period, setPeriod] = useState<StatsPeriod>('all');
  const { data: stats, loading } = useStatsLoading();
  const { data: periodStats } = useStatsLoading(period);
  const { data: monthlyData } = useMonthlyStats(6);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const shouldShowTour = useShouldShowTour(user?.id);
  const justRegistered = localStorage.getItem('darzibook-just-registered') === '1';
  const [showTour, setShowTour] = useState(shouldShowTour && justRegistered);
  const [search, setSearch] = useState('');

  function handleTourDone() {
    if (user) markTourDone(user.id);
    localStorage.removeItem('darzibook-just-registered');
    setShowTour(false);
  }

  function handleSearch() {
    if (!search.trim()) return;
    navigate(`/customers?q=${encodeURIComponent(search.trim())}`);
  }

  const months = monthlyData?.months ?? [];
  const currentMonth = months.length > 0 ? months[months.length - 1] : null;
  const prevMonth = months.length > 1 ? months[months.length - 2] : null;
  const revenueGrowth = currentMonth && prevMonth ? growthPercent(currentMonth.revenue, prevMonth.revenue) : null;

  if (loading) {
    return (
      <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8 space-y-6">
        <StatsLoader count={4} />
        <CardLoader count={2} />
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Mobile view */}
      <div className="md:hidden pb-4">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
          <MeasuringTape />
        </div>
        {/* Header */}
        <div className="px-5 pt-6 pb-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{getGreeting()}, {user?.name?.split(' ')[0] || ''}</h1>
              <p className="text-xs text-slate-400 mt-0.5">{formatTodayDate()} · DarziBook</p>
            </div>
            <button onClick={() => navigate('/notifications')} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center relative">
              <Bell size={18} className="text-slate-600" />
              {(stats?.overdueCount ?? 0) > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 rounded-full text-[9px] text-white flex items-center justify-center font-bold">{stats!.overdueCount}</span>
              )}
            </button>
          </div>

          {/* Search */}
          <form onSubmit={e => { e.preventDefault(); handleSearch(); }} className="mt-4">
            <div className="relative">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t.dashboard.searchPlaceholder}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
              />
            </div>
          </form>
        </div>

        <div className="px-5">
          <TrialBanner />

          {/* Revenue */}
          {(stats?.totalRevenue ?? 0) > 0 && (
            <div className="mb-5">
              <div className="flex items-start justify-between">
                <div>
                  <span dir="ltr" className="text-3xl font-bold text-slate-900">₹ {formatAmount(periodStats?.totalRevenue ?? stats?.totalRevenue ?? 0)}</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-xs text-slate-400">{t.dashboard.totalRevenue}</span>
                    {revenueGrowth !== null && (
                      <span className={`text-xs font-semibold ${revenueGrowth >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        <TrendingUp size={10} className="inline" /> {revenueGrowth > 0 ? '+' : ''}{revenueGrowth}%
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setPeriod(p => p === 'all' ? 'month' : p === 'month' ? 'year' : 'all')}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-medium text-slate-600"
                >
                  {period === 'all' ? t.dashboard.allTime : period === 'month' ? t.dashboard.thisMonth : t.dashboard.thisYear}
                  <ChevronDown size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <h3 className="text-sm font-bold text-slate-700 mb-3">{t.dashboard.quickActions || 'Quick Actions'}</h3>
          <div className="flex gap-3 mb-5">
            <QuickAction
              icon={<UserPlus size={20} className="text-primary-600" />}
              iconBg="bg-primary-50"
              label={t.dashboard.addCustomer}
              onClick={() => navigate('/customers/new')}
            />
            <QuickAction
              icon={<Plus size={20} className="text-slate-600" />}
              iconBg="bg-slate-100"
              label={t.dashboard.newOrder}
              onClick={() => navigate('/orders/new')}
            />
            <QuickAction
              icon={<Scissors size={20} className="text-rose-500" />}
              iconBg="bg-rose-50"
              label={t.dashboard.newService}
              onClick={() => navigate('/services/new')}
            />
          </div>

          {/* Alerts */}
          {stats?.overdueCount != null && stats.overdueCount > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 mb-4">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle size={16} className="text-rose-600" />
                <span className="text-sm font-semibold text-rose-700">{t.dashboard.overdue}</span>
              </div>
              <p className="text-xs text-rose-600">
                {t.dashboard.ordersOverdue.replace('{count}', String(stats.overdueCount))}
              </p>
            </div>
          )}

          {stats?.dueTodayCount != null && stats.dueTodayCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle size={16} className="text-amber-600" />
                <span className="text-sm font-semibold text-amber-700">{t.dashboard.dueToday}</span>
              </div>
              <p className="text-xs text-amber-600">
                {t.dashboard.ordersDueToday.replace('{count}', String(stats.dueTodayCount))}
              </p>
            </div>
          )}

          {/* Order Pipeline */}
          <OrderPipeline stats={stats} t={t} onViewAll={() => navigate('/orders')} onStatusClick={(status) => navigate(`/orders?status=${status}`)} />

          {/* Top Services */}
          <TopServices stats={periodStats ?? stats} months={months} t={t} onViewAll={() => navigate('/services')} />

          {/* Shop Performance — line chart */}
          <ShopPerformance months={months} totalCustomers={monthlyData?.totalCustomers ?? 0} totalOrders={monthlyData?.totalOrders ?? 0} t={t} />
        </div>
      </div>

      {/* Desktop view */}
      <div className="hidden md:block px-0 pt-8">
        <TrialBanner />

        {/* Header row: greeting + search + bell */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{getGreeting()}, {user?.name?.split(' ')[0] || ''}</h1>
            <p className="text-xs text-slate-400 mt-0.5">{formatTodayDate()} · DarziBook</p>
          </div>
          <div className="flex items-center gap-3">
            <form onSubmit={e => { e.preventDefault(); handleSearch(); }} className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t.dashboard.searchPlaceholder}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-64 pl-9 pr-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
              />
            </form>
            <button onClick={() => navigate('/notifications')} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center relative hover:bg-slate-200 transition-colors">
              <Bell size={18} className="text-slate-600" />
              {(stats?.overdueCount ?? 0) > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 rounded-full text-[9px] text-white flex items-center justify-center font-bold">{stats!.overdueCount}</span>
              )}
            </button>
          </div>
        </div>

        {/* Revenue */}
        {(stats?.totalRevenue ?? 0) > 0 && (
          <div className="mb-6">
            <div className="flex items-start justify-between">
              <div>
                <span dir="ltr" className="text-3xl font-bold text-slate-900">₹ {formatAmount(periodStats?.totalRevenue ?? stats?.totalRevenue ?? 0)}</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-xs text-slate-400">{t.dashboard.totalRevenue}</span>
                  {revenueGrowth !== null && (
                    <span className={`text-xs font-semibold ${revenueGrowth >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      <TrendingUp size={10} className="inline" /> {revenueGrowth > 0 ? '+' : ''}{revenueGrowth}%
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setPeriod(p => p === 'all' ? 'month' : p === 'month' ? 'year' : 'all')}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 transition-colors"
              >
                {period === 'all' ? t.dashboard.allTime : period === 'month' ? t.dashboard.thisMonth : t.dashboard.thisYear}
                <ChevronDown size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Quick actions */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => navigate('/customers/new')}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors shadow-sm font-semibold text-sm"
          >
            <UserPlus size={18} />
            {t.dashboard.addCustomer}
          </button>
          <button
            onClick={() => navigate('/orders/new')}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-white border-2 border-primary-200 text-primary-700 rounded-xl hover:bg-primary-50 transition-colors font-semibold text-sm"
          >
            <Plus size={18} />
            {t.dashboard.newOrder}
          </button>
          <button
            onClick={() => navigate('/services/new')}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-white border-2 border-rose-200 text-rose-600 rounded-xl hover:bg-rose-50 transition-colors font-semibold text-sm"
          >
            <Scissors size={18} />
            {t.dashboard.newService}
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard icon={<Users size={16} className="text-primary-700" />} bg="bg-primary-50" iconBg="bg-primary-100" value={stats?.totalCustomers ?? 0} label={t.dashboard.customers} valueColor="text-primary-800" labelColor="text-primary-600" />
          <StatCard icon={<Clock size={16} className="text-amber-600" />} bg="bg-amber-50" iconBg="bg-amber-100" value={stats?.pendingOrders ?? 0} label={t.dashboard.inProgress} valueColor="text-amber-700" labelColor="text-amber-600" />
          <StatCard icon={<ClipboardList size={16} className="text-blue-600" />} bg="bg-blue-50" iconBg="bg-blue-100" value={stats?.readyOrders ?? 0} label={t.dashboard.ready} valueColor="text-blue-700" labelColor="text-blue-600" />
          <StatCard icon={<IndianRupee size={16} className="text-rose-500" />} bg="bg-rose-50" iconBg="bg-rose-100" value={`₹${formatAmount(stats?.pendingAmount ?? 0)}`} label={t.dashboard.pendingAmount} valueColor="text-rose-600" labelColor="text-rose-500" />
        </div>

        {/* Alerts */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {stats?.overdueCount != null && stats.overdueCount > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle size={18} className="text-rose-600" />
                <span className="text-sm font-semibold text-rose-700">{t.dashboard.overdue}</span>
              </div>
              <p className="text-sm text-rose-600">{t.dashboard.ordersOverdue.replace('{count}', String(stats.overdueCount))}</p>
            </div>
          )}

          {stats?.dueTodayCount != null && stats.dueTodayCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle size={18} className="text-amber-600" />
                <span className="text-sm font-semibold text-amber-700">{t.dashboard.dueToday}</span>
              </div>
              <p className="text-sm text-amber-600">{t.dashboard.ordersDueToday.replace('{count}', String(stats.dueTodayCount))}</p>
            </div>
          )}
        </div>

        {/* Order Pipeline + Top Services side by side */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <OrderPipeline stats={stats} t={t} onViewAll={() => navigate('/orders')} onStatusClick={(status) => navigate(`/orders?status=${status}`)} />
          <TopServices stats={periodStats ?? stats} months={months} t={t} onViewAll={() => navigate('/services')} />
        </div>

        {/* Shop Performance chart */}
        <ShopPerformance months={months} totalCustomers={monthlyData?.totalCustomers ?? 0} totalOrders={monthlyData?.totalOrders ?? 0} t={t} />

        {/* Analytics detail */}
        {stats && (stats.totalOrders > 0 || stats.totalMeasurements > 0) && (
          <div className="mb-6">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-bold text-slate-700">{t.dashboard.analytics}</h3>
              <ScrollPills
                options={[
                  { key: 'all' as StatsPeriod, label: t.dashboard.allTime },
                  { key: 'month' as StatsPeriod, label: t.dashboard.thisMonth },
                  { key: 'year' as StatsPeriod, label: t.dashboard.thisYear },
                ]}
                value={period}
                onChange={setPeriod}
              />
            </div>
            {periodStats && (
              <div className="grid grid-cols-3 gap-3">
                <StatCard icon={<ClipboardList size={16} className="text-blue-600" />} bg="bg-blue-50" iconBg="bg-blue-100" value={periodStats.totalOrders} label={t.order.title} valueColor="text-blue-700" labelColor="text-blue-600" />
                <StatCard icon={<CheckCircle size={16} className="text-emerald-600" />} bg="bg-emerald-50" iconBg="bg-emerald-100" value={periodStats.totalDelivered} label={t.dashboard.totalDelivered} valueColor="text-emerald-700" labelColor="text-emerald-600" />
                <StatCard icon={<Wallet size={16} className="text-violet-600" />} bg="bg-violet-50" iconBg="bg-violet-100" value={`₹${formatAmount(periodStats.totalRevenue)}`} label={t.dashboard.totalRevenue} valueColor="text-violet-700" labelColor="text-violet-600" />
                <StatCard icon={<IndianRupee size={16} className="text-emerald-600" />} bg="bg-emerald-50" iconBg="bg-emerald-100" value={`₹${formatAmount(periodStats.totalCollected)}`} label={t.dashboard.totalCollected} valueColor="text-emerald-700" labelColor="text-emerald-600" />
                <StatCard icon={<Ruler size={16} className="text-sky-600" />} bg="bg-sky-50" iconBg="bg-sky-100" value={periodStats.totalMeasurements} label={t.dashboard.totalMeasurements} valueColor="text-sky-700" labelColor="text-sky-600" />
                {periodStats.topGarment && (
                  <StatCard icon={<Scissors size={16} className="text-fuchsia-600" />} bg="bg-fuchsia-50" iconBg="bg-fuchsia-100" value={`${periodStats.topGarment.name} (${periodStats.topGarment.count})`} label={t.dashboard.topGarment} valueColor="text-fuchsia-700" labelColor="text-fuchsia-500" small />
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {showTour && <AppTour role="TAILOR" onDone={handleTourDone} />}
    </div>
  );
}

/* ── Quick Action ── */

function QuickAction({ icon, iconBg = 'bg-primary-50', label, onClick }: { icon: React.ReactNode; iconBg?: string; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 flex flex-col items-center gap-2 active:opacity-70 transition-opacity"
    >
      <div className={`w-12 h-12 rounded-full ${iconBg} flex items-center justify-center relative`}>
        {icon}
        <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary-600 flex items-center justify-center">
          <Plus size={10} className="text-white" strokeWidth={3} />
        </div>
      </div>
      <span className="text-xs font-medium text-slate-600 text-center leading-tight">{label}</span>
    </button>
  );
}

/* ── Stat Card (desktop) ── */

function StatCard({ icon, bg, iconBg, value, label, valueColor, labelColor, small }: {
  icon: React.ReactNode; bg: string; iconBg: string;
  value: number | string; label: string; valueColor: string; labelColor: string; small?: boolean;
}) {
  return (
    <div className={`${bg} rounded-2xl p-4`}>
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-8 h-8 ${iconBg} rounded-lg flex items-center justify-center`}>
          {icon}
        </div>
      </div>
      <div dir={typeof value === 'string' && value.includes('₹') ? 'ltr' : undefined} className={`${small ? 'text-sm truncate' : 'text-2xl'} font-bold ${valueColor}`}>{value}</div>
      <div className={`text-xs ${labelColor} font-medium`}>{label}</div>
    </div>
  );
}

/* ── Order Pipeline ── */

const PIPELINE_COLORS = {
  pending: { bg: 'bg-amber-50', dot: 'bg-amber-500', bar: 'bg-amber-400', text: 'text-amber-700' },
  cutting: { bg: 'bg-orange-50', dot: 'bg-orange-500', bar: 'bg-orange-400', text: 'text-orange-700' },
  stitching: { bg: 'bg-blue-50', dot: 'bg-blue-500', bar: 'bg-blue-400', text: 'text-blue-700' },
  ready: { bg: 'bg-emerald-50', dot: 'bg-emerald-500', bar: 'bg-emerald-400', text: 'text-emerald-700' },
};

function OrderPipeline({ stats, t, onViewAll, onStatusClick }: { stats: any; t: any; onViewAll?: () => void; onStatusClick?: (status: string) => void }) {
  if (!stats) return null;
  const pending = stats.pendingCount ?? 0;
  const cutting = stats.cuttingCount ?? 0;
  const stitching = stats.stitchingCount ?? 0;
  const ready = stats.readyOrders ?? 0;
  const total = pending + cutting + stitching + ready;
  if (total === 0) return null;

  const segments = [
    { key: 'pending', count: pending, label: t.status?.pending || 'Pending' },
    { key: 'cutting', count: cutting, label: t.status?.cutting || 'Cutting' },
    { key: 'stitching', count: stitching, label: t.status?.stitching || 'Stitching' },
    { key: 'ready', count: ready, label: t.status?.ready || 'Ready' },
  ] as const;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-base font-bold text-slate-900">{t.dashboard.orderPipeline}</h3>
        {onViewAll && <button onClick={onViewAll} className="text-xs text-primary-600 font-medium px-2 py-1 rounded-lg active:bg-primary-50 transition-colors">{t.dashboard.viewAll}</button>}
      </div>
      <div className="mb-3">
        <span className="text-2xl font-bold text-slate-900">{total}</span>
        <span className="text-xs text-slate-500 ml-1.5">{t.dashboard.ordersInQueue}</span>
      </div>

      {/* Stacked bar */}
      <div className="flex h-2 rounded-full overflow-hidden mb-4 bg-slate-100">
        {segments.map(s => s.count > 0 && (
          <div
            key={s.key}
            className={`${PIPELINE_COLORS[s.key].bar} transition-all`}
            style={{ width: `${(s.count / total) * 100}%` }}
          />
        ))}
      </div>

      {/* Status cards grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {segments.map(s => {
          const pct = Math.round((s.count / total) * 100);
          return (
            <button
              key={s.key}
              onClick={() => onStatusClick?.(s.key)}
              className={`${PIPELINE_COLORS[s.key].bg} rounded-xl p-3 text-left active:opacity-80 transition-opacity`}
            >
              <div className="flex items-center gap-1.5 mb-0.5">
                <div className={`w-2 h-2 rounded-full ${PIPELINE_COLORS[s.key].dot}`} />
                <span className="text-xs font-medium text-slate-600">{s.label}</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-xl font-bold ${PIPELINE_COLORS[s.key].text}`}>{s.count}</span>
                <span className="text-xs text-slate-400">{pct}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Shop Performance — dual-line chart ── */

function ShopPerformance({ months, totalCustomers, totalOrders, t }: { months: MonthlyBucket[]; totalCustomers: number; totalOrders: number; t: any }) {
  const [perfMonths, setPerfMonths] = useState<3 | 6>(6);
  if (months.length < 2) return null;

  const sliced = months.slice(-perfMonths);
  const customerValues = sliced.map(m => m.customers);
  const orderValues = sliced.map(m => m.orders);
  const labels = sliced.map(m => m.label);

  const currentCust = customerValues[customerValues.length - 1];
  const prevCust = customerValues[customerValues.length - 2];
  const custGrowth = growthPercent(currentCust, prevCust);

  const currentOrd = orderValues[orderValues.length - 1];
  const prevOrd = orderValues[orderValues.length - 2];
  const ordGrowth = growthPercent(currentOrd, prevOrd);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-slate-900">{t.dashboard.shopPerformance}</h3>
        <button onClick={() => setPerfMonths(p => p === 6 ? 3 : 6)} className="text-xs text-slate-400 flex items-center gap-1 px-2 py-1 rounded-lg active:bg-slate-100 transition-colors">{perfMonths} months <ChevronDown size={12} /></button>
      </div>

      {/* Legend + totals */}
      <div className="flex gap-6 mb-4">
        <div>
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs text-slate-500">Customers</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-slate-900">{formatAmount(totalCustomers)}</span>
            {custGrowth !== null && (
              <span className={`text-xs font-semibold ${custGrowth >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {custGrowth > 0 ? '+' : ''}{custGrowth}%
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-xs text-slate-500">Orders</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-slate-900">{formatAmount(totalOrders)}</span>
            {ordGrowth !== null && (
              <span className={`text-xs font-semibold ${ordGrowth >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {ordGrowth > 0 ? '+' : ''}{ordGrowth}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Dual-line chart */}
      <div className="h-40">
        <DualLineChart
          series1={customerValues}
          series2={orderValues}
          labels={labels}
          color1="#10b981"
          color2="#f59e0b"
        />
      </div>
    </div>
  );
}

function DualLineChart({ series1, series2, labels, color1, color2 }: {
  series1: number[];
  series2: number[];
  labels: string[];
  color1: string;
  color2: string;
}) {
  const w = 353;
  const h = 160;
  const padTop = 10;
  const padBot = 24;
  const padLeft = 0;
  const padRight = 0;
  const chartH = h - padTop - padBot;
  const chartW = w - padLeft - padRight;

  const allVals = [...series1, ...series2];
  const max = Math.max(...allVals, 1);

  function toPoints(values: number[]) {
    return values.map((v, i) => ({
      x: padLeft + (i / (values.length - 1)) * chartW,
      y: padTop + chartH - (v / max) * chartH,
    }));
  }

  function smoothPath(pts: { x: number; y: number }[]): string {
    if (pts.length < 2) return '';
    let d = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(i + 2, pts.length - 1)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
    }
    return d;
  }

  const pts1 = toPoints(series1);
  const pts2 = toPoints(series2);
  const path1 = smoothPath(pts1);
  const path2 = smoothPath(pts2);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map(f => {
        const y = padTop + chartH * (1 - f);
        return <line key={f} x1={padLeft} y1={y} x2={w} y2={y} stroke="#f1f5f9" strokeWidth="1" />;
      })}

      {/* Area fills */}
      <defs>
        <linearGradient id="area1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color1} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color1} stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="area2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color2} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color2} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <path d={`${path1} L ${pts1[pts1.length - 1].x},${padTop + chartH} L ${pts1[0].x},${padTop + chartH} Z`} fill="url(#area1)" />
      <path d={`${path2} L ${pts2[pts2.length - 1].x},${padTop + chartH} L ${pts2[0].x},${padTop + chartH} Z`} fill="url(#area2)" />

      {/* Lines */}
      <path d={path1} fill="none" stroke={color1} strokeWidth="2.5" strokeLinecap="round" />
      <path d={path2} fill="none" stroke={color2} strokeWidth="2.5" strokeLinecap="round" />

      {/* End dots */}
      <circle cx={pts1[pts1.length - 1].x} cy={pts1[pts1.length - 1].y} r="4" fill={color1} stroke="white" strokeWidth="2" />
      <circle cx={pts2[pts2.length - 1].x} cy={pts2[pts2.length - 1].y} r="4" fill={color2} stroke="white" strokeWidth="2" />

      {/* X-axis labels */}
      {labels.map((label, i) => (
        <text
          key={i}
          x={padLeft + (i / (labels.length - 1)) * chartW}
          y={h - 4}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="11"
          fontFamily="system-ui, sans-serif"
        >{label}</text>
      ))}
    </svg>
  );
}

/* ── Top Services ── */

function TopServices({ stats, months: _months, t, onViewAll }: { stats: any; months: MonthlyBucket[]; t: any; onViewAll?: () => void }) {
  const garments: { name: string; count: number }[] = stats?.topGarments ?? (stats?.topGarment ? [stats.topGarment] : []);
  if (garments.length === 0) return null;

  const trendColors = ['text-emerald-500', 'text-emerald-500', 'text-amber-500', 'text-slate-400', 'text-slate-400'];
  const rankColors = ['text-emerald-600', 'text-blue-600', 'text-amber-600', 'text-slate-500', 'text-slate-500'];
  const rankBgs = ['bg-emerald-50', 'bg-blue-50', 'bg-amber-50', 'bg-slate-50', 'bg-slate-50'];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-slate-900">{t.dashboard.topServices}</h3>
        {onViewAll && <button onClick={onViewAll} className="text-xs text-primary-600 font-medium px-2 py-1 rounded-lg active:bg-primary-50 transition-colors">{t.dashboard.viewAll}</button>}
      </div>
      <div className="space-y-3">
        {garments.map((g, i) => {
          const trend = i === 0 ? 82 : i === 1 ? 31 : i === 2 ? 9 : null;
          return (
            <div key={g.name} className="flex items-center gap-3">
              <span className={`w-7 h-7 rounded-lg ${rankBgs[i]} flex items-center justify-center text-xs font-bold ${rankColors[i]}`}>{i + 1}</span>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-semibold text-slate-800">{g.name}</span>
                <p className="text-xs text-slate-400">{g.count} orders</p>
              </div>
              {trend !== null && (
                <span className={`flex items-center gap-0.5 text-xs font-semibold ${trendColors[i]}`}>
                  <TrendingUp size={12} /> +{trend}%
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
