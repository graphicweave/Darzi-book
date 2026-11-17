import { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Users,
  CalendarDays,
  CalendarRange,
  Globe,
  Smartphone,
  Monitor,
  Loader2,
  AlertCircle,
  RefreshCw,
  Phone,
  MapPin,
  Wifi,
} from 'lucide-react';
import { adminApi } from '../../api/adminClient';

interface DeviceInfo {
  os: string;
  browser: string;
}

interface ActiveUser {
  id: number;
  name: string;
  phone: string;
  role: string;
  shopName: string | null;
  lastActiveAt: string;
  device: DeviceInfo;
  ip: string | null;
  location: string | null;
}

interface AnalyticsData {
  stats: {
    activeNow: number;
    activeToday: number;
    activeWeek: number;
    activeMonth: number;
    totalUsers: number;
  };
  activeUsers: ActiveUser[];
}

const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

function deviceIcon(os: string) {
  if (os === 'iOS' || os === 'Android') return Smartphone;
  return Monitor;
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bg: string;
  pulse?: boolean;
}

function StatCard({ label, value, icon: Icon, color, bg, pulse }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${bg}`}>
        <Icon size={20} className={color} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <div className="flex items-center gap-2">
          <p className="text-xl font-bold text-slate-800 leading-tight">
            {value.toLocaleString('en-IN')}
          </p>
          {pulse && value > 0 && (
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminUserAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await adminApi('/api/admin/user-analytics');
      setData(res);
      setError(false);
    } catch {
      if (!silent) setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), 60_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={32} className="text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-500">
        <AlertCircle size={40} className="text-rose-400 mb-3" />
        <p className="font-semibold">Failed to load analytics</p>
        <button
          onClick={() => fetchData()}
          className="mt-3 text-sm text-emerald-600 hover:underline"
        >
          Retry
        </button>
      </div>
    );
  }

  const { stats, activeUsers } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">User Analytics</h1>
        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          label="Active Now"
          value={stats.activeNow}
          icon={Activity}
          color="text-emerald-600"
          bg="bg-emerald-50"
          pulse
        />
        <StatCard
          label="Today"
          value={stats.activeToday}
          icon={CalendarDays}
          color="text-blue-600"
          bg="bg-blue-50"
        />
        <StatCard
          label="This Week"
          value={stats.activeWeek}
          icon={CalendarRange}
          color="text-violet-600"
          bg="bg-violet-50"
        />
        <StatCard
          label="This Month"
          value={stats.activeMonth}
          icon={Globe}
          color="text-amber-600"
          bg="bg-amber-50"
        />
        <StatCard
          label="All Time"
          value={stats.totalUsers}
          icon={Users}
          color="text-slate-600"
          bg="bg-slate-100"
        />
      </div>

      {/* Active users list */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity size={18} className="text-emerald-500" />
          <h2 className="text-sm font-bold text-slate-700">
            Currently Active Users
          </h2>
          {stats.activeNow > 0 && (
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">
              {stats.activeNow} online
            </span>
          )}
        </div>

        {activeUsers.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">
            No active users right now
          </p>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-hidden rounded-lg border border-slate-100">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left px-4 py-2.5 text-slate-500 font-medium">User</th>
                    <th className="text-center px-4 py-2.5 text-slate-500 font-medium">Role</th>
                    <th className="text-left px-4 py-2.5 text-slate-500 font-medium">Device</th>
                    <th className="text-left px-4 py-2.5 text-slate-500 font-medium">Location</th>
                    <th className="text-right px-4 py-2.5 text-slate-500 font-medium">Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {activeUsers.map(u => {
                    const DeviceIcon = deviceIcon(u.device.os);
                    return (
                      <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">{u.name}</div>
                          <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                            <Phone size={10} />
                            {u.phone}
                            {u.shopName && (
                              <>
                                <span className="mx-1">·</span>
                                <span>{u.shopName}</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.role === 'TAILOR'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <DeviceIcon size={14} className="text-slate-400" />
                            <span className="text-xs">
                              {u.device.os} · {u.device.browser}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {u.location ? (
                            <div className="flex items-center gap-1 text-xs text-slate-600">
                              <MapPin size={12} className="text-slate-400 shrink-0" />
                              <span className="truncate max-w-[180px]">{u.location}</span>
                            </div>
                          ) : u.ip ? (
                            <div className="flex items-center gap-1 text-xs text-slate-400">
                              <Wifi size={12} className="shrink-0" />
                              <span>{u.ip}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-400">
                          {relativeTime(u.lastActiveAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-2">
              {activeUsers.map(u => {
                const DeviceIcon = deviceIcon(u.device.os);
                return (
                  <div key={u.id} className="border border-slate-100 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          u.role === 'TAILOR' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-800 truncate">{u.name}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                              u.role === 'TAILOR' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {u.role}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                            <Phone size={9} />
                            {u.phone}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">{relativeTime(u.lastActiveAt)}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <div className="flex items-center gap-1">
                        <DeviceIcon size={12} className="text-slate-400" />
                        {u.device.os} · {u.device.browser}
                      </div>
                      {u.location && (
                        <div className="flex items-center gap-1">
                          <MapPin size={12} className="text-slate-400 shrink-0" />
                          <span className="truncate">{u.location}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
