import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Plus, IndianRupee, Clock, Users, ClipboardList, AlertCircle, CheckCircle, Wallet, Ruler, Scissors, Search, Bell, TrendingUp, ChevronDown } from 'lucide-react';
import { useStatsLoading, type StatsPeriod } from '../hooks/useDB';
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

export default function Dashboard() {
  const [period, setPeriod] = useState<StatsPeriod>('all');
  const { data: stats, loading } = useStatsLoading();
  const { data: periodStats } = useStatsLoading(period);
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
        {/* Header */}
        <div className="px-5 pt-6 pb-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{getGreeting()}, {user?.name?.split(' ')[0] || ''}</h1>
              <p className="text-xs text-slate-400 mt-0.5">{formatTodayDate()} · DarziBook</p>
            </div>
            <button className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
              <Bell size={18} className="text-slate-600" />
            </button>
          </div>

          {/* Search */}
          <form onSubmit={e => { e.preventDefault(); handleSearch(); }} className="mt-4">
            <div className="relative">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search customers or orders"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
              />
            </div>
          </form>
        </div>

        <div className="px-5">
          <TrialBanner />

          {/* Revenue Card */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-2xl font-bold text-slate-900">₹{formatAmount(periodStats?.totalRevenue ?? stats?.totalRevenue ?? 0)}</span>
              <button
                onClick={() => setPeriod(p => p === 'all' ? 'month' : p === 'month' ? 'year' : 'all')}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-medium text-slate-600"
              >
                {period === 'all' ? t.dashboard.allTime : period === 'month' ? t.dashboard.thisMonth : t.dashboard.thisYear}
                <ChevronDown size={14} />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500">{t.dashboard.totalRevenue}</span>
              <TrendingUp size={12} className="text-emerald-500" />
            </div>
          </div>

          {/* Quick Actions — horizontal row */}
          <h3 className="text-sm font-bold text-slate-700 mb-3">{t.dashboard.quickActions || 'Quick Actions'}</h3>
          <div className="flex gap-3 mb-5">
            <QuickAction
              icon={<UserPlus size={20} className="text-primary-600" />}
              label={t.dashboard.addCustomer}
              onClick={() => navigate('/customers/new')}
            />
            <QuickAction
              icon={<ClipboardList size={20} className="text-primary-600" />}
              label={t.dashboard.newOrder}
              onClick={() => navigate('/orders/new')}
            />
            <QuickAction
              icon={<Scissors size={20} className="text-primary-600" />}
              label={t.settings?.garments || 'New Service'}
              onClick={() => navigate('/settings')}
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
          <OrderPipeline stats={stats} t={t} />

          {/* Top Services */}
          <TopServices stats={periodStats ?? stats} t={t} />
        </div>
      </div>

      {/* Desktop view */}
      <div className="hidden md:block px-0 pt-8">
        <TrialBanner />

        {/* Quick actions */}
        <div className="flex gap-3 mb-5">
          <button
            onClick={() => navigate('/customers/new')}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl active:bg-primary-700 md:hover:bg-primary-700 transition-colors shadow-sm font-semibold text-sm"
          >
            <UserPlus size={18} />
            {t.dashboard.addCustomer}
          </button>
          <button
            onClick={() => navigate('/orders/new')}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-white border-2 border-primary-200 text-primary-700 rounded-xl active:bg-primary-50 md:hover:bg-primary-50 transition-colors font-semibold text-sm"
          >
            <Plus size={18} />
            {t.dashboard.newOrder}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard icon={<Users size={16} className="text-primary-700" />} bg="bg-primary-50" iconBg="bg-primary-100" value={stats?.totalCustomers ?? 0} label={t.dashboard.customers} valueColor="text-primary-800" labelColor="text-primary-600" />
          <StatCard icon={<Clock size={16} className="text-amber-600" />} bg="bg-amber-50" iconBg="bg-amber-100" value={stats?.pendingOrders ?? 0} label={t.dashboard.inProgress} valueColor="text-amber-700" labelColor="text-amber-600" />
          <StatCard icon={<ClipboardList size={16} className="text-blue-600" />} bg="bg-blue-50" iconBg="bg-blue-100" value={stats?.readyOrders ?? 0} label={t.dashboard.ready} valueColor="text-blue-700" labelColor="text-blue-600" />
          <StatCard icon={<IndianRupee size={16} className="text-rose-500" />} bg="bg-rose-50" iconBg="bg-rose-100" value={`₹${formatAmount(stats?.pendingAmount ?? 0)}`} label={t.dashboard.pendingAmount} valueColor="text-rose-600" labelColor="text-rose-500" />
        </div>

        {stats?.overdueCount != null && stats.overdueCount > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle size={18} className="text-rose-600" />
              <span className="text-sm font-semibold text-rose-700">{t.dashboard.overdue}</span>
            </div>
            <p className="text-sm text-rose-600">{t.dashboard.ordersOverdue.replace('{count}', String(stats.overdueCount))}</p>
          </div>
        )}

        {stats?.dueTodayCount != null && stats.dueTodayCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle size={18} className="text-amber-600" />
              <span className="text-sm font-semibold text-amber-700">{t.dashboard.dueToday}</span>
            </div>
            <p className="text-sm text-amber-600">{t.dashboard.ordersDueToday.replace('{count}', String(stats.dueTodayCount))}</p>
          </div>
        )}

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

function QuickAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 flex flex-col items-center gap-2 p-3 bg-white rounded-2xl border border-slate-100 active:bg-slate-50 transition-colors relative"
    >
      <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center relative">
        {icon}
        <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary-600 flex items-center justify-center">
          <Plus size={10} className="text-white" strokeWidth={3} />
        </div>
      </div>
      <span className="text-xs font-semibold text-slate-700 text-center leading-tight">{label}</span>
    </button>
  );
}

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
      <div className={`${small ? 'text-sm truncate' : 'text-2xl'} font-bold ${valueColor}`}>{value}</div>
      <div className={`text-xs ${labelColor} font-medium`}>{label}</div>
    </div>
  );
}

const PIPELINE_COLORS = {
  pending: { bg: 'bg-amber-100', dot: 'bg-amber-500', bar: 'bg-amber-400' },
  cutting: { bg: 'bg-blue-100', dot: 'bg-blue-500', bar: 'bg-blue-400' },
  stitching: { bg: 'bg-violet-100', dot: 'bg-violet-500', bar: 'bg-violet-400' },
  ready: { bg: 'bg-emerald-100', dot: 'bg-emerald-500', bar: 'bg-emerald-400' },
};

function OrderPipeline({ stats, t }: { stats: any; t: any }) {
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
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-slate-800">Order pipeline</h3>
        <span className="text-xs text-slate-500">{total} orders in queue</span>
      </div>

      {/* Stacked bar */}
      <div className="flex h-2.5 rounded-full overflow-hidden mb-4 bg-slate-100">
        {segments.map(s => s.count > 0 && (
          <div
            key={s.key}
            className={`${PIPELINE_COLORS[s.key].bar} transition-all`}
            style={{ width: `${(s.count / total) * 100}%` }}
          />
        ))}
      </div>

      {/* Status cards grid */}
      <div className="grid grid-cols-4 gap-2">
        {segments.map(s => (
          <div key={s.key} className={`${PIPELINE_COLORS[s.key].bg} rounded-xl p-2.5 text-center`}>
            <div className="text-lg font-bold text-slate-800">{s.count}</div>
            <div className="flex items-center justify-center gap-1">
              <div className={`w-1.5 h-1.5 rounded-full ${PIPELINE_COLORS[s.key].dot}`} />
              <span className="text-[10px] font-medium text-slate-600">{s.label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TopServices({ stats, t }: { stats: any; t: any }) {
  const garments: { name: string; count: number }[] = stats?.topGarments ?? (stats?.topGarment ? [stats.topGarment] : []);
  if (garments.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-5">
      <h3 className="text-sm font-bold text-slate-800 mb-3">Top services</h3>
      <div className="space-y-3">
        {garments.map((g, i) => (
          <div key={g.name} className="flex items-center gap-3">
            <span className="w-5 text-xs font-bold text-slate-400 text-right">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <span className="text-sm font-semibold text-slate-800">{g.name}</span>
            </div>
            <span className="text-xs text-slate-500">{g.count} orders</span>
          </div>
        ))}
      </div>
    </div>
  );
}
