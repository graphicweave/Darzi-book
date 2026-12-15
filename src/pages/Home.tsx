import { useNavigate, Link } from 'react-router-dom';
import {
  Scissors, Ruler, ClipboardList, Users, Shield, Smartphone,
  ChevronRight, UserPlus, Pencil, Package, Wallet,
  TrendingUp, UsersRound,
  Camera, Globe, ChevronDown,
  Mic, Building2, UserCheck, Check, Sparkles,
} from 'lucide-react';
import { useCountUp } from 'react-countup';
import { useInView } from 'react-intersection-observer';
import { useRef, useEffect, useState, type FormEvent } from 'react';
import { useI18n } from '../i18n/context';
import { formatNumber } from '../utils/formatNumber';
import LangDropdown from '../components/LangDropdown';

export default function Home() {
  const navigate = useNavigate();
  const { lang, setLang, t } = useI18n();

  return (
    <div className="min-h-dvh bg-white">

      {/* ── Hero (nav + hero together on greenish bg) ── */}
      <section className="relative overflow-hidden bg-primary-50/60">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/30 to-white pointer-events-none" />

        {/* Nav */}
        <nav className="relative z-10">
          <div className="max-w-5xl mx-auto flex items-center justify-between px-5 h-14" dir="ltr">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
                <Scissors size={16} className="text-white" />
              </div>
              <span className="text-xl tracking-wide text-slate-900" style={{ fontFamily: "'Pacifico', sans-serif" }}>{t.app.name}</span>
            </Link>
            <LangDropdown lang={lang} setLang={setLang} variant="light" />
          </div>
        </nav>

        <div className="relative max-w-xl md:max-w-2xl mx-auto px-5 pt-12 pb-10 md:pt-20 md:pb-16 text-center">
          {/* Floating icon tiles */}
          <div className="flex items-end justify-center gap-3 md:gap-5 mb-8 md:mb-10">
            <div className="hero-tile hero-tile-1">
              <div className="hero-float hero-float-1 w-16 h-16 md:w-20 md:h-20 bg-amber-50 rounded-2xl flex items-center justify-center -rotate-6 shadow-lg shadow-amber-200/50">
                <Ruler size={28} className="text-amber-500 md:hidden" />
                <Ruler size={36} className="text-amber-500 hidden md:block" />
              </div>
            </div>
            <div className="hero-tile hero-tile-2 mb-2">
              <div className="hero-float hero-float-2 w-20 h-20 md:w-24 md:h-24 bg-primary-100 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-200/50">
                <Scissors size={34} className="text-primary-600 md:hidden" />
                <Scissors size={44} className="text-primary-600 hidden md:block" />
              </div>
            </div>
            <div className="hero-tile hero-tile-3">
              <div className="hero-float hero-float-3 w-16 h-16 md:w-20 md:h-20 bg-blue-50 rounded-2xl flex items-center justify-center rotate-6 shadow-lg shadow-blue-200/50">
                <ClipboardList size={28} className="text-blue-500 md:hidden" />
                <ClipboardList size={36} className="text-blue-500 hidden md:block" />
              </div>
            </div>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-3 md:mb-4">
            {t.app.name}
          </h1>
          <p className="text-sm md:text-lg text-slate-500 leading-relaxed max-w-md md:max-w-lg mx-auto mb-8 md:mb-10">
            {t.home.heroDesc}
          </p>

          {/* CTA Cards */}
          <div className="flex flex-col gap-3 max-w-md mx-auto">
            <button
              onClick={() => navigate('/auth?role=TAILOR')}
              className="w-full flex items-center gap-4 bg-primary-600 hover:bg-primary-700 text-white rounded-2xl p-4 transition-all duration-300 text-left shadow-lg shadow-primary-600/15 hover:shadow-2xl hover:shadow-primary-600/25 hover:scale-[1.02] group"
            >
              <div className="w-11 h-11 md:w-13 md:h-13 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <Scissors size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[15px] md:text-base font-bold">{t.home.iAmTailor}</div>
                <div className="text-xs md:text-sm text-white/70 mt-0.5">{t.home.tailorDesc}</div>
              </div>
              <ChevronRight size={20} className="text-white/60 flex-shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
            </button>

            {/* Customer button hidden for pilot
            <button
              onClick={() => navigate('/auth?role=CUSTOMER')}
              className="w-full md:flex-1 flex items-center gap-4 bg-white border-2 border-slate-100 hover:border-primary-300 text-slate-900 rounded-2xl p-4 transition-all duration-300 text-left hover:shadow-lg hover:scale-[1.02] group"
            >
              <div className="w-11 h-11 md:w-13 md:h-13 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <Users size={20} className="text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[15px] md:text-base font-bold">{t.home.iAmCustomer}</div>
                <div className="text-xs md:text-sm text-slate-400 mt-0.5">{t.home.customerDesc}</div>
              </div>
              <ChevronRight size={20} className="text-slate-300 flex-shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            */}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="bg-gradient-to-b from-primary-50/40 to-white py-14 md:py-20">
        <div className="max-w-5xl mx-auto px-5">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 mb-2">{t.home.howTitle}</h2>
            {/* howDesc hidden for pilot — mentions "& customers" */}
            {/* <p className="text-sm md:text-base text-slate-400">{t.home.howDesc}</p> */}
          </div>

          <div className="flex justify-center">
            {/* For Tailors & Studios */}
            <div className="glow-border bg-white border border-slate-100 rounded-2xl p-6 shadow-sm w-full max-w-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex flex-col items-center mb-6">
                <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center shadow-md shadow-primary-600/20 mb-3">
                  <Scissors size={24} className="text-white" />
                </div>
                <h3 className="text-lg md:text-xl font-bold text-slate-900">{t.home.forTailors}</h3>
              </div>
              <div className="space-y-5">
                <StepItem n={1} title={t.home.tailorStep1} desc={t.home.tailorStep1Desc} icon={<UserPlus size={16} />} color="primary" />
                <StepItem n={2} title={t.home.tailorStep2} desc={t.home.tailorStep2Desc} icon={<Pencil size={16} />} color="amber" />
                <StepItem n={3} title={t.home.tailorStep3} desc={t.home.tailorStep3Desc} icon={<Package size={16} />} color="purple" />
                <StepItem n={4} title={t.home.tailorStep4} desc={t.home.tailorStep4Desc} icon={<Wallet size={16} />} color="primary" />
                <StepItem n={5} title={t.home.tailorStep5} desc={t.home.tailorStep5Desc} icon={<Building2 size={16} />} color="purple" />
                <StepItem n={6} title={t.home.tailorStep6} desc={t.home.tailorStep6Desc} icon={<UserCheck size={16} />} color="primary" />
              </div>
            </div>

            {/* For Customers — hidden for pilot
            <div className="glow-border bg-white border border-slate-100 rounded-2xl p-6 shadow-sm md:flex-1 transition-all duration-300 hover:-translate-y-1">
              <div className="flex flex-col items-center mb-6">
                <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center shadow-md shadow-blue-600/20 mb-3">
                  <Users size={24} className="text-white" />
                </div>
                <h3 className="text-lg md:text-xl font-bold text-slate-900">{t.home.forCustomers}</h3>
              </div>
              <div className="space-y-5">
                <StepItem n={1} title={t.home.customerStep1} desc={t.home.customerStep1Desc} icon={<Search size={16} />} color="blue" />
                <StepItem n={2} title={t.home.customerStep2} desc={t.home.customerStep2Desc} icon={<ClipboardList size={16} />} color="blue" />
                <StepItem n={3} title={t.home.customerStep3} desc={t.home.customerStep3Desc} icon={<Eye size={16} />} color="purple" />
                <StepItem n={4} title={t.home.customerStep4} desc={t.home.customerStep4Desc} icon={<UsersRound size={16} />} color="purple" />
                <StepItem n={5} title={t.home.customerStep5} desc={t.home.customerStep5Desc} icon={<QrCode size={16} />} color="primary" />
              </div>
            </div>
            */}
          </div>
        </div>
      </section>

      {/* ── Why DarziBook ── */}
      <section id="about" className="py-14 md:py-20">
        <div className="max-w-5xl mx-auto px-5">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 text-center mb-10">{t.home.whyTitle}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            <WhyCard icon={<ClipboardList size={24} />} title={t.home.feat1} desc={t.home.feat1Desc} bg="bg-primary-50" iconColor="text-primary-600" />
            <WhyCard icon={<Ruler size={24} />} title={t.home.feat2} desc={t.home.feat2Desc} bg="bg-amber-50" iconColor="text-amber-600" />
            <WhyCard icon={<Wallet size={24} />} title={t.home.feat5} desc={t.home.feat5Desc} bg="bg-green-50" iconColor="text-green-600" />
            <WhyCard icon={<UsersRound size={24} />} title={t.home.feat6} desc={t.home.feat6Desc} bg="bg-purple-50" iconColor="text-purple-600" />
            <WhyCard icon={<Camera size={24} />} title={t.home.feat7} desc={t.home.feat7Desc} bg="bg-rose-50" iconColor="text-rose-600" />
            <WhyCard icon={<Globe size={24} />} title={t.home.feat8} desc={t.home.feat8Desc} bg="bg-sky-50" iconColor="text-sky-600" />
            <WhyCard icon={<Mic size={24} />} title={t.home.feat11} desc={t.home.feat11Desc} bg="bg-orange-50" iconColor="text-orange-600" />
            <WhyCard icon={<Building2 size={24} />} title={t.home.feat12} desc={t.home.feat12Desc} bg="bg-violet-50" iconColor="text-violet-600" />
            {/* Export Data — hidden for pilot (export/import commented out)
            <WhyCard icon={<Download size={24} />} title={t.home.feat9} desc={t.home.feat9Desc} bg="bg-teal-50" iconColor="text-teal-600" />
            */}
            {/* Customer Self-Service — hidden for pilot
            <WhyCard icon={<UserPen size={24} />} title={t.home.feat10} desc={t.home.feat10Desc} bg="bg-indigo-50" iconColor="text-indigo-600" />
            */}
            <WhyCard icon={<Smartphone size={24} />} title={t.home.feat3} desc={t.home.feat3Desc} bg="bg-blue-50" iconColor="text-blue-600" />
            <WhyCard icon={<Shield size={24} />} title={t.home.feat4} desc={t.home.feat4Desc} bg="bg-primary-50" iconColor="text-primary-600" />
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <PricingSection />

      {/* ── Animated Stats ── */}
      <StatsSection />

      {/* ── Download ── */}
      {!navigator.userAgent.includes('DarziBook') && (
        <section className="px-5 pb-10">
          <div className="max-w-3xl mx-auto p-6 md:p-8 text-center">
            <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-1">{t.home.downloadApp}</h3>
            <p className="text-sm md:text-base text-slate-400 mb-5">{t.home.downloadAppDesc}</p>
            <div className="flex gap-3 justify-center">
              <StoreButton type="google" />
              <StoreButton type="apple" />
            </div>
          </div>
        </section>
      )}

      {/* ── FAQ ── */}
      <FaqSection />

      {/* ── Contact ── */}
      <ContactSection />

      {/* ── Footer ── */}
      <footer className="py-8 bg-slate-50 border border-slate-100">
        <div className="max-w-5xl mx-auto px-5 flex flex-col items-center gap-3">
          <div className="flex items-center gap-2" dir="ltr">
            <div className="w-7 h-7 bg-primary-600 rounded-md flex items-center justify-center">
              <Scissors size={13} className="text-white" />
            </div>
            <span className="text-lg tracking-wide text-slate-900" style={{ fontFamily: "'Pacifico', sans-serif" }}>{t.app.name}</span>
          </div>
          <p className="text-xs text-slate-400">{t.home.footer}</p>
          <div className="flex items-center gap-3">
            <Link to="/terms" className="text-xs text-primary-600 font-medium hover:underline">{t.auth.termsAndConditions}</Link>
            <span className="text-slate-300">·</span>
            <Link to="/privacy" className="text-xs text-primary-600 font-medium hover:underline">{t.auth.privacyPolicy}</Link>
            <span className="text-slate-300">·</span>
            <Link to="/refund" className="text-xs text-primary-600 font-medium hover:underline">{t.auth.refundPolicy}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ── Components ── */

const COLOR_MAP: Record<string, { bg: string; text: string }> = {
  primary: { bg: 'bg-primary-100', text: 'text-primary-600' },
  blue: { bg: 'bg-blue-100', text: 'text-blue-600' },
  amber: { bg: 'bg-amber-100', text: 'text-amber-600' },
  purple: { bg: 'bg-purple-100', text: 'text-purple-600' },
};

function StepItem({ n, title, desc, icon, color }: { n: number; title: string; desc: string; icon: React.ReactNode; color: string }) {
  const c = COLOR_MAP[color] || COLOR_MAP.primary;
  return (
    <div className="flex items-start gap-4 relative">
      <div className={`w-9 h-9 md:w-10 md:h-10 ${c.bg} rounded-full flex items-center justify-center flex-shrink-0 ${c.text} relative z-10`}>
        {icon}
      </div>
      <div className="pt-0.5">
        <div className={`text-[10px] md:text-xs font-bold uppercase tracking-wider ${c.text} mb-0.5`}>Step {n}</div>
        <div className="text-sm md:text-base font-bold text-slate-900">{title}</div>
        <div className="text-xs md:text-sm text-slate-400 leading-relaxed mt-0.5">{desc}</div>
      </div>
    </div>
  );
}

function WhyCard({ icon, title, desc, bg, iconColor }: { icon: React.ReactNode; title: string; desc: string; bg: string; iconColor: string }) {
  return (
    <div className="glow-border bg-white border border-slate-100 rounded-2xl p-5 md:p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 group cursor-default">
      <div className={`w-14 h-14 md:w-16 md:h-16 ${bg} rounded-2xl flex items-center justify-center mx-auto mb-3 ${iconColor} transition-transform duration-300 group-hover:scale-110`}>
        {icon}
      </div>
      <div className="text-sm md:text-base font-bold text-slate-900 mb-1">{title}</div>
      <div className="text-xs md:text-sm text-slate-400 leading-relaxed">{desc}</div>
    </div>
  );
}

function StoreButton({ type }: { type: 'google' | 'apple' }) {
  return (
    <button className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2.5 hover:border-slate-300 transition-colors">
      {type === 'google' ? (
        <svg viewBox="0 0 512 512" width="16" height="16"><path fill="#4285F4" d="M345.8 174 89.22 32.64l-.16-.09c-4.42-2.4-8.62 3.58-5 7.06L285.19 231.93Z"/><path fill="#34A853" d="M48 59.49v393a4.33 4.33 0 0 0 7.37 3.07L260 256 55.37 56.42A4.33 4.33 0 0 0 48 59.49Z"/><path fill="#FBBC04" d="M89.22 479.36l.16-.09L345.8 338l-60.61-57.95L89.22 479.36Z"/><path fill="#EA4335" d="M400.32 234.54l-54.36-29.22L393.15 256l-47.19 50.68 54.36-29.22 47.17-25.62a14.52 14.52 0 0 0 0-17.3Z"/></svg>
      ) : (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11Z"/></svg>
      )}
      <span className="flex flex-col text-left leading-tight">
        <span className="text-[8px] text-slate-400">{type === 'google' ? 'Get it on' : 'Download on the'}</span>
        <span className="text-[11px] font-semibold text-slate-700">{type === 'google' ? 'Google Play' : 'App Store'}</span>
      </span>
    </button>
  );
}

function AnimatedNumber({ end, suffix, start }: { end: number; suffix: string; decimals: number; start: boolean }) {
  const countUpRef = useRef<HTMLSpanElement>(null);
  const { start: startAnim, reset } = useCountUp({
    ref: countUpRef as React.RefObject<HTMLElement>,
    end,
    duration: 2.5,
    formattingFn: (n: number) => formatNumber(n) + suffix,
    startOnMount: false,
  });

  useEffect(() => {
    if (start) startAnim();
    else reset();
  }, [start]);

  return <span ref={countUpRef} />;
}

function StatsSection() {
  const { t } = useI18n();
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.3 });
  const [data, setData] = useState<{ tailors: number; customers: number; orders: number; measurements: number; karigars: number } | null>(null);

  useEffect(() => {
    const API = import.meta.env.VITE_API_URL || 'http://localhost:3050';
    fetch(`${API}/api/public/stats`)
      .then(r => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) return null;

  const stats = [
    { end: data.tailors, suffix: '', label: t.home.statTailors, icon: <Scissors size={20} />, color: 'text-primary-600', bg: 'bg-primary-50' },
    { end: data.customers, suffix: '', label: t.home.statCustomers, icon: <Users size={20} />, color: 'text-blue-600', bg: 'bg-blue-50' },
    { end: data.orders, suffix: '', label: t.home.statOrders, icon: <TrendingUp size={20} />, color: 'text-amber-600', bg: 'bg-amber-50' },
    { end: data.measurements, suffix: '', label: t.home.statMeasurements, icon: <Ruler size={20} />, color: 'text-purple-600', bg: 'bg-purple-50' },
    { end: data.karigars, suffix: '', label: t.home.statKarigars, icon: <UserCheck size={20} />, color: 'text-violet-600', bg: 'bg-violet-50' },
  ];

  const StatCard = ({ s, i }: { s: typeof stats[0]; i: number }) => (
    <div key={i} className="glow-border bg-white border border-slate-100 rounded-2xl p-5 md:p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 group cursor-default">
      <div className={`w-12 h-12 ${s.bg} rounded-xl flex items-center justify-center mx-auto mb-3 ${s.color} transition-transform duration-300 group-hover:scale-110`}>
        {s.icon}
      </div>
      <div className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-1">
        <AnimatedNumber end={s.end} suffix={s.suffix} decimals={0} start={inView} />
      </div>
      <div className="text-xs md:text-sm text-slate-400 font-medium">{s.label}</div>
    </div>
  );

  return (
    <section ref={ref} className="py-14 md:py-20 bg-gradient-to-b from-primary-50/40 to-white">
      <div className="max-w-5xl mx-auto px-5">
        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 text-center mb-3">{t.home.numbersTitle}</h2>
        <p className="text-sm md:text-base text-slate-400 text-center mb-10">{t.home.numbersDesc}</p>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-6">
          {stats.map((s, i) => (
            <StatCard key={i} s={s} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

interface PublicPlan {
  key: string;
  name: string;
  tier: string;
  duration: string;
  amount: number;
  features: string[];
}

function PricingSection() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<PublicPlan[]>([]);

  useEffect(() => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';
    fetch(`${API_URL}/api/public/plans`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.plans) setPlans(data.plans); })
      .catch(() => {});
  }, []);

  const soloMonthly = plans.find(p => p.key === 'MONTHLY');
  const soloYearly = plans.find(p => p.key === 'YEARLY');
  const studioMonthly = plans.find(p => p.key === 'STUDIO_MONTHLY');
  const studioYearly = plans.find(p => p.key === 'STUDIO_YEARLY');

  const soloMPrice = soloMonthly ? `₹${(soloMonthly.amount / 100).toLocaleString('en-IN')}` : t.subscription.monthlyPrice;
  const soloYPrice = soloYearly ? `₹${(soloYearly.amount / 100).toLocaleString('en-IN')}` : t.subscription.yearlyPrice;
  const studioMPrice = studioMonthly ? `₹${(studioMonthly.amount / 100).toLocaleString('en-IN')}` : t.subscription.studioMonthlyPrice;
  const studioYPrice = studioYearly ? `₹${(studioYearly.amount / 100).toLocaleString('en-IN')}` : t.subscription.studioYearlyPrice;

  const soloFeats = soloMonthly?.features?.length
    ? soloMonthly.features
    : [t.home.pricingSoloFeat1, t.home.pricingSoloFeat2, t.home.pricingSoloFeat3, t.home.pricingSoloFeat4];
  const studioFeats = studioMonthly?.features?.length
    ? studioMonthly.features
    : [t.home.pricingStudioFeat1, t.home.pricingStudioFeat2, t.home.pricingStudioFeat3, t.home.pricingStudioFeat4];

  const soloSave = (soloMonthly && soloYearly) ? Math.round((1 - soloYearly.amount / (soloMonthly.amount * 12)) * 100) : 33;
  const studioSave = (studioMonthly && studioYearly) ? Math.round((1 - studioYearly.amount / (studioMonthly.amount * 12)) * 100) : 33;

  return (
    <section className="py-14 md:py-20 bg-gradient-to-b from-white to-slate-50">
      <div className="max-w-5xl mx-auto px-5">
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 text-center mb-2">{t.home.pricingTitle}</h2>
        <p className="text-sm md:text-base text-slate-400 text-center mb-10">{t.home.pricingSubtitle}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 max-w-2xl mx-auto">

          {/* Customer pricing — hidden for pilot
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.home.pricingCustomerTitle}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-slate-900">{t.home.pricingCustomerPrice}</span>
              </div>
              <p className="text-sm text-slate-400 mt-1">{t.home.pricingCustomerDesc}</p>
            </div>
            <ul className="space-y-2.5 flex-1">
              {[t.home.pricingCustomerFeat1, t.home.pricingCustomerFeat2, t.home.pricingCustomerFeat3, t.home.pricingCustomerFeat4].map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <Check size={16} className="text-green-500 shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
            <button onClick={() => navigate('/auth?role=CUSTOMER&mode=signup')} className="mt-6 w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-colors">
              {t.home.getStarted}
            </button>
          </div>
          */}

          {/* Solo Tailor */}
          <div className="relative bg-white border-2 border-primary-500 rounded-2xl p-6 flex flex-col shadow-lg shadow-primary-100">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-primary-600 text-white text-xs font-bold px-3 py-1 rounded-full">
              <Sparkles size={12} />
              {t.home.pricingPopular}
            </div>
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.home.pricingSoloTitle}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-slate-900">{soloMPrice}</span>
                <span className="text-sm text-slate-400">{t.subscription.perMonth}</span>
              </div>
              <p className="text-sm text-slate-400 mt-1">{soloYPrice}{t.subscription.perYear} · {soloSave > 0 ? `Save ${soloSave}%` : t.subscription.save}</p>
            </div>
            <div className="bg-primary-50 text-primary-700 text-xs font-semibold px-3 py-1.5 rounded-lg mb-4 inline-block w-fit">
              {t.home.pricingTrialBadge}
            </div>
            <ul className="space-y-2.5 flex-1">
              {soloFeats.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <Check size={16} className="text-primary-500 shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
            <button onClick={() => navigate('/auth?role=TAILOR&mode=signup&biz=solo')} className="mt-6 w-full py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors">
              {t.home.getStarted}
            </button>
          </div>

          {/* Studio */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.home.pricingStudioTitle}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-slate-900">{studioMPrice}</span>
                <span className="text-sm text-slate-400">{t.subscription.perMonth}</span>
              </div>
              <p className="text-sm text-slate-400 mt-1">{studioYPrice}{t.subscription.perYear} · {studioSave > 0 ? `Save ${studioSave}%` : t.subscription.save}</p>
            </div>
            <div className="bg-violet-50 text-violet-700 text-xs font-semibold px-3 py-1.5 rounded-lg mb-4 inline-block w-fit">
              {t.home.pricingTrialBadge}
            </div>
            <ul className="space-y-2.5 flex-1">
              {studioFeats.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <Check size={16} className="text-violet-500 shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
            <button onClick={() => navigate('/auth?role=TAILOR&mode=signup&biz=studio')} className="mt-6 w-full py-3 bg-violet-600 text-white rounded-xl font-semibold text-sm hover:bg-violet-700 transition-colors">
              {t.home.getStarted}
            </button>
          </div>

        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  const { t } = useI18n();
  const [showAll, setShowAll] = useState(false);

  const faqs = [
    { q: t.home.faq1Q, a: t.home.faq1A },
    { q: t.home.faq7Q, a: t.home.faq7A },
    { q: t.home.faq9Q, a: t.home.faq9A },
    { q: t.home.faq10Q, a: t.home.faq10A },
    { q: t.home.faq8Q, a: t.home.faq8A },
    { q: t.home.faq11Q, a: t.home.faq11A },
    { q: t.home.faq3Q, a: t.home.faq3A },
    // { q: t.home.faq4Q, a: t.home.faq4A }, // Customer seeing orders — hidden for pilot
    { q: t.home.faq5Q, a: t.home.faq5A },
    { q: t.home.faq6Q, a: t.home.faq6A },
    { q: t.home.faq2Q, a: t.home.faq2A },
    { q: t.home.faq12Q, a: t.home.faq12A },
    { q: t.home.faq13Q, a: t.home.faq13A },
    { q: t.home.faq14Q, a: t.home.faq14A },
    { q: t.home.faq15Q, a: t.home.faq15A },
  ];

  const visible = showAll ? faqs : faqs.slice(0, 5);

  return (
    <section id="faq" className="py-14 md:py-20 bg-slate-50">
      <div className="max-w-3xl mx-auto px-5">
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 text-center mb-10">{t.home.faqTitle}</h2>
        <div className="space-y-3">
          {visible.map((f, i) => (
            <FaqItem key={i} q={f.q} a={f.a} />
          ))}
        </div>
        {faqs.length > 5 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="mt-5 w-full flex items-center justify-center gap-2 py-3 text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors"
          >
            {showAll ? t.home.faqShowLess : t.home.faqShowMore}
            <ChevronDown size={16} className={`transition-transform duration-200 ${showAll ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>
    </section>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <span className="text-sm md:text-base font-semibold text-slate-900 pr-4">{q}</span>
        <ChevronDown size={18} className={`text-slate-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-5 pb-4 -mt-1">
          <p className="text-sm text-slate-500 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

function ContactSection() {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [hp, setHp] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const loadedAt = useRef(Date.now());

  const nameErr = name.trim().length > 0 && name.trim().length < 2;
  const emailErr = email.trim().length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const msgErr = message.trim().length > 0 && message.trim().length < 10;
  const canSubmit = name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && message.trim().length >= 10;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit || status === 'sending') return;

    setStatus('sending');
    setErrorMsg('');
    try {
      const res = await fetch(`${API_URL}/api/public/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          _hp: hp,
          _t: loadedAt.current,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'Failed to send');
      }
      setStatus('sent');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <section id="contact" className="py-14 md:py-20">
        <div className="max-w-xl mx-auto px-5 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <Check size={28} className="text-green-600" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 mb-2">{t.home.contactSent}</h2>
          <p className="text-sm text-slate-500">{t.home.contactSentDesc}</p>
        </div>
      </section>
    );
  }

  return (
    <section id="contact" className="py-14 md:py-20 bg-slate-50">
      <div className="max-w-xl mx-auto px-5">
        <div className="text-center mb-8">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 mb-3">{t.settings.contactUs}</h2>
          <p className="text-sm md:text-base text-slate-400">{t.home.contactDesc}</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 md:p-8 space-y-5">
          {/* Honeypot — hidden from real users */}
          <input
            type="text"
            name="website"
            value={hp}
            onChange={e => setHp(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0 }}
          />

          <div>
            <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1.5">{t.home.contactName}</label>
            <input
              id="contact-name"
              type="text"
              maxLength={100}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={t.home.contactNamePh}
              className={`w-full px-4 py-3 rounded-xl border ${nameErr ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-colors`}
            />
            {nameErr && <p className="text-xs text-rose-500 mt-1">{t.home.contactNameErr}</p>}
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1.5">{t.home.contactEmail}</label>
            <input
              id="contact-email"
              type="email"
              maxLength={200}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder={t.home.contactEmailPh}
              className={`w-full px-4 py-3 rounded-xl border ${emailErr ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-colors`}
            />
            {emailErr && <p className="text-xs text-rose-500 mt-1">{t.home.contactEmailErr}</p>}
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 mb-1.5">{t.home.contactMessage}</label>
            <textarea
              id="contact-message"
              maxLength={2000}
              rows={4}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={t.home.contactMessagePh}
              className={`w-full px-4 py-3 rounded-xl border ${msgErr ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-colors resize-none`}
            />
            <div className="flex items-center justify-between mt-1">
              {msgErr ? <p className="text-xs text-rose-500">{t.home.contactMessageErr}</p> : <span />}
              <span className="text-xs text-slate-300">{message.length}/2000</span>
            </div>
          </div>

          {status === 'error' && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
              <p className="text-sm text-rose-600">{errorMsg}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit || status === 'sending'}
            className="w-full py-3 bg-primary-600 text-white font-semibold text-sm rounded-xl hover:bg-primary-700 active:bg-primary-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {status === 'sending' ? t.home.contactSending : t.home.contactSubmit}
          </button>
        </form>
      </div>
    </section>
  );
}
