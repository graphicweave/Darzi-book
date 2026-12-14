import { useNavigate } from 'react-router-dom';
import { ChevronLeft, AlertCircle, Clock } from 'lucide-react';
import { useNotifications, useGarments } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import { garmentDisplayName } from './MeasurementForm';
import StatusBadge from '../components/StatusBadge';
import { CardLoader } from '../components/PageLoader';
import MeasuringTape from '../components/MeasuringTape';
import EmptyState from '../components/EmptyState';

function daysOverdueCount(dueDate: string): number {
  const due = new Date(dueDate + 'T00:00:00');
  const now = new Date();
  return Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
}

export default function Notifications() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { data, loading } = useNotifications();
  const apiGarments = useGarments();

  const overdue = data?.overdue ?? [];
  const dueToday = data?.dueToday ?? [];
  const hasNotifications = overdue.length > 0 || dueToday.length > 0;

  return (
    <div className="pb-24 md:pb-0">
      {/* Mobile header */}
      <div className="relative md:hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
        <MeasuringTape />
        <div className="relative z-10 flex items-center gap-2 px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
            <ChevronLeft size={22} />
          </button>
          <h1 className="text-lg font-bold text-slate-900">{t.notifications.title}</h1>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden md:block">
        <div className="flex items-center gap-2 px-0 h-16">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors">
            <ChevronLeft size={22} />
          </button>
          <h1 className="text-xl font-bold text-slate-900">{t.notifications.title}</h1>
        </div>
      </div>

      <div className="px-5 md:px-0 py-4 space-y-5 md:max-w-2xl">
        {loading ? (
          <CardLoader count={3} />
        ) : !hasNotifications ? (
          <EmptyState
            icon="🔔"
            title={t.notifications.noNotifications}
            description={t.notifications.noNotificationsDesc}
          />
        ) : (
          <>
            {/* Overdue Orders */}
            {overdue.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <AlertCircle size={16} className="text-rose-500" />
                  <h2 className="text-sm font-bold text-rose-700">{t.notifications.overdueOrders} ({overdue.length})</h2>
                </div>
                <div className="space-y-2">
                  {overdue.map(order => {
                    const days = daysOverdueCount(order.dueDate);
                    const balance = order.totalAmount - order.paidAmount;
                    const displayName = garmentDisplayName(order.garmentType, apiGarments, t);
                    const overdueLabel = days === 1 ? t.notifications.dayOverdue : t.notifications.daysOverdue.replace('{n}', String(days));

                    return (
                      <button
                        key={order.id}
                        onClick={() => navigate(`/orders/${order.orderNumber || order.id}`)}
                        className="w-full bg-rose-50 border border-rose-100 rounded-2xl p-4 active:bg-rose-100 transition-colors text-left"
                      >
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <span className="text-sm font-bold text-slate-900">{order.customer.name}</span>
                            <p className="text-xs text-slate-500 mt-0.5">{displayName} · {order.orderNumber || `#${order.id}`}</p>
                            <p className="text-xs font-semibold text-rose-600 mt-1">{overdueLabel}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1 ml-3 shrink-0">
                            <StatusBadge status={order.status} />
                            {balance > 0 && (
                              <span dir="ltr" className="text-xs font-semibold text-rose-500">₹{balance.toLocaleString('en-IN')}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Due Today */}
            {dueToday.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock size={16} className="text-amber-500" />
                  <h2 className="text-sm font-bold text-amber-700">{t.notifications.dueTodayOrders} ({dueToday.length})</h2>
                </div>
                <div className="space-y-2">
                  {dueToday.map(order => {
                    const balance = order.totalAmount - order.paidAmount;
                    const displayName = garmentDisplayName(order.garmentType, apiGarments, t);

                    return (
                      <button
                        key={order.id}
                        onClick={() => navigate(`/orders/${order.orderNumber || order.id}`)}
                        className="w-full bg-amber-50 border border-amber-100 rounded-2xl p-4 active:bg-amber-100 transition-colors text-left"
                      >
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <span className="text-sm font-bold text-slate-900">{order.customer.name}</span>
                            <p className="text-xs text-slate-500 mt-0.5">{displayName} · {order.orderNumber || `#${order.id}`}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1 ml-3 shrink-0">
                            <StatusBadge status={order.status} />
                            {balance > 0 && (
                              <span dir="ltr" className="text-xs font-semibold text-amber-600">₹{balance.toLocaleString('en-IN')}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
