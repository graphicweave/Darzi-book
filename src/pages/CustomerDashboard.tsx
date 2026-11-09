import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scissors, Package, Clock, IndianRupee, ChevronRight, AlertCircle, CheckCircle } from 'lucide-react';
import { useApi, useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { StatsLoader, ListLoader } from '../components/PageLoader';
import AppTour, { useShouldShowTour, markTourDone } from '../components/AppTour';

interface Tailor {
  tailorId: number;
  tailorName: string;
  shopName: string | null;
  phone: string;
  customerId: number;
  active: boolean;
}

interface ReadyTailor {
  tailorName: string; shopName: string | null; count: number;
}

interface Stats {
  totalTailors: number; totalOrders: number; activeOrders: number; readyOrders: number; readyByTailor: ReadyTailor[]; pendingAmount: number;
}

function formatAmount(amount: number) {
  if (amount >= 10_00_000) return `${(amount / 10_00_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return new Intl.NumberFormat('en-IN').format(amount);
}

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const api = useApi();
  const { user } = useAuth();
  const { t } = useI18n();

  const [stats, setStats] = useState<Stats | null>(null);
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [loading, setLoading] = useState(true);
  const shouldShowTour = useShouldShowTour(user?.id);
  const justRegistered = localStorage.getItem('darzibook-just-registered') === '1';
  const [showTour, setShowTour] = useState(shouldShowTour && justRegistered);

  function handleTourDone() {
    if (user) markTourDone(user.id);
    localStorage.removeItem('darzibook-just-registered');
    setShowTour(false);
  }

  useEffect(() => {
    async function load() {
      try {
        const [s, tl] = await Promise.all([
          api('/api/customer/stats'),
          api('/api/customer/tailors'),
        ]);
        setStats(s);
        setTailors(tl);
      } catch (e) {
        console.error('Failed to load customer data:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8 space-y-6">
        <StatsLoader count={4} />
        <ListLoader count={3} />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
      {/* Ready for pickup banner */}
      {stats && stats.readyByTailor && stats.readyByTailor.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-4 animate-[heroEntry_0.5s_ease-out_forwards]">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center shrink-0">
              <CheckCircle size={22} className="text-emerald-600" />
            </div>
            <p className="text-sm font-bold text-emerald-800">
              {stats.readyOrders === 1
                ? t.customerDash.readyBanner.replace('{count}', String(stats.readyOrders))
                : t.customerDash.readyBannerPlural.replace('{count}', String(stats.readyOrders))}
            </p>
          </div>
          <div className="ml-[52px] space-y-1">
            {stats.readyByTailor.map((rt, i) => (
              <p key={i} className="text-xs text-emerald-700">
                <span className="font-semibold">{rt.tailorName}</span>
                {rt.shopName && <span className="text-emerald-500"> · {rt.shopName}</span>}
                <span className="text-emerald-500"> — {rt.count === 1
                  ? t.customerDash.readyBanner.replace('{count}', '1')
                  : t.customerDash.readyBannerPlural.replace('{count}', String(rt.count))}</span>
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
        <div className="bg-primary-50 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <Scissors size={16} className="text-primary-700" />
            </div>
          </div>
          <div className="text-2xl font-bold text-primary-800">{stats?.totalTailors ?? 0}</div>
          <div className="text-xs text-primary-600 font-medium">{t.customerDash.myTailors}</div>
        </div>

        <div className="bg-amber-50 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
              <Clock size={16} className="text-amber-600" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-700">{stats?.activeOrders ?? 0}</div>
          <div className="text-xs text-amber-600 font-medium">{t.customerDash.active}</div>
        </div>

        <div className="bg-blue-50 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <Package size={16} className="text-blue-600" />
            </div>
          </div>
          <div className="text-2xl font-bold text-blue-700">{stats?.totalOrders ?? 0}</div>
          <div className="text-xs text-blue-600 font-medium">{t.order.title}</div>
        </div>

        <div className="bg-rose-50 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-rose-100 rounded-lg flex items-center justify-center">
              <IndianRupee size={16} className="text-rose-500" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-600">₹{formatAmount(stats?.pendingAmount ?? 0)}</div>
          <div className="text-xs text-rose-500 font-medium">{t.dashboard.pendingAmount}</div>
        </div>
      </div>

      {/* My Tailors */}
      {tailors.length > 0 && (
        <div className="mb-5">
          <h3 className="text-sm font-bold text-slate-700 mb-3">{t.customerDash.myTailors}</h3>
          <div className="space-y-2">
            {tailors.map(tailor => tailor.active ? (
              <button
                key={tailor.tailorId}
                onClick={() => navigate(`/tailor/${tailor.tailorId}`)}
                className="w-full flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 active:bg-slate-50 transition-colors text-left"
              >
                <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Scissors size={22} className="text-primary-600" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-slate-800">{tailor.tailorName}</div>
                  {tailor.shopName && <div className="text-xs text-slate-400">{tailor.shopName}</div>}
                  <div className="text-xs text-slate-400">{tailor.phone}</div>
                </div>
                <ChevronRight size={18} className="text-slate-300" />
              </button>
            ) : (
              <div
                key={tailor.tailorId}
                className="w-full p-4 bg-white rounded-2xl border border-slate-100 opacity-60 pointer-events-none select-none"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0 blur-[2px]">
                    <Scissors size={22} className="text-slate-400" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-slate-500">{tailor.tailorName}</div>
                    {tailor.shopName && <div className="text-xs text-slate-300 blur-[1px]">{tailor.shopName}</div>}
                  </div>
                </div>
                <div className="flex items-start gap-2 mt-2 pt-2 border-t border-slate-100">
                  <AlertCircle size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-slate-500">{t.customerDash.tailorExpired.replace('{name}', tailor.tailorName)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No tailors */}
      {tailors.length === 0 && (
        <div className="bg-slate-50 rounded-2xl p-6 text-center mb-5">
          <Scissors size={32} className="text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-600">{t.customerDash.noTailors}</p>
          <p className="text-xs text-slate-400 mt-1">{t.customerDash.noTailorsDesc}</p>
        </div>
      )}

      {showTour && <AppTour role="CUSTOMER" onDone={handleTourDone} />}
    </div>
  );
}
