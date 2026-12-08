import { useState, useEffect } from 'react';
import { Check, AlertCircle, Loader2, Crown, Tag, Clock, Scissors } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

type Plan = 'MONTHLY' | 'YEARLY' | 'STUDIO_MONTHLY' | 'STUDIO_YEARLY';

interface PlanInfo {
  amount: number;
  display: string;
  name: string;
  features: string[];
}

interface SubStatus {
  trial: { endsAt: string; daysLeft: number; expired: boolean };
  subscription: { plan: Plan; status: string; expiresAt: string } | null;
  hasAccess: boolean;
  businessType?: string;
  plans?: Record<string, PlanInfo>;
  razorpayKeyId?: string | null;
}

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

async function payFetch(path: string, token: string, opts: RequestInit = {}) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (opts.body && typeof opts.body === 'string') headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API_URL}${path}`, { ...opts, headers });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `API ${res.status}`);
  }
  return res.json();
}

export default function PaymentPage() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';
  const planParam = params.get('plan') as Plan | null;

  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [sub, setSub] = useState<SubStatus | null>(null);
  const [offers, setOffers] = useState<OfferPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan>(planParam || 'YEARLY');
  const [selectedOffer, setSelectedOffer] = useState<OfferPlan | null>(null);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [userPhone, setUserPhone] = useState('');

  useEffect(() => {
    if (!token) {
      setAuthError('Invalid payment link. Please open this from the DarziBook app.');
      setLoading(false);
      return;
    }

    if (!document.getElementById('razorpay-script')) {
      const script = document.createElement('script');
      script.id = 'razorpay-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }

    Promise.all([
      payFetch('/api/tailor/subscription/status', token).catch(() => null),
      fetch(`${API_URL}/api/public/announcements`).then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(([subData, annData]) => {
      if (!subData) {
        setAuthError('Session expired. Please go back to the app and try again.');
        setLoading(false);
        return;
      }
      setSub(subData);
      if (annData?.offers?.length) setOffers(annData.offers);

      const isStudio = subData.businessType === 'STUDIO';
      if (!planParam) {
        setSelectedPlan(isStudio ? 'STUDIO_YEARLY' : 'YEARLY');
      }

      payFetch('/api/auth/me', token).then(u => {
        if (u?.phone) setUserPhone(u.phone);
      }).catch(() => {});

      setLoading(false);
    });
  }, [token, planParam]);

  async function handleSubscribe() {
    if (processing || !token) return;
    setProcessing(true);
    setError('');

    try {
      const data = await payFetch('/api/tailor/subscription/create-order', token, {
        method: 'POST',
        body: JSON.stringify({
          plan: selectedOffer?.plan || selectedPlan,
          ...(selectedOffer && { offerId: selectedOffer.id }),
        }),
      });

      const isMonthly = selectedPlan === 'MONTHLY' || selectedPlan === 'STUDIO_MONTHLY';

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'DarziBook',
        description: `${isMonthly ? 'Monthly' : 'Yearly'} Subscription`,
        order_id: data.orderId,
        handler: async function (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
          try {
            await payFetch('/api/tailor/subscription/verify-payment', token, {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            setSuccess(true);
          } catch {
            setError('Payment verification failed. If money was deducted, it will be refunded within 5-7 days.');
          }
          setProcessing(false);
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
        prefill: { contact: userPhone },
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
        setError('Payment failed. Please try again.');
        setProcessing(false);
      });
      rzp.open();
    } catch {
      setError('Could not start payment. Please try again.');
      setProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-white">
        <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (authError) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-white px-6 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
          <AlertCircle size={40} className="text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Session Error</h2>
        <p className="text-sm text-slate-500">{authError}</p>
        <p className="text-xs text-slate-400 mt-4">Close this window and try again from the app.</p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-white px-6 text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
          <Check size={40} className="text-emerald-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Payment Successful!</h2>
        <p className="text-sm text-slate-500 mb-6">Your plan has been activated. You can now close this window and continue using the app.</p>
        <button
          onClick={() => {
            try { window.location.href = 'intent://#Intent;scheme=com.darzibook.app;package=com.darzibook.app;end'; } catch {}
            setTimeout(() => { try { window.close(); } catch {} }, 500);
          }}
          className="w-full max-w-xs py-3 bg-emerald-600 text-white rounded-2xl font-semibold text-sm active:bg-emerald-700"
        >
          Close & Return to App
        </button>
        <p className="text-xs text-slate-400 mt-3">Or tap the <strong>✕</strong> button at the top to return to the app.</p>
      </div>
    );
  }

  const hasActiveSub = sub?.subscription?.status === 'ACTIVE' && sub.subscription.expiresAt && new Date(sub.subscription.expiresAt) > new Date();

  if (hasActiveSub && sub?.subscription) {
    return (
      <div className="min-h-dvh bg-slate-50">
        <Header />
        <div className="px-4 py-6 max-w-lg mx-auto">
          <div className="bg-white rounded-2xl border border-emerald-200 p-6 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Crown size={32} className="text-emerald-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Active Plan</h2>
            <p className="text-lg font-semibold text-emerald-600 mb-2">
              {(sub.subscription.plan === 'MONTHLY' || sub.subscription.plan === 'STUDIO_MONTHLY') ? 'Monthly' : 'Yearly'}
            </p>
            <p className="text-sm text-slate-500">
              Active till {new Date(sub.subscription.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <button
              onClick={() => {
                try { window.location.href = 'intent://#Intent;scheme=com.darzibook.app;package=com.darzibook.app;end'; } catch {}
                setTimeout(() => { try { window.close(); } catch {} }, 500);
              }}
              className="w-full mt-6 py-3 bg-emerald-600 text-white rounded-2xl font-semibold text-sm active:bg-emerald-700"
            >
              Close & Return to App
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isStudio = sub?.businessType === 'STUDIO';
  const monthlyKey = isStudio ? 'STUDIO_MONTHLY' : 'MONTHLY';
  const yearlyKey = isStudio ? 'STUDIO_YEARLY' : 'YEARLY';
  const monthlyPlan = sub?.plans?.[monthlyKey];
  const yearlyPlan = sub?.plans?.[yearlyKey];

  const monthlyPrice = monthlyPlan ? `₹${(monthlyPlan.amount / 100).toLocaleString('en-IN')}` : (isStudio ? '₹499' : '₹149');
  const yearlyPrice = yearlyPlan ? `₹${(yearlyPlan.amount / 100).toLocaleString('en-IN')}` : (isStudio ? '₹3,999' : '₹1,199');

  const features: string[] = monthlyPlan?.features?.length
    ? monthlyPlan.features
    : isStudio
      ? ['Unlimited customers & orders', 'Team management', 'Voice notes', 'Business analytics', 'Priority support']
      : ['Unlimited customers & orders', 'Voice notes', 'Measurement management', 'Business analytics'];

  const savePct = (monthlyPlan && yearlyPlan) ? Math.round((1 - yearlyPlan.amount / (monthlyPlan.amount * 12)) * 100) : 33;

  return (
    <div className="min-h-dvh bg-slate-50">
      <Header />
      <div className="px-4 py-6 max-w-lg mx-auto">
        {/* Trial / Expired Info */}
        {sub?.trial.expired && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-700">
                {sub.subscription ? 'Your plan has expired' : 'Your free trial has ended'}
              </p>
              <p className="text-xs text-red-500 mt-1">Subscribe to continue using DarziBook</p>
            </div>
          </div>
        )}

        {sub && !sub.trial.expired && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <Crown size={20} className="text-emerald-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                {sub.trial.daysLeft <= 1 ? 'Last day of free trial!' : `${sub.trial.daysLeft} days left in free trial`}
              </p>
            </div>
          </div>
        )}

        <h1 className="text-2xl font-bold text-slate-900 text-center mb-1">Choose Your Plan</h1>
        <p className="text-sm text-slate-400 text-center mb-6">Subscribe to continue using DarziBook</p>

        {/* Plan Cards */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            onClick={() => setSelectedPlan(isStudio ? 'STUDIO_MONTHLY' : 'MONTHLY')}
            className={`relative bg-white rounded-2xl p-4 text-center border-2 transition-all ${
              (selectedPlan === 'MONTHLY' || selectedPlan === 'STUDIO_MONTHLY') ? 'border-emerald-500 shadow-lg shadow-emerald-100' : 'border-slate-200'
            }`}
          >
            <p className="text-sm font-semibold text-slate-700 mb-3">Monthly</p>
            <p className="text-3xl font-extrabold text-slate-900">{monthlyPrice}</p>
            <p className="text-xs text-slate-400 mt-1">per month</p>
          </button>

          <button
            onClick={() => setSelectedPlan(isStudio ? 'STUDIO_YEARLY' : 'YEARLY')}
            className={`relative bg-white rounded-2xl p-4 text-center border-2 transition-all ${
              (selectedPlan === 'YEARLY' || selectedPlan === 'STUDIO_YEARLY') ? 'border-emerald-500 shadow-lg shadow-emerald-100' : 'border-slate-200'
            }`}
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
              Recommended
            </div>
            <p className="text-sm font-semibold text-slate-700 mb-3">Yearly</p>
            <p className="text-3xl font-extrabold text-slate-900">{yearlyPrice}</p>
            <p className="text-xs text-slate-400 mt-1">per year</p>
            <div className="mt-2 inline-block bg-emerald-100 text-emerald-700 text-[11px] font-bold px-2 py-0.5 rounded-full">
              Save {savePct}%
            </div>
          </button>
        </div>

        {/* Features */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">What's included</p>
          <div className="space-y-2.5">
            {features.map((feat, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <div className="w-5 h-5 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Check size={12} className="text-emerald-600" />
                </div>
                <span className="text-sm text-slate-700">{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Offers */}
        {offers.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Tag size={16} className="text-purple-600" />
              <p className="text-sm font-semibold text-slate-700">Special Offers</p>
            </div>
            <div className="space-y-3">
              {offers.map(offer => {
                const discount = Math.round((1 - offer.offerAmount / offer.originalAmount) * 100);
                const isSelected = selectedOffer?.id === offer.id;
                const expiresDate = new Date(offer.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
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
                            {discount}% OFF
                          </span>
                        </div>
                        {offer.description && (
                          <p className="text-xs text-slate-500 mt-1">{offer.description}</p>
                        )}
                        <div className="flex items-center gap-1.5 mt-2">
                          <Clock size={12} className="text-slate-400" />
                          <span className="text-[11px] text-slate-400">Ends {expiresDate}</span>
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
          className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg active:bg-emerald-700 transition-colors shadow-xl shadow-emerald-200 disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {processing ? (
            <><Loader2 size={20} className="animate-spin" /> Processing...</>
          ) : (
            'Subscribe Now'
          )}
        </button>

        {/* Test mode shortcut */}
        {sub?.razorpayKeyId?.startsWith('rzp_test') && (
          <button
            onClick={async () => {
              setProcessing(true);
              setError('');
              try {
                await payFetch('/api/tailor/subscription/test-activate', token, {
                  method: 'POST',
                  body: JSON.stringify({ plan: selectedPlan }),
                });
                setSuccess(true);
              } catch {
                setError('Test activation failed.');
              }
              setProcessing(false);
            }}
            disabled={processing}
            className="w-full py-3 bg-amber-500 text-white rounded-2xl font-semibold text-sm active:bg-amber-600 transition-colors disabled:opacity-60 mt-3"
          >
            Test Mode — Activate Without Payment
          </button>
        )}

        <p className="text-xs text-slate-400 text-center mt-4">
          Payments are securely processed by Razorpay
        </p>
      </div>
    </div>
  );
}

function Header() {
  return (
    <div className="bg-white border-b border-slate-100 px-4 py-4">
      <div className="flex items-center gap-2 max-w-lg mx-auto">
        <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
          <Scissors size={16} className="text-white" />
        </div>
        <span className="text-lg font-bold text-slate-900">DarziBook</span>
        <span className="text-xs text-slate-400 ml-1">— Payment</span>
      </div>
    </div>
  );
}
