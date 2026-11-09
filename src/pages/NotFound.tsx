import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/context';

export default function NotFound() {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5">
      <p className="text-8xl font-extrabold text-primary-200">404</p>
      <h1 className="text-xl font-bold text-slate-900 mt-4">{t.notFound.title}</h1>
      <p className="text-sm text-slate-400 mt-2 text-center">{t.notFound.message}</p>
      <button
        onClick={() => navigate('/')}
        className="mt-8 px-6 py-3 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 transition-colors"
      >
        {t.notFound.goHome}
      </button>
    </div>
  );
}
