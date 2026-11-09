import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '../i18n/context';

export default function Privacy() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const p = t.privacy;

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

        <h1 className="text-2xl font-bold text-slate-900 mb-1">{p.title}</h1>
        <p className="text-sm text-slate-400 mb-4">{p.lastUpdated}</p>
        <p className="text-sm text-slate-600 leading-relaxed mb-8">{p.intro}</p>

        <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s1Title}</h2>
            <p>{p.s1Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {p.s1Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s2Title}</h2>
            <p>{p.s2Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {p.s2Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s3Title}</h2>
            <p>{p.s3Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s4Title}</h2>
            <p>{p.s4Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {p.s4Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s5Title}</h2>
            <p>{p.s5Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s6Title}</h2>
            <p>{p.s6Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s7Title}</h2>
            <p>{p.s7Text}</p>
            <ul className="list-disc ps-5 mt-2 space-y-1">
              {p.s7Items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
            <p className="mt-2 text-slate-500">{p.s7Extra}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s8Title}</h2>
            <p>{p.s8Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s9Title}</h2>
            <p>{p.s9Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s10Title}</h2>
            <p>{p.s10Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s11Title}</h2>
            <p>{p.s11Text}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s12Title}</h2>
            <p className="mb-2">{p.s12Text}</p>
            <div className="bg-slate-50 rounded-xl p-4 space-y-1">
              <p className="font-semibold text-slate-800">{p.s12Name}</p>
              <p>
                <a href="mailto:support@darzibook.com" className="text-primary-600 font-medium">
                  {p.s12Email}
                </a>
              </p>
              <p className="text-xs text-slate-500 mt-2">{p.s12Response}</p>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">{p.s13Title}</h2>
            <p>
              {p.s13Text}{' '}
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
            <Link to="/refund" className="text-primary-600 font-medium hover:underline">
              Refund & Cancellation Policy
            </Link>.
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 text-center text-xs text-slate-400">
          {p.copyright}
        </div>
      </div>
    </div>
  );
}
