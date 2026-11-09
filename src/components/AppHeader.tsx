import { useI18n } from '../i18n/context';
import { Scissors } from 'lucide-react';
import LangDropdown from './LangDropdown';

export default function AppHeader() {
  const { lang, setLang, t } = useI18n();

  return (
    <div className="bg-primary-600 text-white px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
          <Scissors size={18} />
        </div>
        <div>
          <h1 className="text-base font-bold leading-tight">{t.app.name}</h1>
          <p className="text-[10px] text-primary-200 leading-tight">{t.app.tagline}</p>
        </div>
      </div>
      <LangDropdown lang={lang} setLang={setLang} />
    </div>
  );
}
