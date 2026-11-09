import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import en, { type Translations } from './en';
import hi from './hi';
import ur from './ur';

export type Lang = 'en' | 'hi' | 'ur';

const TRANSLATIONS: Record<Lang, Translations> = { en, hi, ur };

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

interface I18nContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translations;
  isRTL: boolean;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'en',
  setLang: () => {},
  t: en,
  isRTL: false,
});

function isValidLang(v: unknown): v is Lang {
  return v === 'en' || v === 'hi' || v === 'ur';
}

function getSavedLang(): Lang {
  try {
    const saved = localStorage.getItem('darzibook-lang');
    if (isValidLang(saved)) return saved;
  } catch {}
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getSavedLang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('darzibook-lang', l); } catch {}

    const token = localStorage.getItem('darzibook-token');
    if (token) {
      fetch(`${API_URL}/api/auth/lang`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lang: l }),
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'ur' ? 'ur' : lang === 'hi' ? 'hi' : 'en';
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    function onUserLang(e: Event) {
      const detail = (e as CustomEvent<string>).detail;
      if (isValidLang(detail)) {
        setLangState(detail);
        try { localStorage.setItem('darzibook-lang', detail); } catch {}
      }
    }
    window.addEventListener('darzibook-user-lang', onUserLang);
    return () => window.removeEventListener('darzibook-user-lang', onUserLang);
  }, []);

  const value: I18nContextType = {
    lang,
    setLang,
    t: TRANSLATIONS[lang],
    isRTL: lang === 'ur',
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
