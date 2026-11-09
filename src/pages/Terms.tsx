import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '../i18n/context';

export default function Terms() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const tr = t.terms;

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

        <h1 className="text-2xl font-bold text-slate-900 mb-1">{tr.title}</h1>
        <p className="text-sm text-slate-400 mb-8">{tr.lastUpdated}</p>

        <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s1Title}</h2>
            <p>{tr.s1Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s2Title}</h2>
            <p>{tr.s2Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s3Title}</h2>
            <p>{tr.s3Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s4Title}</h2>
            <p>{tr.s4Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {tr.s4Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s5Title}</h2>
            <ul className="list-disc ps-5 space-y-1">
              {tr.s5Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s6Title}</h2>
            <ul className="list-disc ps-5 space-y-1">
              {tr.s6Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s7Title}</h2>
            <p>{tr.s7Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s8Title}</h2>
            <p>{tr.s8Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s9Title}</h2>
            <p>{tr.s9Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s10Title}</h2>
            <p>{tr.s10Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s11Title}</h2>
            <p>{tr.s11Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{tr.s12Title}</h2>
            <p>
              {tr.s12Text}{' '}
              <a href="mailto:support@darzibook.com" className="text-primary-600 font-medium">
                support@darzibook.com
              </a>
            </p>
          </section>

          <div className="bg-slate-50 rounded-xl p-4 text-xs text-slate-500">
            Also see our{' '}
            <Link to="/privacy" className="text-primary-600 font-medium hover:underline">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link to="/refund" className="text-primary-600 font-medium hover:underline">
              Refund & Cancellation Policy
            </Link>.
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 text-center text-xs text-slate-400">
          {tr.copyright}
        </div>
      </div>
    </div>
  );
}
