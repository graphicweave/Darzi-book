import { useState, useEffect } from 'react';
import { X, Sparkles, Tag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { getPublicData } from '../api/publicData';

interface OfferPlan {
  id: number;
  name: string;
  description: string;
  plan: string;
  originalAmount: number;
  offerAmount: number;
  currency: string;
  startsAt: string;
  expiresAt: string;
}

const PLAN_LABELS: Record<string, string> = {
  MONTHLY: 'Solo Monthly',
  YEARLY: 'Solo Yearly',
  STUDIO_MONTHLY: 'Studio Monthly',
  STUDIO_YEARLY: 'Studio Yearly',
};

function getSeenOffers(): Set<number> {
  try {
    const raw = localStorage.getItem('darzibook-seen-offers');
    if (raw) return new Set(JSON.parse(raw));
  } catch { /* empty */ }
  return new Set();
}

function saveSeenOffers(ids: Set<number>) {
  try {
    localStorage.setItem('darzibook-seen-offers', JSON.stringify([...ids]));
  } catch { /* empty */ }
}

function isForSolo(plan: string) {
  return plan === 'MONTHLY' || plan === 'YEARLY';
}

function isForStudio(plan: string) {
  return plan === 'STUDIO_MONTHLY' || plan === 'STUDIO_YEARLY';
}

export default function OfferModal() {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [offer, setOffer] = useState<OfferPlan | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    getPublicData()
      .then(data => {
        if (!data?.offers?.length) return;
        const seen = getSeenOffers();
        const unseen = (data.offers as OfferPlan[]).filter(o => !seen.has(o.id));
        if (!unseen.length) return;

        let relevant: OfferPlan | undefined;
        if (user && user.role === 'TAILOR') {
          if (user.businessType === 'STUDIO') {
            relevant = unseen.find(o => isForStudio(o.plan)) || unseen.find(o => isForSolo(o.plan));
          } else {
            relevant = unseen.find(o => isForSolo(o.plan)) || unseen.find(o => isForStudio(o.plan));
          }
        } else {
          relevant = unseen[0];
        }

        if (relevant) {
          setOffer(relevant);
          setVisible(true);
        }
      })
      .catch(() => {});
  }, [user]);

  function dismiss() {
    if (offer) {
      const seen = getSeenOffers();
      seen.add(offer.id);
      saveSeenOffers(seen);
    }
    setVisible(false);
  }

  function handleViewOffer() {
    dismiss();
    if (user && user.role === 'TAILOR') {
      navigate('/subscription');
    } else {
      navigate('/auth?role=TAILOR&mode=signup');
    }
  }

  if (!visible || !offer) return null;

  const discount = Math.round(((offer.originalAmount - offer.offerAmount) / offer.originalAmount) * 100);
  const expiryDate = new Date(offer.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={dismiss}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-pink-500 px-5 pt-5 pb-8 text-white text-center relative">
          <button
            onClick={dismiss}
            className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <X size={18} />
          </button>
          <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
            <Sparkles size={26} />
          </div>
          <h2 className="text-xl font-bold">{offer.name}</h2>
          {offer.description && (
            <p className="text-sm opacity-90 mt-1.5">{offer.description}</p>
          )}
        </div>

        {/* Price */}
        <div className="px-5 -mt-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 p-4 text-center">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-bold mb-3">
              <Tag size={12} />
              {discount}% {t.subscription.off}
            </span>
            <div className="flex items-center justify-center gap-3">
              <span className="text-slate-400 line-through text-lg">₹{(offer.originalAmount / 100).toFixed(0)}</span>
              <span className="text-3xl font-bold text-slate-900">₹{(offer.offerAmount / 100).toFixed(0)}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {PLAN_LABELS[offer.plan] || offer.plan} {t.subscription.plan}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pt-4 pb-5 space-y-3">
          <button
            onClick={handleViewOffer}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-base active:opacity-90 transition-opacity"
          >
            {user && user.role === 'TAILOR' ? t.subscription.subscribeNow : t.subscription.getStarted}
          </button>
          <p className="text-xs text-center text-slate-400">
            {t.subscription.validTill} {expiryDate}
          </p>
        </div>
      </div>
    </div>
  );
}
