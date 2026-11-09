import { useState, useEffect } from 'react';
import { Shirt, IndianRupee, TrendingUp } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { adminApi } from '../../api/adminClient';

interface GarmentAnalytics {
  garmentDistribution: { garmentType: string; count: number; percentage: number }[];
  garmentRevenue: { garmentType: string; totalRevenue: number; avgPrice: number }[];
  garmentsByMonth: { month: string; garments: Record<string, number> }[];
}

const COLORS = ['#8b5cf6', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#94a3b8'];

function groupTop5<T extends { [key: string]: any }>(
  items: T[],
  labelKey: keyof T,
  valueKey: keyof T,
): { name: string; value: number }[] {
  if (items.length <= 5) {
    return items.map(i => ({ name: String(i[labelKey]), value: Number(i[valueKey]) }));
  }
  const top = items.slice(0, 5).map(i => ({ name: String(i[labelKey]), value: Number(i[valueKey]) }));
  const othersValue = items.slice(5).reduce((sum, i) => sum + Number(i[valueKey]), 0);
  if (othersValue > 0) top.push({ name: 'Others', value: othersValue });
  return top;
}

function CustomTooltip({ active, payload, isCurrency }: any) {
  if (!active || !payload?.[0]) return null;
  const d = payload[0];
  return (
    <div className="bg-slate-800 text-white text-xs px-3 py-2 rounded-lg shadow-lg">
      <span className="capitalize">{d.name}: </span>
      <span className="font-bold">
        {isCurrency ? `₹${Number(d.value).toLocaleString('en-IN')}` : d.value}
      </span>
    </div>
  );
}

function DonutChart({ data, isCurrency, centerLabel }: { data: { name: string; value: number }[]; isCurrency?: boolean; centerLabel: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={2}
            dataKey="value"
            stroke="none"
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip isCurrency={isCurrency} />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-lg font-bold text-slate-800">
          {isCurrency ? `₹${total.toLocaleString('en-IN')}` : total}
        </span>
        <span className="text-[10px] text-slate-400 uppercase tracking-wider">{centerLabel}</span>
      </div>
    </div>
  );
}

function Legend({ data, isCurrency }: { data: { name: string; value: number }[]; isCurrency?: boolean }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="space-y-2 mt-2">
      {data.map((d, i) => {
        const pct = total > 0 ? ((d.value / total) * 100).toFixed(1) : '0';
        return (
          <div key={d.name} className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
            <span className="text-sm text-slate-700 capitalize flex-1 truncate">{d.name}</span>
            <span className="text-xs text-slate-500 tabular-nums">{pct}%</span>
            <span className="text-xs font-semibold text-slate-800 tabular-nums min-w-[48px] text-right">
              {isCurrency ? `₹${d.value.toLocaleString('en-IN')}` : d.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminGarments() {
  const [data, setData] = useState<GarmentAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi('/api/admin/garment-analytics')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-20 text-slate-500">Failed to load garment analytics</div>;
  }

  if (data.garmentDistribution.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-800">Garment Analytics</h1>
        <div className="text-center py-16 text-slate-500">No garment data yet</div>
      </div>
    );
  }

  const distData = groupTop5(data.garmentDistribution, 'garmentType', 'count');
  const revData = groupTop5(data.garmentRevenue, 'garmentType', 'totalRevenue');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Garment Analytics</h1>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Most Stitched */}
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <Shirt size={18} className="text-purple-500" />
            <h2 className="text-sm font-bold text-slate-700">Most Stitched Garments</h2>
          </div>
          <DonutChart data={distData} centerLabel="Total Orders" />
          <Legend data={distData} />
        </div>

        {/* Revenue by Garment */}
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <IndianRupee size={18} className="text-emerald-500" />
            <h2 className="text-sm font-bold text-slate-700">Revenue by Garment</h2>
          </div>
          <DonutChart data={revData} isCurrency centerLabel="Total Revenue" />
          <Legend data={revData} isCurrency />
        </div>
      </div>

      {/* Monthly trend table */}
      {data.garmentsByMonth.length > 0 && (
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} className="text-blue-500" />
            <h2 className="text-sm font-bold text-slate-700">Monthly Trend (Last 6 months)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-2 text-slate-500 font-medium">Month</th>
                  {data.garmentDistribution.slice(0, 5).map(g => (
                    <th key={g.garmentType} className="text-right py-2 text-slate-500 font-medium capitalize">
                      {g.garmentType}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.garmentsByMonth.map(row => (
                  <tr key={row.month} className="border-b border-slate-50">
                    <td className="py-2 text-slate-700 font-medium">{row.month}</td>
                    {data.garmentDistribution.slice(0, 5).map(g => (
                      <td key={g.garmentType} className="py-2 text-right text-slate-600">
                        {row.garments[g.garmentType] || 0}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
