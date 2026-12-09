import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Phone, Lock, Eye, EyeOff, ClipboardList, Clock,
  CheckCircle, Package, Loader2, User,
} from 'lucide-react';
import { useStudioMemberDetail } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import { formatDateShort as formatDate } from '../utils/formatDate';

const statusColors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  cutting: 'bg-blue-100 text-blue-700',
  stitching: 'bg-violet-100 text-violet-700',
  ready: 'bg-emerald-100 text-emerald-700',
  delivered: 'bg-slate-100 text-slate-500',
};

export default function KarigarDetailOwner() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { data: karigar, loading } = useStudioMemberDetail(userId ? Number(userId) : undefined);
  const [showPin, setShowPin] = useState(false);
  const [filter, setFilter] = useState<'active' | 'all'>('active');

  if (loading) {
    return (
      <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
        <div className="flex justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary-400" />
        </div>
      </div>
    );
  }

  if (!karigar) {
    return (
      <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
        <button onClick={() => navigate('/team')} className="flex items-center gap-1 text-sm text-primary-600 font-semibold mb-4">
          <ArrowLeft size={16} /> {t.studio.myTeam}
        </button>
        <p className="text-sm text-slate-500">{t.studio.karigarNotFound}</p>
      </div>
    );
  }

  const stats = karigar.stats;
  const orders = karigar.orders ?? [];
  const filteredOrders = filter === 'active'
    ? orders.filter((o: any) => ['pending', 'cutting', 'stitching'].includes(o.status))
    : orders;

  return (
    <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
      {/* Back */}
      <button onClick={() => navigate('/team')} className="flex items-center gap-1 text-sm text-primary-600 font-semibold mb-4">
        <ArrowLeft size={16} /> {t.studio.myTeam}
      </button>

      {/* Karigar profile card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 bg-violet-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <span className="text-lg font-bold text-violet-600">
              {karigar.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-800 truncate">{karigar.name}</p>
            <p className="text-xs text-violet-600 font-medium">{t.studio.karigar}</p>
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <Phone size={14} className="text-slate-400" />
            <a href={`tel:${karigar.phone}`} className="text-sm text-primary-600 font-medium">{karigar.phone}</a>
          </div>
          {karigar.pin && (
            <div className="flex items-center gap-2">
              <Lock size={14} className="text-slate-400" />
              <span className="text-sm text-slate-700 font-mono">
                {showPin ? karigar.pin : '••••'}
              </span>
              <button
                onClick={() => setShowPin(!showPin)}
                className="text-slate-400 active:text-slate-600"
              >
                {showPin ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <User size={12} />
            {t.studio.joined} {formatDate(karigar.createdAt)}
          </div>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <StatCard
            icon={<ClipboardList size={16} className="text-blue-600" />}
            bg="bg-blue-50" iconBg="bg-blue-100"
            value={stats.totalOrders} label={t.studio.totalOrders}
            valueColor="text-blue-700" labelColor="text-blue-600"
          />
          <StatCard
            icon={<Clock size={16} className="text-amber-600" />}
            bg="bg-amber-50" iconBg="bg-amber-100"
            value={stats.activeOrders} label={t.studio.activeOrders}
            valueColor="text-amber-700" labelColor="text-amber-600"
          />
          <StatCard
            icon={<CheckCircle size={16} className="text-emerald-600" />}
            bg="bg-emerald-50" iconBg="bg-emerald-100"
            value={stats.readyOrders} label={t.status.ready}
            valueColor="text-emerald-700" labelColor="text-emerald-600"
          />
          <StatCard
            icon={<Package size={16} className="text-violet-600" />}
            bg="bg-violet-50" iconBg="bg-violet-100"
            value={stats.deliveredOrders} label={t.status.delivered}
            valueColor="text-violet-700" labelColor="text-violet-600"
          />
        </div>
      )}

      {/* Orders header + filter */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-slate-800">{t.order.title}</h3>
        <div className="flex bg-slate-100 rounded-lg p-0.5">
          <button
            onClick={() => setFilter('active')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              filter === 'active' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            {t.studio.activeOrders}
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              filter === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            {t.dashboard.allTime}
          </button>
        </div>
      </div>

      {/* Orders list */}
      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mb-3">
            <ClipboardList size={28} className="text-slate-300" />
          </div>
          <p className="text-sm text-slate-500">{t.studio.noAssignedOrders}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredOrders.map((order: any) => (
            <div
              key={order.id}
              onClick={() => navigate(`/orders/${order.orderNumber || order.id}`)}
              className="bg-white border border-slate-200 rounded-2xl p-4 active:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between mb-1.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800">{order.orderNumber || `#${order.id}`} · {order.garmentType}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {order.customer?.name}
                    {order.familyMember && (
                      <span className="text-primary-600"> — {order.familyMember.name} ({order.familyMember.relation})</span>
                    )}
                  </p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${statusColors[order.status] || 'bg-slate-100 text-slate-500'}`}>
                  {t.status[order.status as keyof typeof t.status]}
                </span>
              </div>
              <div className="flex gap-3 text-xs text-slate-400">
                <span>{t.order.dueDate}: {formatDate(order.dueDate)}</span>
                <span dir="ltr">₹{order.totalAmount}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, bg, iconBg, value, label, valueColor, labelColor }: {
  icon: React.ReactNode; bg: string; iconBg: string;
  value: number; label: string; valueColor: string; labelColor: string;
}) {
  return (
    <div className={`${bg} rounded-2xl p-3`}>
      <div className={`w-7 h-7 ${iconBg} rounded-lg flex items-center justify-center mb-1.5`}>
        {icon}
      </div>
      <div className={`text-xl font-bold ${valueColor}`}>{value}</div>
      <div className={`text-[11px] ${labelColor} font-medium`}>{label}</div>
    </div>
  );
}
