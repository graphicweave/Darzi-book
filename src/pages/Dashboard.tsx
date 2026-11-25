import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Plus, IndianRupee, Clock, Users, ClipboardList, AlertCircle, CheckCircle, Wallet, Ruler, Scissors, Search, Settings } from 'lucide-react';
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
  if (h < 12) return 'Good Morning!';
  if (h < 17) return 'Good Afternoon!';
  return 'Good Evening!';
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
      <div className="md:hidden">
        {/* Top section with green gradient */}
        <div className="relative bg-gradient-to-b from-primary-50/80 to-white pb-4">
          <MeasuringTape />

          <div className="relative z-10 px-5 pt-6">
            <h1 className="text-[26px] font-extrabold text-slate-900 leading-tight">{getGreeting()}</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {user?.shopName || user?.name || t.app.tagline}
            </p>
          </div>

          {/* Search */}
          <div className="relative z-10 px-5 mt-5">
            <form onSubmit={e => { e.preventDefault(); handleSearch(); }}>
              <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={t.customer.searchPlaceholder || 'Search'}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
                />
              </div>
            </form>
          </div>
        </div>

        <div className="px-5 pb-4">
          <TrialBanner />

          {/* Quick Actions */}
          <h3 className="text-sm font-bold text-slate-700 mb-3 mt-2">{t.dashboard.quickActions || 'Quick Actions'}</h3>
          <div className="grid grid-cols-2 gap-3 mb-5">
            <QuickAction
              icon={<UserPlus size={22} className="text-primary-600" />}
              label={t.dashboard.addCustomer}
              onClick={() => navigate('/customers/new')}
            />
            <QuickAction
              icon={<ClipboardList size={22} className="text-primary-600" />}
              label={t.dashboard.newOrder}
              onClick={() => navigate('/orders/new')}
            />
            <QuickAction
              icon={<Settings size={22} className="text-primary-600" />}
              label={t.settings.garments || 'Add Service'}
              onClick={() => navigate('/settings')}
            />
            <QuickAction
              icon={<Plus size={22} className="text-primary-600" />}
              label={t.dashboard.newOrder}
              onClick={() => navigate('/orders/new')}
            />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <StatCard
              icon={<Users size={16} className="text-primary-700" />}
              bg="bg-primary-50" iconBg="bg-primary-100"
              value={stats?.totalCustomers ?? 0}
              label={t.dashboard.customers}
              valueColor="text-primary-800" labelColor="text-primary-600"
            />
            <StatCard
              icon={<Clock size={16} className="text-amber-600" />}
              bg="bg-amber-50" iconBg="bg-amber-100"
              value={stats?.pendingOrders ?? 0}
              label={t.dashboard.inProgress}
              valueColor="text-amber-700" labelColor="text-amber-600"
            />
            <StatCard
              icon={<ClipboardList size={16} className="text-blue-600" />}
              bg="bg-blue-50" iconBg="bg-blue-100"
              value={stats?.readyOrders ?? 0}
              label={t.dashboard.ready}
              valueColor="text-blue-700" labelColor="text-blue-600"
            />
            <StatCard
              icon={<IndianRupee size={16} className="text-rose-500" />}
              bg="bg-rose-50" iconBg="bg-rose-100"
              value={`₹${formatAmount(stats?.pendingAmount ?? 0)}`}
              label={t.dashboard.pendingAmount}
              valueColor="text-rose-600" labelColor="text-rose-500"
            />
          </div>

          {stats?.overdueCount != null && stats.overdueCount > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 mb-5">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle size={18} className="text-rose-600" />
                <span className="text-sm font-semibold text-rose-700">{t.dashboard.overdue}</span>
              </div>
              <p className="text-sm text-rose-600">
                {t.dashboard.ordersOverdue.replace('{count}', String(stats.overdueCount))}
              </p>
            </div>
          )}

          {stats?.dueTodayCount != null && stats.dueTodayCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle size={18} className="text-amber-600" />
                <span className="text-sm font-semibold text-amber-700">{t.dashboard.dueToday}</span>
              </div>
              <p className="text-sm text-amber-600">
                {t.dashboard.ordersDueToday.replace('{count}', String(stats.dueTodayCount))}
              </p>
            </div>
          )}

          {/* Business Overview */}
          {stats && (stats.totalOrders > 0 || stats.totalMeasurements > 0) && (
            <div className="mb-5">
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
                <div className="grid grid-cols-2 gap-3">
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
      className="flex flex-col items-start gap-3 p-4 bg-white rounded-2xl border border-slate-100 active:bg-slate-50 transition-colors text-left relative"
    >
      <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
        {icon}
      </div>
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
        <Plus size={14} className="text-slate-500" />
      </div>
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
