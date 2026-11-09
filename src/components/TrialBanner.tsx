import { useNavigate } from 'react-router-dom';
import { Sparkles, AlertTriangle } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { useSubscriptionStatus } from '../hooks/useSubscription';

export default function TrialBanner() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { data: sub, loading } = useSubscriptionStatus();

  if (loading || !sub) return null;

  // Subscription expiring reminder (within 1 day)
  if (sub.subscription?.status === 'ACTIVE' && sub.subscription.expiresAt) {
    const msLeft = new Date(sub.subscription.expiresAt).getTime() - Date.now();
    const hoursLeft = msLeft / (1000 * 60 * 60);
    if (hoursLeft <= 24 && hoursLeft > 0) {
      const isToday = hoursLeft <= 12;
      return (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-3 mb-4 flex items-center gap-3">
          <AlertTriangle size={18} className="text-red-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-red-700">
              {isToday ? t.subscription.subExpiringToday : t.subscription.subExpiringTomorrow}
            </p>
          </div>
          <button
            onClick={() => navigate('/subscription')}
            className="bg-red-600 active:bg-red-700 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors"
          >
            {t.subscription.renewNow}
          </button>
        </div>
      );
    }
    return null;
  }

  // Trial banner
  if (sub.trial.expired) return null;

  const days = sub.trial.daysLeft;
  const urgent = days <= 3;
  const lastDay = days <= 1;

  const bg = lastDay ? 'bg-red-50 border-red-200' : urgent ? 'bg-amber-50 border-amber-200' : 'bg-primary-50 border-primary-200';
  const text = lastDay ? 'text-red-700' : urgent ? 'text-amber-700' : 'text-primary-700';
  const iconColor = lastDay ? 'text-red-500' : urgent ? 'text-amber-500' : 'text-primary-500';
  const btnBg = lastDay ? 'bg-red-600 active:bg-red-700' : urgent ? 'bg-amber-600 active:bg-amber-700' : 'bg-primary-600 active:bg-primary-700';

  const message = lastDay
    ? t.subscription.trialLastDay
    : t.subscription.trialDaysLeft.replace('{days}', String(days));

  return (
    <div className={`${bg} border rounded-2xl p-3 mb-4 flex items-center gap-3`}>
      <Sparkles size={18} className={iconColor} />
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-semibold ${text}`}>{message}</p>
      </div>
      <button
        onClick={() => navigate('/subscription')}
        className={`${btnBg} text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors`}
      >
        {t.subscription.viewPlans}
      </button>
    </div>
  );
}
