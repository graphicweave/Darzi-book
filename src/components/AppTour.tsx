import { useState } from 'react';
import { UserPlus, Ruler, ClipboardList, Settings, CreditCard, Scissors, Package, Users, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useI18n } from '../i18n/context';

interface TourStep {
  icon: React.ReactNode;
  title: string;
  desc: string;
  color: string;
  iconBg: string;
}

function useTourSteps(role: 'TAILOR' | 'CUSTOMER'): TourStep[] {
  const { t } = useI18n();

  if (role === 'TAILOR') {
    return [
      {
        icon: <Scissors size={28} className="text-primary-700" />,
        title: t.tour.tailorWelcome,
        desc: t.tour.tailorWelcomeDesc,
        color: 'bg-primary-50',
        iconBg: 'bg-primary-100',
      },
      {
        icon: <UserPlus size={28} className="text-blue-600" />,
        title: t.tour.addCustomers,
        desc: t.tour.addCustomersDesc,
        color: 'bg-blue-50',
        iconBg: 'bg-blue-100',
      },
      {
        icon: <Settings size={28} className="text-violet-600" />,
        title: t.tour.addGarments,
        desc: t.tour.addGarmentsDesc,
        color: 'bg-violet-50',
        iconBg: 'bg-violet-100',
      },
      {
        icon: <Ruler size={28} className="text-amber-600" />,
        title: t.tour.takeMeasurements,
        desc: t.tour.takeMeasurementsDesc,
        color: 'bg-amber-50',
        iconBg: 'bg-amber-100',
      },
      {
        icon: <ClipboardList size={28} className="text-emerald-600" />,
        title: t.tour.createOrders,
        desc: t.tour.createOrdersDesc,
        color: 'bg-emerald-50',
        iconBg: 'bg-emerald-100',
      },
      {
        icon: <CreditCard size={28} className="text-rose-500" />,
        title: t.tour.trackPayments,
        desc: t.tour.trackPaymentsDesc,
        color: 'bg-rose-50',
        iconBg: 'bg-rose-100',
      },
    ];
  }

  return [
    {
      icon: <Scissors size={28} className="text-primary-700" />,
      title: t.tour.customerWelcome,
      desc: t.tour.customerWelcomeDesc,
      color: 'bg-primary-50',
      iconBg: 'bg-primary-100',
    },
    {
      icon: <Users size={28} className="text-blue-600" />,
      title: t.tour.yourTailors,
      desc: t.tour.yourTailorsDesc,
      color: 'bg-blue-50',
      iconBg: 'bg-blue-100',
    },
    {
      icon: <Package size={28} className="text-amber-600" />,
      title: t.tour.viewOrders,
      desc: t.tour.viewOrdersDesc,
      color: 'bg-amber-50',
      iconBg: 'bg-amber-100',
    },
    {
      icon: <Ruler size={28} className="text-violet-600" />,
      title: t.tour.viewMeasurements,
      desc: t.tour.viewMeasurementsDesc,
      color: 'bg-violet-50',
      iconBg: 'bg-violet-100',
    },
    {
      icon: <CreditCard size={28} className="text-emerald-600" />,
      title: t.tour.payTailor,
      desc: t.tour.payTailorDesc,
      color: 'bg-emerald-50',
      iconBg: 'bg-emerald-100',
    },
  ];
}

const TOUR_KEY = 'darzibook-tour-done';

export function useShouldShowTour(userId: number | undefined) {
  if (!userId) return false;
  try {
    const done = localStorage.getItem(TOUR_KEY);
    if (!done) return true;
    const parsed = JSON.parse(done) as number[];
    return !parsed.includes(userId);
  } catch {
    return true;
  }
}

export function markTourDone(userId: number) {
  try {
    const done = localStorage.getItem(TOUR_KEY);
    const parsed: number[] = done ? JSON.parse(done) : [];
    if (!parsed.includes(userId)) parsed.push(userId);
    localStorage.setItem(TOUR_KEY, JSON.stringify(parsed));
  } catch { /* ignore */ }
}

export default function AppTour({ role, onDone }: { role: 'TAILOR' | 'CUSTOMER'; onDone: () => void }) {
  const { t } = useI18n();
  const steps = useTourSteps(role);
  const [step, setStep] = useState(0);
  const current = steps[step];
  const isLast = step === steps.length - 1;
  const isFirst = step === 0;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onDone} />

      <div className="relative w-full max-w-sm mx-4 mb-6 sm:mb-0 bg-white rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
        {/* Skip button */}
        <button
          onClick={onDone}
          className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/80 text-slate-400 active:bg-slate-100 transition-colors"
          title={t.common.close}
        >
          <X size={16} />
        </button>

        {/* Icon area */}
        <div className={`${current.color} px-6 pt-8 pb-6 flex flex-col items-center`}>
          <div className={`w-16 h-16 ${current.iconBg} rounded-2xl flex items-center justify-center mb-3`}>
            {current.icon}
          </div>
          <h3 className="text-lg font-bold text-slate-900 text-center">{current.title}</h3>
        </div>

        {/* Description */}
        <div className="px-6 pt-4 pb-2">
          <p className="text-sm text-slate-600 text-center leading-relaxed">{current.desc}</p>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-1.5 py-3">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? 'w-6 bg-primary-600' : 'w-1.5 bg-slate-200'
              }`}
            />
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-3 px-6 pb-6">
          {!isFirst && (
            <button
              onClick={() => setStep(s => s - 1)}
              className="flex items-center justify-center w-12 h-12 rounded-xl bg-slate-100 text-slate-600 active:bg-slate-200 transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <button
            onClick={isLast ? onDone : () => setStep(s => s + 1)}
            className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors flex items-center justify-center gap-2"
          >
            {isLast ? t.tour.getStarted : t.tour.next}
            {!isLast && <ChevronRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
