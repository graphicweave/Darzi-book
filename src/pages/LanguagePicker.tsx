import { useI18n, type Lang } from '../i18n/context';
import { Scissors, Globe } from 'lucide-react';

const LANGUAGES: { value: Lang; native: string; english: string }[] = [
  { value: 'en', native: 'English', english: 'English' },
  { value: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { value: 'ur', native: 'اردو', english: 'Urdu' },
];

export default function LanguagePicker({ onDone }: { onDone: () => void }) {
  const { lang, setLang } = useI18n();

  function pick(l: Lang) {
    setLang(l);
    onDone();
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-primary-50 to-white flex flex-col items-center justify-center px-6">
      <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mb-6">
        <Scissors size={32} className="text-primary-600" />
      </div>

      <h1 className="text-2xl font-extrabold text-slate-900 mb-1">DarziBook</h1>
      <p className="text-sm text-slate-500 mb-8 flex items-center gap-1.5">
        <Globe size={14} />
        Choose your language
      </p>

      <div className="w-full max-w-xs space-y-3">
        {LANGUAGES.map(l => (
          <button
            key={l.value}
            onClick={() => pick(l.value)}
            className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl border-2 transition-all ${
              lang === l.value
                ? 'border-primary-500 bg-primary-50 shadow-md shadow-primary-200/50'
                : 'border-slate-200 bg-white hover:border-primary-300 hover:bg-primary-50/30'
            }`}
          >
            <div className="text-left">
              <div className={`text-lg font-bold ${lang === l.value ? 'text-primary-700' : 'text-slate-800'}`}>
                {l.native}
              </div>
              <div className="text-xs text-slate-400">{l.english}</div>
            </div>
            {lang === l.value && (
              <div className="w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
