import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Clock, CheckCircle, Package, Loader2, ArrowRight, ChevronDown } from 'lucide-react';
import { useKarigarStats, useKarigarOrders, updateKarigarOrderStatus, type KarigarOrder } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import ScrollPills from '../components/ScrollPills';
import type { OrderStatus } from '../types';
import { formatDateShort as formatDate } from '../utils/formatDate';

const ORDER_STATUS_FLOW: OrderStatus[] = ['pending', 'cutting', 'stitching', 'ready'];

const NEXT_STATUS: Record<string, OrderStatus | null> = {
  pending: 'cutting',
  cutting: 'stitching',
  stitching: 'ready',
  ready: null,
};

export default function KarigarDashboard() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { toast } = useToast();
  const { data: stats, loading: statsLoading } = useKarigarStats();
  const [filter, setFilter] = useState<string>('active');
  const statusParam = filter === 'active' ? 'pending,cutting,stitching' : undefined;
  const { data: orders, loading: ordersLoading, loadingMore, hasMore, loadMore } = useKarigarOrders(statusParam);

  return (
    <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
      {/* Stats */}
      {statsLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 size={24} className="animate-spin text-primary-400" />
        </div>
      ) : stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard
            icon={<ClipboardList size={16} className="text-blue-600" />}
            bg="bg-blue-50" iconBg="bg-blue-100"
            value={stats.totalOrders}
            label={t.studio.totalOrders}
            valueColor="text-blue-700" labelColor="text-blue-600"
          />
          <StatCard
            icon={<Clock size={16} className="text-amber-600" />}
            bg="bg-amber-50" iconBg="bg-amber-100"
            value={stats.activeOrders}
            label={t.studio.activeOrders}
            valueColor="text-amber-700" labelColor="text-amber-600"
          />
          <StatCard
            icon={<CheckCircle size={16} className="text-emerald-600" />}
            bg="bg-emerald-50" iconBg="bg-emerald-100"
            value={stats.readyOrders}
            label={t.status.ready}
            valueColor="text-emerald-700" labelColor="text-emerald-600"
          />
          <StatCard
            icon={<Package size={16} className="text-violet-600" />}
            bg="bg-violet-50" iconBg="bg-violet-100"
            value={stats.deliveredOrders}
            label={t.status.delivered}
            valueColor="text-violet-700" labelColor="text-violet-600"
          />
        </div>
      )}

      {/* Orders header + filter */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-slate-800">{t.studio.myOrders}</h2>
        <ScrollPills
          options={[
            { key: 'active', label: t.studio.activeOrders },
            { key: 'all', label: t.dashboard.allTime },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </div>

      {/* Orders list */}
      {ordersLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 size={24} className="animate-spin text-primary-400" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
            <ClipboardList size={32} className="text-slate-300" />
          </div>
          <p className="text-sm font-semibold text-slate-500 mb-1">{t.studio.noAssignedOrders}</p>
          <p className="text-xs text-slate-400 max-w-[240px]">{t.studio.noAssignedOrdersDesc}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(order => (
            <OrderCard key={order.id} order={order} t={t} toast={toast} onTap={() => navigate(`/orders/${(order as any).orderNumber || order.id}`)} />
          ))}
          {hasMore && (
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="w-full py-3 bg-slate-50 text-slate-600 rounded-xl text-sm font-semibold active:bg-slate-100 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loadingMore ? <Loader2 size={16} className="animate-spin" /> : null}
              {loadingMore ? t.common.loading : t.measurement.showMore}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function OrderCard({ order, t, toast, onTap }: { order: KarigarOrder; t: any; toast: (m: string) => void; onTap: () => void }) {
  const [updating, setUpdating] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const nextStatus = NEXT_STATUS[order.status];

  async function handleStatusChange(newStatus: string) {
    setUpdating(true);
    try {
      await updateKarigarOrderStatus(order.id, newStatus);
      toast(t.toast.orderStatusUpdated);
    } catch { /* */ }
    setUpdating(false);
    setShowStatus(false);
  }

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    cutting: 'bg-blue-100 text-blue-700',
    stitching: 'bg-violet-100 text-violet-700',
    ready: 'bg-emerald-100 text-emerald-700',
    delivered: 'bg-slate-100 text-slate-500',
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 active:bg-slate-50 transition-colors cursor-pointer" onClick={onTap}>
      <div className="flex items-start justify-between mb-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-800">{(order as any).orderNumber || `#${order.id}`} · {order.garmentType}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {order.customer.name}
            {order.familyMember && (
              <span className="text-primary-600"> — {order.familyMember.name}</span>
            )}
          </p>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${statusColors[order.status] || 'bg-slate-100 text-slate-500'}`}>
          {t.status[order.status as keyof typeof t.status]}
        </span>
      </div>

      <div className="text-xs text-slate-400 mb-3">
        {t.order.dueDate}: {formatDate(order.dueDate)}
      </div>

      {/* Status actions */}
      {order.status !== 'delivered' && order.status !== 'ready' && (
        <>
          {!showStatus ? (
            <div className="flex gap-2" onClick={e => e.stopPropagation()}>
              {nextStatus && (
                <button
                  onClick={() => handleStatusChange(nextStatus)}
                  disabled={updating}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-primary-600 text-white rounded-xl text-xs font-bold active:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {updating ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <>
                      {t.order.moveTo} {t.status[nextStatus]}
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              )}
              <button
                onClick={() => setShowStatus(true)}
                className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 active:bg-slate-50"
              >
                <ChevronDown size={14} />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2" onClick={e => e.stopPropagation()}>
              {ORDER_STATUS_FLOW.map(s => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(s)}
                  disabled={updating || s === order.status}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    s === order.status
                      ? 'bg-primary-600 text-white'
                      : 'bg-slate-50 text-slate-600 active:bg-slate-100 border border-slate-200'
                  } disabled:opacity-50`}
                >
                  {t.status[s]}
                </button>
              ))}
              <button
                onClick={() => setShowStatus(false)}
                className="px-3 py-2 text-xs text-slate-400 underline"
              >
                {t.common.cancel}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ icon, bg, iconBg, value, label, valueColor, labelColor }: {
  icon: React.ReactNode; bg: string; iconBg: string;
  value: number; label: string; valueColor: string; labelColor: string;
}) {
  return (
    <div className={`${bg} rounded-2xl p-4`}>
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-8 h-8 ${iconBg} rounded-lg flex items-center justify-center`}>
          {icon}
        </div>
      </div>
      <div className={`text-2xl font-bold ${valueColor}`}>{value}</div>
      <div className={`text-xs ${labelColor} font-medium`}>{label}</div>
    </div>
  );
}
