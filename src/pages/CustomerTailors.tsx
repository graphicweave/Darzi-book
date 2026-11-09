import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scissors, ChevronRight, AlertCircle } from 'lucide-react';
import { useApi } from '../auth/context';
import { useI18n } from '../i18n/context';
import { ListLoader } from '../components/PageLoader';

interface Tailor {
  tailorId: number;
  tailorName: string;
  shopName: string | null;
  phone: string;
  customerId: number;
  active: boolean;
}

export default function CustomerTailors() {
  const navigate = useNavigate();
  const api = useApi();
  const { t } = useI18n();
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/customer/tailors')
      .then(setTailors)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
        <h3 className="text-lg font-bold text-slate-800 mb-4">{t.customerDash.myTailors}</h3>
        <ListLoader count={3} />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
      <h3 className="text-lg font-bold text-slate-800 mb-4">{t.customerDash.myTailors}</h3>

      {tailors.length === 0 ? (
        <div className="bg-slate-50 rounded-2xl p-6 text-center">
          <Scissors size={32} className="text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-600">{t.customerDash.noTailors}</p>
          <p className="text-xs text-slate-400 mt-1">{t.customerDash.noTailorsDesc}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {tailors.map(tailor => tailor.active ? (
            <button
              key={tailor.tailorId}
              onClick={() => navigate(`/tailor/${tailor.tailorId}`)}
              className="w-full flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 active:bg-slate-50 transition-colors text-left"
            >
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Scissors size={22} className="text-primary-600" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold text-slate-800">{tailor.tailorName}</div>
                {tailor.shopName && <div className="text-xs text-slate-400">{tailor.shopName}</div>}
                <div className="text-xs text-slate-400">{tailor.phone}</div>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </button>
          ) : (
            <div
              key={tailor.tailorId}
              className="w-full p-4 bg-white rounded-2xl border border-slate-100 opacity-60 pointer-events-none select-none"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0 blur-[2px]">
                  <Scissors size={22} className="text-slate-400" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-slate-500">{tailor.tailorName}</div>
                  {tailor.shopName && <div className="text-xs text-slate-300 blur-[1px]">{tailor.shopName}</div>}
                </div>
              </div>
              <div className="flex items-start gap-2 mt-2 pt-2 border-t border-slate-100">
                <AlertCircle size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-slate-500">{t.customerDash.tailorExpired.replace('{name}', tailor.tailorName)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
