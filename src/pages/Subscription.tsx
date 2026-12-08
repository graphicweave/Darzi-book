import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scissors, Check, Crown, AlertCircle, ArrowLeft, Loader2, LogOut, Tag, Clock } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { useAuth } from '../auth/context';
import { useSubscriptionStatus } from '../hooks/useSubscription';
import { apiFetch } from '../api/client';
import { invalidateAll } from '../hooks/useDB';
import { formatDate, formatDateShort } from '../utils/formatDate';
import { Capacitor } from '@capacitor/core';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';
const WEB_URL = import.meta.env.VITE_WEB_URL || 'https://mydarzibook.vercel.app';

type Plan = 'MONTHLY' | 'YEARLY' | 'STUDIO_MONTHLY' | 'STUDIO_YEARLY';

interface OfferPlan {
  id: number;
  name: string;
  description: string;
  plan: Plan;
  originalAmount: number;
  offerAmount: number;
  currency: string;
  startsAt: string;
  expiresAt: string;
}

export default function Subscription() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data: sub, loading } = useSubscriptionStatus();
  const isStudio = user?.businessType === 'STUDIO';
  const [selectedPlan, setSelectedPlan] = useState<Plan>(isStudio ? 'STUDIO_YEARLY' : 'YEARLY');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [offers, setOffers] = useState<OfferPlan[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<OfferPlan | null>(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform() && !document.getElementById('razorpay-script')) {
      const script = document.createElement('script');
      script.id = 'razorpay-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/api/public/announcements`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.offers?.length) setOffers(data.offers);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => navigate('/'), 2000);
      return () => clearTimeout(timer);
    }
  }, [success, navigate]);

  async function handleSubscribe() {
    if (processing) return;

    if (Capacitor.isNativePlatform()) {
      const token = localStorage.getItem('darzibook-token');
      if (!token) {
        setError(t.subscription.paymentFailed);
        return;
      }
      setProcessing(true);
      try {
        const { Browser } = await import('@capacitor/browser');
        const plan = selectedOffer?.plan || selectedPlan;
        const url = `${WEB_URL}/pay?token=${encodeURIComponent(token)}&plan=${plan}`;
        await Browser.open({ url });
        const listener = await Browser.addListener('browserFinished', async () => {
          listener.remove();
          invalidateAll();
          try {
            const res = await apiFetch('/subscription/status');
            if (res.ok) {
              const data = await res.json();
              if (data.hasAccess) {
                setSuccess(true);
                setProcessing(false);
                return;
              }
            }
          } catch {}
          setProcessing(false);
        });
      } catch {
        setProcessing(false);
        setError(t.subscription.paymentFailed);
      }
      return;
    }

    setProcessing(true);
    setError('');

    try {
      const data = await apiFetch('/api/tailor/subscription/create-order', {
        method: 'POST',
        body: JSON.stringify({ plan: selectedOffer?.plan || selectedPlan, ...(selectedOffer && { offerId: selectedOffer.id }) }),
      });

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'DarziBook',
        description: `${(selectedPlan === 'MONTHLY' || selectedPlan === 'STUDIO_MONTHLY') ? t.subscription.monthly : t.subscription.yearly} Subscription`,
        order_id: data.orderId,
        handler: async function (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
          try {
            await apiFetch('/api/tailor/subscription/verify-payment', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            invalidateAll();
            toast(t.toast.planActivated);
            setSuccess(true);
          } catch {
            setError(t.subscription.paymentFailed);
          }
          setProcessing(false);
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
        prefill: { contact: user?.phone || '' },
        theme: { color: '#059669' },
        method: { upi: true, card: true, netbanking: true, wallet: true },
      };

      if (!(window as any).Razorpay) {
        setError('Payment gateway is loading. Please wait a moment and try again.');
        setProcessing(false);
        return;
      }

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', () => {
        setError(t.subscription.paymentFailed);
        setProcessing(false);
      });
      rzp.open();
    } catch {
      setError(t.subscription.paymentFailed);
      setProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-white">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-white px-6 text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
          <Check size={40} className="text-emerald-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.subscription.paymentSuccess}</h2>
        <p className="text-sm text-slate-400">Redirecting to dashboard...</p>
      </div>
    );
  }

  const hasActiveSub = sub?.subscription?.status === 'ACTIVE' && sub.subscription.expiresAt && new Date(sub.subscription.expiresAt) > new Date();

  const monthlyKey = isStudio ? 'STUDIO_MONTHLY' : 'MONTHLY';
  const yearlyKey = isStudio ? 'STUDIO_YEARLY' : 'YEARLY';
  const monthlyPlan = sub?.plans?.[monthlyKey];
  const yearlyPlan = sub?.plans?.[yearlyKey];

  const monthlyPrice = monthlyPlan ? `₹${(monthlyPlan.amount / 100).toLocaleString('en-IN')}` : (isStudio ? t.subscription.studioMonthlyPrice : t.subscription.monthlyPrice);
  const yearlyPrice = yearlyPlan ? `₹${(yearlyPlan.amount / 100).toLocaleString('en-IN')}` : (isStudio ? t.subscription.studioYearlyPrice : t.subscription.yearlyPrice);

  const features: string[] = (monthlyPlan?.features?.length)
    ? monthlyPlan.features
    : isStudio
      ? [t.subscription.studioFeat1, t.subscription.studioFeat2, t.subscription.studioFeat3, t.subscription.studioFeat4, t.subscription.studioFeat5]
      : [t.subscription.feat1, t.subscription.feat2, t.subscription.feat3, t.subscription.feat4];

  const savePct = (monthlyPlan && yearlyPlan) ? Math.round((1 - yearlyPlan.amount / (monthlyPlan.amount * 12)) * 100) : 33;

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 px-4 py-4">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(sub?.hasAccess ? '/' : -1 as any)} className="p-1.5 -ml-1.5 text-slate-500 active:text-slate-700">
              <ArrowLeft size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <Scissors size={16} className="text-white" />
              </div>
              <span className="text-lg font-bold text-slate-900">{t.app.name}</span>
            </div>
          </div>
          <button onClick={logout} className="p-2 text-slate-400 active:text-slate-600 rounded-lg" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      <div className="px-4 py-6 max-w-lg mx-auto">
        {/* Expired Banner — plan expired vs trial expired */}
        {sub?.trial.expired && !hasActiveSub && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-700">
                {sub.lastExpiredPlan ? t.subscription.planExpired : t.subscription.trialExpired}
              </p>
              <p className="text-xs text-red-500 mt-1">
                {sub.lastExpiredPlan ? t.subscription.planExpiredDesc : t.subscription.subtitle}
              </p>
            </div>
          </div>
        )}

        {sub && !sub.trial.expired && !hasActiveSub && (
          <div className="bg-primary-50 border border-primary-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <Crown size={20} className="text-primary-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-primary-700">
                {sub.trial.daysLeft <= 1
                  ? t.subscription.trialLastDay
                  : t.subscription.trialDaysLeft.replace('{days}', String(sub.trial.daysLeft))}
              </p>
            </div>
          </div>
        )}

        {/* Active Subscription */}
        {hasActiveSub && sub?.subscription ? (
          <div className="bg-white rounded-2xl border border-emerald-200 p-6 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Crown size={32} className="text-emerald-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">{t.subscription.currentPlan}</h2>
            <p className="text-lg font-semibold text-emerald-600 mb-2">
              {(sub.subscription.plan === 'MONTHLY' || sub.subscription.plan === 'STUDIO_MONTHLY') ? t.subscription.monthly : t.subscription.yearly}
            </p>
            <p className="text-sm text-slate-500">
              {t.subscription.activeTill.replace('{date}', formatDate(sub.subscription.expiresAt, { day: 'numeric', month: 'long', year: 'numeric' }))}
            </p>
            <div className="mt-6 space-y-2">
              {features.map((feat, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                  <Check size={16} className="text-emerald-500 flex-shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => navigate('/')}
              className="w-full mt-6 py-3 bg-primary-600 text-white rounded-2xl font-semibold text-sm active:bg-primary-700 transition-colors"
            >
              {t.subscription.goToDashboard}
            </button>
          </div>
        ) : (
          <>
            {/* Title */}
            <h1 className="text-2xl font-bold text-slate-900 text-center mb-1">{t.subscription.title}</h1>
            <p className="text-sm text-slate-400 text-center mb-6">{t.subscription.subtitle}</p>

            {/* Plan Cards */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {/* Monthly */}
              <button
                onClick={() => setSelectedPlan(isStudio ? 'STUDIO_MONTHLY' : 'MONTHLY')}
                className={`relative bg-white rounded-2xl p-4 text-center border-2 transition-all ${
                  (selectedPlan === 'MONTHLY' || selectedPlan === 'STUDIO_MONTHLY') ? 'border-primary-500 shadow-lg shadow-primary-100' : 'border-slate-200'
                }`}
              >
                <p className="text-sm font-semibold text-slate-700 mb-3">{t.subscription.monthly}</p>
                <p className="text-3xl font-extrabold text-slate-900">{monthlyPrice}</p>
                <p className="text-xs text-slate-400 mt-1">{t.subscription.perMonth}</p>
              </button>

              {/* Yearly */}
              <button
                onClick={() => setSelectedPlan(isStudio ? 'STUDIO_YEARLY' : 'YEARLY')}
                className={`relative bg-white rounded-2xl p-4 text-center border-2 transition-all ${
                  (selectedPlan === 'YEARLY' || selectedPlan === 'STUDIO_YEARLY') ? 'border-primary-500 shadow-lg shadow-primary-100' : 'border-slate-200'
                }`}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  {t.subscription.recommended}
                </div>
                <p className="text-sm font-semibold text-slate-700 mb-3">{t.subscription.yearly}</p>
                <p className="text-3xl font-extrabold text-slate-900">{yearlyPrice}</p>
                <p className="text-xs text-slate-400 mt-1">{t.subscription.perYear}</p>
                <div className="mt-2 inline-block bg-emerald-100 text-emerald-700 text-[11px] font-bold px-2 py-0.5 rounded-full">
                  {savePct > 0 ? `Save ${savePct}%` : t.subscription.save}
                </div>
              </button>
            </div>

            {/* Features */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">{t.subscription.features}</p>
              <div className="space-y-2.5">
                {features.map((feat, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <div className="w-5 h-5 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check size={12} className="text-primary-600" />
                    </div>
                    <span className="text-sm text-slate-700">{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Offers */}
            {offers.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Tag size={16} className="text-purple-600" />
                  <p className="text-sm font-semibold text-slate-700">{t.subscription.specialOffers}</p>
                </div>
                <div className="space-y-3">
                  {offers.map(offer => {
                    const discount = Math.round((1 - offer.offerAmount / offer.originalAmount) * 100);
                    const isSelected = selectedOffer?.id === offer.id;
                    const expiresDate = formatDateShort(offer.expiresAt);
                    return (
                      <button
                        key={offer.id}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedOffer(null);
                          } else {
                            setSelectedOffer(offer);
                            setSelectedPlan(offer.plan);
                          }
                        }}
                        className={`w-full text-left bg-white rounded-2xl p-4 border-2 transition-all ${
                          isSelected ? 'border-purple-500 shadow-lg shadow-purple-100' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-900">{offer.name}</span>
                              <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                {discount}% {t.subscription.off}
                              </span>
                            </div>
                            {offer.description && (
                              <p className="text-xs text-slate-500 mt-1">{offer.description}</p>
                            )}
                            <div className="flex items-center gap-1.5 mt-2">
                              <Clock size={12} className="text-slate-400" />
                              <span className="text-[11px] text-slate-400">{t.subscription.ends} {expiresDate}</span>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs text-slate-400 line-through">₹{(offer.originalAmount / 100).toLocaleString('en-IN')}</p>
                            <p className="text-lg font-extrabold text-purple-700">₹{(offer.offerAmount / 100).toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-center gap-2">
                <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* Subscribe Button */}
            <button
              onClick={handleSubscribe}
              disabled={processing}
              className="w-full py-4 bg-primary-600 text-white rounded-2xl font-bold text-lg active:bg-primary-700 transition-colors shadow-xl shadow-primary-200 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {processing ? (
                <><Loader2 size={20} className="animate-spin" /> {t.subscription.subscribing}</>
              ) : (
                t.subscription.subscribe
              )}
            </button>

            {/* Test mode shortcut — only on web, not mobile */}
            {!Capacitor.isNativePlatform() && sub?.razorpayKeyId?.startsWith('rzp_test') && (
              <button
                onClick={async () => {
                  setProcessing(true);
                  setError('');
                  try {
                    await apiFetch('/api/tailor/subscription/test-activate', {
                      method: 'POST',
                      body: JSON.stringify({ plan: selectedPlan }),
                    });
                    invalidateAll();
                    setSuccess(true);
                  } catch {
                    setError(t.subscription.paymentFailed);
                  }
                  setProcessing(false);
                }}
                disabled={processing}
                className="w-full py-3 bg-amber-500 text-white rounded-2xl font-semibold text-sm active:bg-amber-600 transition-colors disabled:opacity-60 mt-3"
              >
                Test Mode — Activate Without Payment
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
