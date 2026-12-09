import { useI18n, type Lang } from '../i18n/context';
import { Scissors, Globe, ChevronDown } from 'lucide-react';
import { useState } from 'react';

const LANGUAGES: { value: Lang; native: string; english: string }[] = [
  { value: 'en', native: 'English', english: 'English' },
  { value: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { value: 'ur', native: 'اردو', english: 'Urdu' },
];

export default function LanguagePicker({ onDone }: { onDone: () => void }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);

  function pick(l: Lang) {
    setLang(l);
    setOpen(false);
    try { localStorage.setItem('darzibook-lang-picked', '1'); } catch {}
    setTimeout(() => onDone(), 200);
  }

  const selected = LANGUAGES.find(l => l.value === lang)!;

  return (
    <div className="min-h-dvh bg-[#0a3d2a] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      {/* Subtle diagonal light rays */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[200%] h-[200%] opacity-[0.06]"
          style={{
            background: 'conic-gradient(from 0deg at 50% 30%, transparent 0deg, rgba(255,255,255,0.3) 15deg, transparent 30deg, transparent 90deg, rgba(255,255,255,0.2) 105deg, transparent 120deg, transparent 180deg, rgba(255,255,255,0.15) 195deg, transparent 210deg, transparent 270deg, rgba(255,255,255,0.25) 285deg, transparent 300deg, transparent 360deg)',
          }}
        />
      </div>

      {/* Logo */}
      <div className="relative mb-16">
        <div className="w-36 h-36 bg-gradient-to-br from-[#0d4a33] to-[#07301f] rounded-[2rem] flex flex-col items-center justify-center shadow-2xl shadow-black/40 border border-white/[0.08]">
          <Scissors size={52} className="text-white/90 mb-2" />
          <span className="text-white text-lg tracking-[0.2em] font-semibold">DarziBook</span>
        </div>
      </div>

      {/* Choose language */}
      <div className="flex items-center gap-2 text-white/80 mb-4">
        <Globe size={16} />
        <span className="text-sm font-medium">{t.settings.chooseLanguage}</span>
      </div>

      {/* Dropdown */}
      <div className="relative w-full max-w-[280px]">
        <button
          onClick={() => setOpen(!open)}
          className="w-full flex items-center justify-between px-5 py-3.5 bg-white rounded-xl text-slate-800 text-base font-medium shadow-lg"
        >
          <span>{selected.native}</span>
          <ChevronDown size={20} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl overflow-hidden z-10">
            {LANGUAGES.map(l => (
              <button
                key={l.value}
                onClick={() => pick(l.value)}
                className={`w-full text-left px-5 py-3.5 text-base transition-colors ${
                  l.value === lang
                    ? 'bg-primary-50 text-primary-700 font-semibold'
                    : 'text-slate-700 active:bg-slate-50'
                }`}
              >
                {l.native}
                <span className="text-xs text-slate-400 ml-2">{l.english}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
