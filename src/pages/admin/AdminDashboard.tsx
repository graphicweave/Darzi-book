import { useState, useEffect } from 'react';
import {
  Scissors,
  Users,
  ClipboardList,
  Ruler,
  UserCheck,
  IndianRupee,
  TrendingUp,
  AlertCircle,
  Loader2,
  UserPlus,
  Phone,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { adminApi } from '../../api/adminClient';
import ScrollPills from '../../components/ScrollPills';

/* ---------- types ---------- */

interface Stats {
  totalTailors: number;
  totalCustomers: number;
  totalOrders: number;
  totalMeasurements: number;
  totalSubscriptionRevenue: number;
  totalSubscriptionCount: number;
  activeSubscriptions: number;
  totalOrderRevenue: number;
  totalPaymentsCollected: number;
  pendingPayments: number;
  subscriptionsByPlan: Record<string, { count: number; revenue: number }>;
  ordersByStatus: Record<string, number>;
  registrationsByMonth: { month: string; tailors: number; customers: number }[];
  recentActivity: { type: string; description: string; time: string }[];
}

interface RevenueChart {
  months: { month: string; subscriptionRevenue: number; orderRevenue: number }[];
}

interface CustomerOverview {
  totalCustomerRecords: number;
  avgCustomersPerTailor: number;
  topTailors: { name: string; shopName: string | null; customerCount: number }[];
}

interface RecentUser {
  id: number;
  name: string;
  phone: string;
  role: string;
  shopName: string | null;
  createdAt: string;
}

/* ---------- helpers ---------- */

const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const indianNum = (n: number) => n.toLocaleString('en-IN');

const formatMonth = (raw: string) => {
  const d = new Date(raw + '-01');
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

/* ---------- color maps ---------- */

const ORDER_STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  cutting: '#3b82f6',
  stitching: '#a855f7',
  ready: '#10b981',
  delivered: '#64748b',
};

const PLAN_COLORS: Record<string, string> = {
  MONTHLY: '#3b82f6',
  YEARLY: '#10b981',
  PENDING: '#fbbf24',
};

const ACTIVITY_DOT: Record<string, string> = {
  subscription: 'bg-emerald-500',
  order: 'bg-blue-500',
  customer: 'bg-purple-500',
};

/* ---------- KPI card ---------- */

interface KpiProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}

function KpiCard({ label, value, icon: Icon, iconBg, iconColor }: KpiProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon size={20} className={iconColor} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 font-medium truncate">{label}</p>
        <p className="text-lg font-bold text-slate-800 leading-tight">{value}</p>
      </div>
    </div>
  );
}

/* ---------- custom tooltip ---------- */

function RupeesTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-lg p-3 text-xs">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} style={{ color: entry.color }}>
          {entry.name}: {rupees(entry.value * 100)}
        </p>
      ))}
    </div>
  );
}

/* ---------- main component ---------- */

type Period = 'month' | 'year' | 'all';

export default function AdminDashboard() {
  const [period, setPeriod] = useState<Period>('all');
  const [stats, setStats] = useState<Stats | null>(null);
  const [revenue, setRevenue] = useState<RevenueChart | null>(null);
  const [customers, setCustomers] = useState<CustomerOverview | null>(null);
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [recentUsersFilter, setRecentUsersFilter] = useState<'' | 'TAILOR' | 'CUSTOMER'>('');
  const [recentUsersLoading, setRecentUsersLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const periodParam = period === 'all' ? '' : `?period=${period}`;
    const isInitial = !stats;
    if (isInitial) setLoading(true);
    const fetches: Promise<any>[] = [adminApi(`/api/admin/stats${periodParam}`)];
    if (isInitial) {
      fetches.push(
        adminApi('/api/admin/revenue-chart'),
        adminApi('/api/admin/customers-overview'),
        adminApi('/api/admin/recent-users'),
      );
    }
    Promise.all(fetches)
      .then(([s, r, c, u]) => {
        setStats(s);
        if (r) setRevenue(r);
        if (c) setCustomers(c);
        if (u) setRecentUsers(u.data);
      })
      .catch(() => { if (isInitial) setError(true); })
      .finally(() => setLoading(false));
  }, [period]);

  useEffect(() => {
    if (!stats) return;
    setRecentUsersLoading(true);
    const params = recentUsersFilter ? `?role=${recentUsersFilter}` : '';
    adminApi(`/api/admin/recent-users${params}`)
      .then(res => setRecentUsers(res.data))
      .catch(() => {})
      .finally(() => setRecentUsersLoading(false));
  }, [recentUsersFilter]);

  /* ---------- derived data ---------- */

  // Orders by status pie data
  const orderStatusData = stats ? Object.entries(stats.ordersByStatus).map(([name, value]) => ({
    name,
    value,
    color: ORDER_STATUS_COLORS[name] || '#94a3b8',
  })) : [];
  const totalOrdersCount = orderStatusData.reduce((s, d) => s + d.value, 0);

  // Subscriptions by plan pie data
  const planData = stats ? Object.entries(stats.subscriptionsByPlan).map(([name, data]) => ({
    name,
    value: data.count,
    revenue: data.revenue,
    color: PLAN_COLORS[name] || '#94a3b8',
  })) : [];

  // Revenue chart data (convert paise to rupees)
  const revenueData = (revenue?.months || []).map((m) => ({
    month: formatMonth(m.month),
    subscription: m.subscriptionRevenue / 100,
    order: m.orderRevenue / 100,
  }));

  // Registrations data
  const registrationData = stats ? stats.registrationsByMonth.map((r) => ({
    month: formatMonth(r.month),
    tailors: r.tailors,
    customers: r.customers,
  })) : [];

  // Top tailors max for bar
  const maxCustomerCount = customers?.topTailors.length
    ? Math.max(...customers.topTailors.map((t) => t.customerCount))
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <ScrollPills
          options={[
            { key: 'all' as Period, label: 'All Time' },
            { key: 'month' as Period, label: 'This Month' },
            { key: 'year' as Period, label: 'This Year' },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <Loader2 size={32} className="text-emerald-500 animate-spin" />
        </div>
      ) : (error || !stats) ? (
        <div className="flex flex-col items-center justify-center py-32 text-slate-500">
          <AlertCircle size={40} className="text-rose-400 mb-3" />
          <p className="font-semibold">Failed to load dashboard data</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 text-sm text-emerald-600 hover:underline"
          >
            Retry
          </button>
        </div>
      ) : (<>
      {/* ===== Row 1: KPI Cards ===== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Total Tailors"
          value={indianNum(stats.totalTailors)}
          icon={Scissors}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <KpiCard
          label="Total Customers"
          value={indianNum(stats.totalCustomers)}
          icon={Users}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <KpiCard
          label="Total Orders"
          value={indianNum(stats.totalOrders)}
          icon={ClipboardList}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
        />
        <KpiCard
          label="Total Measurements"
          value={indianNum(stats.totalMeasurements)}
          icon={Ruler}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
        <KpiCard
          label="Active Subscriptions"
          value={indianNum(stats.activeSubscriptions)}
          icon={UserCheck}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <KpiCard
          label="Subscription Revenue"
          value={rupees(stats.totalSubscriptionRevenue)}
          icon={IndianRupee}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
        />
        <KpiCard
          label="Order Revenue"
          value={rupees(stats.totalOrderRevenue)}
          icon={TrendingUp}
          iconBg="bg-violet-50"
          iconColor="text-violet-600"
        />
        <KpiCard
          label="Pending Payments"
          value={rupees(stats.pendingPayments)}
          icon={AlertCircle}
          iconBg="bg-rose-50"
          iconColor="text-rose-600"
        />
      </div>

      {/* ===== Row 2: Donut Charts ===== */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Orders by Status */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-4">Orders by Status</h2>
          {orderStatusData.length > 0 ? (
            <>
              <div className="flex justify-center">
                <div className="relative w-52 h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={orderStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {orderStatusData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: unknown, name: unknown) => [Number(value), String(name)]}
                        contentStyle={{ fontSize: 12, borderRadius: 8 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-bold text-slate-800">{indianNum(totalOrdersCount)}</span>
                    <span className="text-[10px] text-slate-400 font-medium">ORDERS</span>
                  </div>
                </div>
              </div>
              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-4">
                {orderStatusData.map((d) => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="capitalize">{d.name}</span>
                    <span className="font-semibold">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 text-center py-8">No order data</p>
          )}
        </div>

        {/* Subscriptions by Plan */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-4">Subscriptions by Plan</h2>
          {planData.length > 0 ? (
            <>
              <div className="flex justify-center">
                <div className="relative w-52 h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={planData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {planData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: unknown, name: unknown) => [Number(value), String(name)]}
                        contentStyle={{ fontSize: 12, borderRadius: 8 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-bold text-slate-800">
                      {indianNum(planData.reduce((s, d) => s + d.value, 0))}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">SUBS</span>
                  </div>
                </div>
              </div>
              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-4">
                {planData.map((d) => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span>{d.name}</span>
                    <span className="font-semibold">{d.value}</span>
                    <span className="text-slate-400">({rupees(d.revenue)})</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 text-center py-8">No subscription data</p>
          )}
        </div>
      </div>

      {/* ===== Row 3: Revenue Trend ===== */}
      {revenueData.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-4">Revenue Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenueData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
              />
              <Tooltip content={<RupeesTooltip />} />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 12 }}
              />
              <Bar dataKey="subscription" name="Subscription" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="order" name="Order" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ===== Row 4: Registrations by Month ===== */}
      {registrationData.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-4">Registrations by Month</h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={registrationData}>
              <defs>
                <linearGradient id="gradTailors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradCustomers" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey="tailors"
                name="Tailors"
                stackId="1"
                stroke="#10b981"
                fill="url(#gradTailors)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="customers"
                name="Customers"
                stackId="1"
                stroke="#3b82f6"
                fill="url(#gradCustomers)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ===== Row 5: Recent Users ===== */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <UserPlus size={18} className="text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-700">Recent Users</h2>
          </div>
          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
            {([['', 'All'], ['TAILOR', 'Tailors'], ['CUSTOMER', 'Customers']] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setRecentUsersFilter(val as any)}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  recentUsersFilter === val
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {recentUsersLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 size={20} className="text-indigo-400 animate-spin" />
          </div>
        ) : recentUsers.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">No users found</p>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-hidden rounded-lg border border-slate-100">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left px-4 py-2.5 text-slate-500 font-medium">Name</th>
                    <th className="text-left px-4 py-2.5 text-slate-500 font-medium">Phone</th>
                    <th className="text-center px-4 py-2.5 text-slate-500 font-medium">Role</th>
                    <th className="text-left px-4 py-2.5 text-slate-500 font-medium">Shop</th>
                    <th className="text-right px-4 py-2.5 text-slate-500 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUsers.map(u => (
                    <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{u.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{u.phone}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          u.role === 'TAILOR'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{u.shopName || '—'}</td>
                      <td className="px-4 py-2.5 text-right text-slate-400 text-xs">{relativeTime(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile cards */}
            <div className="md:hidden space-y-2">
              {recentUsers.map(u => (
                <div key={u.id} className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    u.role === 'TAILOR' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800 truncate">{u.name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                        u.role === 'TAILOR' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {u.role}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                      <Phone size={10} />
                      <span>{u.phone}</span>
                      <span className="mx-1">·</span>
                      <span>{relativeTime(u.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ===== Row 6: Top Tailors + Recent Activity ===== */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Top Tailors */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-1">Top Tailors</h2>
          {customers && customers.topTailors.length > 0 ? (
            <>
              <p className="text-xs text-slate-400 mb-4">
                Avg {customers.avgCustomersPerTailor.toFixed(1)} customers per tailor
              </p>
              <div className="space-y-3">
                {customers.topTailors.map((t, i) => {
                  const pct = Math.round((t.customerCount / maxCustomerCount) * 100);
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-slate-700">{t.name}</span>
                          {t.shopName && (
                            <span className="text-xs text-slate-400 ml-2">{t.shopName}</span>
                          )}
                        </div>
                        <span className="text-sm font-bold text-emerald-600 shrink-0 ml-2">
                          {t.customerCount}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 text-center py-8 mt-3">No tailor data</p>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-4">Recent Activity</h2>
          {stats.recentActivity && stats.recentActivity.length > 0 ? (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {stats.recentActivity.slice(0, 10).map((a, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${ACTIVITY_DOT[a.type] || 'bg-slate-400'}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-700 leading-snug">{a.description}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{relativeTime(a.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-8">No recent activity</p>
          )}
        </div>
      </div>
      </>)}
    </div>
  );
}
