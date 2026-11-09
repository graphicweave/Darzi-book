import { useState, useEffect } from 'react';
import { Ruler, Hash, TrendingUp, BarChart3 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { adminApi } from '../../api/adminClient';

interface FieldStat {
  field: string;
  avg: number;
  min: number;
  max: number;
  median: number;
  sampleSize: number;
}

interface SizeBucket {
  size: string;
  count: number;
  percentage: number;
}

interface Analytics {
  totalMeasurements: number;
  garmentTypeCount: number;
  garmentDistribution: { garmentType: string; count: number; percentage: number }[];
  avgMeasurements: Record<string, FieldStat[]>;
  sizeDistribution: Record<string, Record<string, SizeBucket[]>>;
  topFields: { field: string; count: number; percentage: number }[];
  monthlyTrend: { month: string; total: number }[];
}

const COLORS = ['#8b5cf6', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#ec4899', '#94a3b8'];

function formatMonth(raw: string) {
  const d = new Date(raw + '-01');
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

function formatField(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim();
}

function DistributionBar({ buckets, color }: { buckets: SizeBucket[]; color: string }) {
  const maxPct = Math.max(...buckets.map(b => b.percentage), 1);
  return (
    <div className="space-y-1.5">
      {buckets.map(b => (
        <div key={b.size} className="flex items-center gap-2">
          <span className="text-xs text-slate-600 font-mono w-10 text-right shrink-0">{b.size}"</span>
          <div className="flex-1 h-5 bg-slate-100 rounded overflow-hidden relative">
            <div
              className="h-full rounded transition-all"
              style={{ width: `${(b.percentage / maxPct) * 100}%`, backgroundColor: color }}
            />
            <span className="absolute inset-y-0 flex items-center text-[10px] font-bold px-2" style={{
              color: b.percentage > maxPct * 0.4 ? '#fff' : '#475569',
              left: b.percentage > maxPct * 0.4 ? 0 : `${(b.percentage / maxPct) * 100}%`,
            }}>
              {b.percentage}%
            </span>
          </div>
          <span className="text-[10px] text-slate-400 w-8 text-right shrink-0">{b.count}</span>
        </div>
      ))}
    </div>
  );
}

export default function AdminMeasurements() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedGarment, setSelectedGarment] = useState('');
  const [selectedField, setSelectedField] = useState('');

  useEffect(() => {
    adminApi('/api/admin/measurement-analytics')
      .then(res => {
        setData(res);
        if (res.garmentDistribution.length > 0) {
          const first = res.garmentDistribution[0].garmentType;
          setSelectedGarment(first);
          const fields = Object.keys(res.sizeDistribution[first] || {});
          if (fields.length > 0) setSelectedField(fields[0]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function selectGarment(garment: string) {
    setSelectedGarment(garment);
    const fields = Object.keys(data?.sizeDistribution[garment] || {});
    setSelectedField(fields.length > 0 ? fields[0] : '');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return <div className="text-center py-20 text-slate-500">Failed to load analytics</div>;

  if (data.totalMeasurements === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-800">Measurement Analytics</h1>
        <div className="text-center py-16 text-slate-500">No measurement data yet</div>
      </div>
    );
  }

  const distData = data.garmentDistribution.slice(0, 6);
  const garmentFields = data.sizeDistribution[selectedGarment] || {};
  const fieldNames = Object.keys(garmentFields);
  const currentBuckets = selectedField ? (garmentFields[selectedField] || []) : [];
  const selectedStats = data.avgMeasurements[selectedGarment] || [];
  const currentFieldStat = selectedStats.find(s => s.field === selectedField);
  const trendData = data.monthlyTrend.map(m => ({ month: formatMonth(m.month), total: m.total }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Measurement Analytics</h1>
        <p className="text-sm text-slate-500 mt-0.5">Aggregate size data — no personal information</p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-purple-50">
            <Ruler size={20} className="text-purple-600" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Measurements</p>
            <p className="text-lg font-bold text-slate-800">{data.totalMeasurements.toLocaleString('en-IN')}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-cyan-50">
            <Hash size={20} className="text-cyan-600" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Garment Types</p>
            <p className="text-lg font-bold text-slate-800">{data.garmentTypeCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-amber-50">
            <BarChart3 size={20} className="text-amber-600" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Most Measured</p>
            <p className="text-lg font-bold text-slate-800 capitalize">{data.garmentDistribution[0]?.garmentType || '—'}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-emerald-50">
            <TrendingUp size={20} className="text-emerald-600" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Fields Tracked</p>
            <p className="text-lg font-bold text-slate-800">{data.topFields.length}</p>
          </div>
        </div>
      </div>

      {/* === Size Distribution (the main feature) === */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="text-sm font-bold text-slate-700 mb-1">Size Distribution by Population</h2>
        <p className="text-xs text-slate-400 mb-4">What percentage of people have which measurements</p>

        {/* Garment selector */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {data.garmentDistribution.map((g, i) => (
            <button
              key={g.garmentType}
              onClick={() => selectGarment(g.garmentType)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors capitalize ${
                selectedGarment === g.garmentType
                  ? 'text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
              style={selectedGarment === g.garmentType ? { backgroundColor: COLORS[i % COLORS.length] } : {}}
            >
              {g.garmentType} ({g.count})
            </button>
          ))}
        </div>

        {fieldNames.length > 0 ? (
          <>
            {/* Field tabs */}
            <div className="flex flex-wrap gap-1.5 mb-4 pb-3 border-b border-slate-100">
              {fieldNames.map(f => (
                <button
                  key={f}
                  onClick={() => setSelectedField(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                    selectedField === f
                      ? 'bg-purple-100 text-purple-800 font-semibold'
                      : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {formatField(f)}
                </button>
              ))}
            </div>

            {/* Stats summary for selected field */}
            {currentFieldStat && (
              <div className="flex flex-wrap gap-4 mb-4 px-1">
                <div className="text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Avg</div>
                  <div className="text-sm font-bold text-purple-700">{currentFieldStat.avg}"</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Median</div>
                  <div className="text-sm font-bold text-slate-700">{currentFieldStat.median}"</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Range</div>
                  <div className="text-sm font-semibold text-slate-600">{currentFieldStat.min}" – {currentFieldStat.max}"</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Sample</div>
                  <div className="text-sm font-semibold text-slate-500">{currentFieldStat.sampleSize}</div>
                </div>
              </div>
            )}

            {/* Distribution bars */}
            {currentBuckets.length > 0 ? (
              <DistributionBar
                buckets={currentBuckets}
                color={COLORS[data.garmentDistribution.findIndex(g => g.garmentType === selectedGarment) % COLORS.length] || COLORS[0]}
              />
            ) : (
              <p className="text-sm text-slate-400 text-center py-6">No data for this field</p>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-400 text-center py-8">No measurement fields for this garment</p>
        )}
      </div>

      {/* === All fields overview for selected garment === */}
      {selectedStats.length > 0 && fieldNames.length > 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-1 capitalize">
            All {selectedGarment} Measurements — Summary
          </h2>
          <p className="text-xs text-slate-400 mb-4">Average, median, and range for every field</p>

          {/* Desktop table */}
          <div className="hidden md:block overflow-hidden rounded-lg border border-slate-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-4 py-2.5 text-slate-500 font-medium">Field</th>
                  <th className="text-right px-4 py-2.5 text-slate-500 font-medium">Average</th>
                  <th className="text-right px-4 py-2.5 text-slate-500 font-medium">Median</th>
                  <th className="text-right px-4 py-2.5 text-slate-500 font-medium">Min</th>
                  <th className="text-right px-4 py-2.5 text-slate-500 font-medium">Max</th>
                  <th className="text-right px-4 py-2.5 text-slate-500 font-medium">Sample</th>
                </tr>
              </thead>
              <tbody>
                {selectedStats.map(s => (
                  <tr
                    key={s.field}
                    className={`border-b border-slate-50 cursor-pointer transition-colors ${
                      selectedField === s.field ? 'bg-purple-50' : 'hover:bg-slate-50'
                    }`}
                    onClick={() => setSelectedField(s.field)}
                  >
                    <td className="px-4 py-2.5 font-medium text-slate-800 capitalize">{formatField(s.field)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-purple-700">{s.avg}"</td>
                    <td className="px-4 py-2.5 text-right text-slate-700">{s.median}"</td>
                    <td className="px-4 py-2.5 text-right text-slate-500">{s.min}"</td>
                    <td className="px-4 py-2.5 text-right text-slate-500">{s.max}"</td>
                    <td className="px-4 py-2.5 text-right text-slate-400">{s.sampleSize}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-2">
            {selectedStats.map(s => (
              <div
                key={s.field}
                onClick={() => setSelectedField(s.field)}
                className={`rounded-lg p-3 cursor-pointer transition-colors ${
                  selectedField === s.field ? 'bg-purple-50 border border-purple-200' : 'bg-slate-50'
                }`}
              >
                <div className="text-sm font-semibold text-slate-800 capitalize mb-2">{formatField(s.field)}</div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Avg</div>
                    <div className="text-sm font-bold text-purple-700">{s.avg}"</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Median</div>
                    <div className="text-sm font-semibold text-slate-700">{s.median}"</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Range</div>
                    <div className="text-sm text-slate-600">{s.min}–{s.max}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Sample</div>
                    <div className="text-sm text-slate-500">{s.sampleSize}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === Bottom row: Pie + Trend === */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Garment distribution donut */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-700 mb-2">Measurements by Garment Type</h2>
          <div className="relative">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={distData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={2} dataKey="count" nameKey="garmentType" stroke="none">
                  {distData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: unknown, n: unknown) => [Number(v), String(n)]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-lg font-bold text-slate-800">{data.totalMeasurements}</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Total</span>
            </div>
          </div>
          <div className="space-y-1.5 mt-1">
            {distData.map((g, i) => (
              <div key={g.garmentType} className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-sm text-slate-700 capitalize flex-1">{g.garmentType}</span>
                <span className="text-xs text-slate-500 tabular-nums">{g.percentage.toFixed(1)}%</span>
                <span className="text-xs font-semibold text-slate-800 tabular-nums">{g.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly trend */}
        {trendData.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-bold text-slate-700 mb-4">Measurements Over Time</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="total" name="Measurements" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
