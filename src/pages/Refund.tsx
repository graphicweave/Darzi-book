import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '../i18n/context';

export default function Refund() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const r = t.refund;

  return (
    <div className="min-h-dvh bg-white">
      <div className="max-w-2xl mx-auto px-5 py-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-slate-500 text-sm font-medium active:text-slate-700 mb-6"
        >
          <ArrowLeft size={18} />
          {t.common.back}
        </button>

        <h1 className="text-2xl font-bold text-slate-900 mb-1">{r.title}</h1>
        <p className="text-sm text-slate-400 mb-4">{r.lastUpdated}</p>
        <p className="text-sm text-slate-600 leading-relaxed mb-8">{r.intro}</p>

        <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s1Title}</h2>
            <p>{r.s1Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {r.s1Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
            <p className="mt-2 text-slate-500">{r.s1Extra}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s2Title}</h2>
            <p>{r.s2Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s3Title}</h2>
            <p>{r.s3Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s4Title}</h2>
            <p>{r.s4Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s5Title}</h2>
            <p>{r.s5Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s6Title}</h2>
            <p>{r.s6Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {r.s6Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s7Title}</h2>
            <p className="mb-2">{r.s7Text}</p>
            <p className="mb-2">
              <a href="mailto:support@darzibook.com" className="text-primary-600 font-medium">
                support@darzibook.com
              </a>
            </p>
            <p className="mb-1">Please include the following:</p>
            <ul className="list-disc ps-5 space-y-1">
              {r.s7Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
            <p className="mt-2 text-slate-500">{r.s7Extra}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s8Title}</h2>
            <p>{r.s8Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {r.s8Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s9Title}</h2>
            <p>{r.s9Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s10Title}</h2>
            <p>{r.s10Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{r.s11Title}</h2>
            <p>
              {r.s11Text}{' '}
              <a href="mailto:support@darzibook.com" className="text-primary-600 font-medium">
                support@darzibook.com
              </a>
            </p>
          </section>

          <div className="bg-slate-50 rounded-xl p-4 text-xs text-slate-500">
            Also see our{' '}
            <Link to="/terms" className="text-primary-600 font-medium hover:underline">
              Terms & Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-primary-600 font-medium hover:underline">
              Privacy Policy
            </Link>.
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 text-center text-xs text-slate-400">
          {r.copyright}
        </div>
      </div>
    </div>
  );
}
