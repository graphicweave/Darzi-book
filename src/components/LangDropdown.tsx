import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { useI18n, type Lang } from '../i18n/context';

const LANGUAGES: { value: Lang; label: string; native: string }[] = [
  { value: 'en', label: 'EN', native: 'English' },
  { value: 'hi', label: 'HI', native: 'हिन्दी' },
  { value: 'ur', label: 'UR', native: 'اردو' },
];

interface Props {
  lang: Lang;
  setLang: (l: Lang) => void;
  variant?: 'light' | 'dark';
}

export default function LangDropdown({ lang, setLang, variant = 'dark' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { isRTL } = useI18n();

  useEffect(() => {
    if (!open) return;
    function handleClick(e: PointerEvent | TouchEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', handleClick);
    return () => document.removeEventListener('pointerdown', handleClick);
  }, [open]);

  const current = LANGUAGES.find(l => l.value === lang)!;

  const isLight = variant === 'light';

  return (
    <div ref={ref} className="relative" dir="ltr">
      <button
        onPointerUp={() => setOpen(!open)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
          isLight
            ? 'bg-slate-100 text-slate-700 active:bg-slate-200'
            : 'bg-primary-700 text-primary-100 active:bg-primary-600'
        }`}
      >
        <Globe size={14} />
        <span>{current.native}</span>
        <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className={`absolute top-full mt-1 min-w-[130px] rounded-xl shadow-lg border overflow-hidden z-50 ${isRTL ? 'left-0' : 'right-0'} ${
          isLight ? 'bg-white border-slate-200' : 'bg-white border-slate-200'
        }`}>
          {LANGUAGES.map(l => (
            <button
              key={l.value}
              onPointerUp={() => { setLang(l.value); setOpen(false); }}
              className={`w-full px-3 py-2.5 text-left text-sm flex items-center justify-between transition-colors ${
                lang === l.value
                  ? 'bg-primary-50 text-primary-700 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50 active:bg-slate-100'
              }`}
            >
              <span>{l.native}</span>
              {lang === l.value && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
