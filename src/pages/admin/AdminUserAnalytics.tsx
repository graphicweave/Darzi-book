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
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { adminApi } from '../../api/adminClient';

interface DeviceInfo {
  os: string;
  osVersion: string;
  browser: string;
  browserVersion: string;
  model: string;
  raw: string;
}

interface LocationInfo {
  city?: string;
  region?: string;
  country?: string;
  isp?: string | null;
  lat?: number | null;
  lon?: number | null;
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
  location: LocationInfo | null;
}

interface PlatformStats {
  android: number;
  ios: number;
  web: number;
}

interface AnalyticsData {
  stats: {
    activeNow: number;
    activeToday: number;
    activeWeek: number;
    activeMonth: number;
    totalUsers: number;
  };
  platformStats: PlatformStats;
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

function compactNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
  return n.toLocaleString('en-IN');
}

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
            {compactNum(value)}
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

  const stats = data?.stats;
  const platformStats = data?.platformStats;
  const activeUsers = data?.activeUsers ?? [];
  if (!stats) return <div className="p-8 text-center text-slate-400">Loading...</div>;

  const mobileTotal = platformStats ? platformStats.android + platformStats.ios : 0;
  const platformData = platformStats ? [
    { name: 'Android', value: platformStats.android, color: '#10b981' },
    { name: 'iOS', value: platformStats.ios, color: '#3b82f6' },
    { name: 'Web', value: platformStats.web, color: '#8b5cf6' },
  ].filter(d => d.value > 0) : [];
  const platformTotal = platformStats ? platformStats.android + platformStats.ios + platformStats.web : 0;

  const mobileBreakdown = platformStats ? [
    { name: 'Android', value: platformStats.android, color: '#10b981' },
    { name: 'iOS', value: platformStats.ios, color: '#3b82f6' },
  ].filter(d => d.value > 0) : [];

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

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <Loader2 size={32} className="text-emerald-500 animate-spin" />
        </div>
      ) : (error || !data) ? (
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
      ) : (<>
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

      {/* Platform distribution */}
      {platformTotal > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          {/* Web vs Mobile */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-bold text-slate-700 mb-4">Platform Distribution</h2>
            <div className="flex justify-center">
              <div className="relative w-48 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={platformData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="none"
                    >
                      {platformData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => {
                        const v = Number(value);
                        const pct = platformTotal > 0 ? Math.round((v / platformTotal) * 100) : 0;
                        return [`${v} (${pct}%)`, String(name)];
                      }}
                      contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-bold text-slate-800">{compactNum(platformTotal)}</span>
                  <span className="text-[10px] text-slate-400 font-medium">USERS</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-4">
              {platformData.map(d => (
                <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                  <span>{d.name}</span>
                  <span className="font-semibold">{compactNum(d.value)}</span>
                  <span className="text-slate-400">
                    ({platformTotal > 0 ? Math.round((d.value / platformTotal) * 100) : 0}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile breakdown: Android vs iOS */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-bold text-slate-700 mb-4">Mobile Breakdown</h2>
            {mobileTotal > 0 ? (
              <>
                <div className="flex justify-center">
                  <div className="relative w-48 h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={mobileBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                          stroke="none"
                        >
                          {mobileBreakdown.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: unknown, name: unknown) => {
                            const v = Number(value);
                            const pct = mobileTotal > 0 ? Math.round((v / mobileTotal) * 100) : 0;
                            return [`${v} (${pct}%)`, String(name)];
                          }}
                          contentStyle={{ fontSize: 12, borderRadius: 8 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-bold text-slate-800">{compactNum(mobileTotal)}</span>
                      <span className="text-[10px] text-slate-400 font-medium">MOBILE</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-4">
                  {mobileBreakdown.map(d => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                      <span>{d.name}</span>
                      <span className="font-semibold">{compactNum(d.value)}</span>
                      <span className="text-slate-400">
                        ({mobileTotal > 0 ? Math.round((d.value / mobileTotal) * 100) : 0}%)
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400 text-center py-8">No mobile users yet</p>
            )}
          </div>
        </div>
      )}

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
            <div className="space-y-3">
              {activeUsers.map(u => {
                const DeviceIcon = deviceIcon(u.device.os);
                const deviceLine = [
                  u.device.model || null,
                  [u.device.os, u.device.osVersion].filter(Boolean).join(' '),
                ].filter(Boolean).join(' · ');
                const browserLine = [u.device.browser, u.device.browserVersion].filter(Boolean).join(' ');
                const locationLine = u.location
                  ? [u.location.city, u.location.region, u.location.country].filter(Boolean).join(', ')
                  : null;
                return (
                  <div key={u.id} className="border border-slate-100 rounded-xl p-4 hover:bg-slate-50/50 transition-colors">
                    {/* Row 1: User info + last seen */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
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
                            <span>{u.phone}</span>
                            {u.shopName && (
                              <>
                                <span className="mx-1">·</span>
                                <span className="truncate">{u.shopName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                        </span>
                        <span className="text-[11px] text-slate-400">{relativeTime(u.lastActiveAt)}</span>
                      </div>
                    </div>

                    {/* Row 2: Detail grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 ml-[46px]">
                      {/* Device */}
                      <div className="flex items-start gap-1.5">
                        <DeviceIcon size={13} className="text-slate-400 mt-0.5 shrink-0" />
                        <div className="text-xs text-slate-600 min-w-0">
                          <div className="font-medium">{deviceLine}</div>
                          <div className="text-slate-400">{browserLine}</div>
                        </div>
                      </div>

                      {/* Location */}
                      <div className="flex items-start gap-1.5">
                        <MapPin size={13} className="text-slate-400 mt-0.5 shrink-0" />
                        <div className="text-xs text-slate-600 min-w-0">
                          {locationLine ? (
                            <>
                              <div className="font-medium">{locationLine}</div>
                              {u.location?.isp && (
                                <div className="text-slate-400 truncate">{u.location.isp}</div>
                              )}
                            </>
                          ) : (
                            <div className="text-slate-400">Unknown</div>
                          )}
                        </div>
                      </div>

                      {/* IP */}
                      <div className="flex items-start gap-1.5">
                        <Wifi size={13} className="text-slate-400 mt-0.5 shrink-0" />
                        <div className="text-xs min-w-0">
                          {u.ip ? (
                            <div className="font-mono text-slate-500">{u.ip}</div>
                          ) : (
                            <div className="text-slate-400">No IP</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
      </>)}
    </div>
  );
}
