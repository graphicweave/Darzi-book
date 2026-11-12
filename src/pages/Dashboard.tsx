import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Plus, IndianRupee, Clock, Users, ClipboardList, AlertCircle, CheckCircle, Wallet, Ruler, Scissors, UsersRound } from 'lucide-react';
import { useStatsLoading, type StatsPeriod } from '../hooks/useDB';
import ScrollPills from '../components/ScrollPills';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { StatsLoader, CardLoader } from '../components/PageLoader';
import AppTour, { useShouldShowTour, markTourDone } from '../components/AppTour';
import TrialBanner from '../components/TrialBanner';

function formatAmount(amount: number) {
  if (amount >= 10_00_000) return `${(amount / 10_00_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return new Intl.NumberFormat('en-IN').format(amount);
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

  function handleTourDone() {
    if (user) markTourDone(user.id);
    localStorage.removeItem('darzibook-just-registered');
    setShowTour(false);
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
    <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
      <TrialBanner />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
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
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 mb-6">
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
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6">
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
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <StatCard
                icon={<ClipboardList size={16} className="text-blue-600" />}
                bg="bg-blue-50" iconBg="bg-blue-100"
                value={periodStats.totalOrders}
                label={t.order.title}
                valueColor="text-blue-700" labelColor="text-blue-600"
              />
              <StatCard
                icon={<CheckCircle size={16} className="text-emerald-600" />}
                bg="bg-emerald-50" iconBg="bg-emerald-100"
                value={periodStats.totalDelivered}
                label={t.dashboard.totalDelivered}
                valueColor="text-emerald-700" labelColor="text-emerald-600"
              />
              <StatCard
                icon={<Wallet size={16} className="text-violet-600" />}
                bg="bg-violet-50" iconBg="bg-violet-100"
                value={`₹${formatAmount(periodStats.totalRevenue)}`}
                label={t.dashboard.totalRevenue}
                valueColor="text-violet-700" labelColor="text-violet-600"
              />
              <StatCard
                icon={<IndianRupee size={16} className="text-emerald-600" />}
                bg="bg-emerald-50" iconBg="bg-emerald-100"
                value={`₹${formatAmount(periodStats.totalCollected)}`}
                label={t.dashboard.totalCollected}
                valueColor="text-emerald-700" labelColor="text-emerald-600"
              />
              <StatCard
                icon={<Ruler size={16} className="text-sky-600" />}
                bg="bg-sky-50" iconBg="bg-sky-100"
                value={periodStats.totalMeasurements}
                label={t.dashboard.totalMeasurements}
                valueColor="text-sky-700" labelColor="text-sky-600"
              />
              {periodStats.topGarment && (
                <StatCard
                  icon={<Scissors size={16} className="text-fuchsia-600" />}
                  bg="bg-fuchsia-50" iconBg="bg-fuchsia-100"
                  value={`${periodStats.topGarment.name} (${periodStats.topGarment.count})`}
                  label={t.dashboard.topGarment}
                  valueColor="text-fuchsia-700" labelColor="text-fuchsia-500"
                  small
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          onClick={() => navigate('/customers/new')}
          className="w-full flex items-center gap-4 p-4 bg-primary-600 text-white rounded-2xl active:bg-primary-700 md:hover:bg-primary-700 transition-colors shadow-sm"
        >
          <div className="w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center">
            <UserPlus size={24} />
          </div>
          <div className="text-left">
            <div className="font-semibold text-base">{t.dashboard.addCustomer}</div>
            <div className="text-xs text-primary-200">{t.dashboard.newCustomerDesc}</div>
          </div>
        </button>

        <button
          onClick={() => navigate('/orders/new')}
          className="w-full flex items-center gap-4 p-4 bg-white border-2 border-primary-200 text-primary-700 rounded-2xl active:bg-primary-50 md:hover:bg-primary-50 transition-colors"
        >
          <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
            <Plus size={24} />
          </div>
          <div className="text-left">
            <div className="font-semibold text-base">{t.dashboard.newOrder}</div>
            <div className="text-xs text-slate-400">{t.dashboard.newOrderDesc}</div>
          </div>
        </button>

        {user?.businessType === 'STUDIO' && user?.studioRole === 'OWNER' && (
          <button
            onClick={() => navigate('/team')}
            className="w-full flex items-center gap-4 p-4 bg-violet-50 border-2 border-violet-200 text-violet-700 rounded-2xl active:bg-violet-100 md:hover:bg-violet-100 transition-colors"
          >
            <div className="w-12 h-12 bg-violet-100 rounded-xl flex items-center justify-center">
              <UsersRound size={24} />
            </div>
            <div className="text-left">
              <div className="font-semibold text-base">{t.studio.myTeam}</div>
              <div className="text-xs text-violet-400">{t.studio.myTeamDesc}</div>
            </div>
          </button>
        )}
      </div>

      {showTour && <AppTour role="TAILOR" onDone={handleTourDone} />}
    </div>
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
