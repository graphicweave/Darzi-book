import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Pencil, Trash2 } from 'lucide-react';
import { useGarmentsLoading, deleteGarment } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import type { ApiGarment } from '../hooks/useDB';
import ConfirmDialog from '../components/ConfirmDialog';
import { ListLoader } from '../components/PageLoader';
import EmptyState from '../components/EmptyState';
import MeasuringTape from '../components/MeasuringTape';

export default function Services() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: garments, loading } = useGarmentsLoading();
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<ApiGarment | null>(null);

  async function handleDelete() {
    if (!deleting) return;
    await deleteGarment(deleting.id);
    setDeleting(null);
    toast(t.toast.garmentDeleted);
  }

  const filtered = garments?.filter(g =>
    !search.trim() || g.name.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="relative pb-24 md:pb-0">
      {/* Mobile header */}
      <div className="md:hidden">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
          <MeasuringTape />
          <div className="relative z-10 px-5 pt-8 pb-4">
            <h1 className="text-2xl font-bold text-slate-900">{t.settings.myGarments || 'Services'}</h1>
            <p className="text-xs text-slate-400 mt-0.5">{t.settings.myGarmentsDesc || 'Add the garments you stitch'}</p>

            <div className="mt-4">
              <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={t.settings.searchServices}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden md:block">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t.settings.myGarments || 'Services'}</h1>
            <p className="text-xs text-slate-400 mt-0.5">{t.settings.myGarmentsDesc || 'Add the garments you stitch'}</p>
          </div>
          <button
            onClick={() => navigate('/services/new')}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold active:bg-primary-700 transition-colors"
          >
            <Plus size={16} /> {t.common.add}
          </button>
        </div>
        <div className="relative max-w-sm mb-4">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t.settings.searchServices}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Service list */}
      <div className="px-5 md:px-0">
        {loading ? (
          <ListLoader count={3} />
        ) : filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map(g => {
              const fieldsCount = Array.isArray(g.fields) ? g.fields.length : 0;
              return (
                <div
                  key={g.id}
                  className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3"
                >
                  <div className="w-11 h-11 bg-primary-50 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-lg">👕</span>
                  </div>
                  <button
                    onClick={() => navigate(`/services/${g.id}/edit`)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <h4 className="text-sm font-bold text-slate-900">{g.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {(t.settings.measurementFieldCount || '{count} measurement fields').replace('{count}', String(fieldsCount))}
                    </p>
                  </button>
                  <button
                    onClick={() => navigate(`/services/${g.id}/edit`)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100 active:bg-slate-200 transition-colors shrink-0"
                  >
                    <Pencil size={15} className="text-slate-400" />
                  </button>
                  <button
                    onClick={() => setDeleting(g)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-rose-50 active:bg-rose-100 transition-colors shrink-0"
                  >
                    <Trash2 size={15} className="text-rose-400" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : garments && garments.length === 0 ? (
          <EmptyState
            icon="🧵"
            title={t.settings.noGarments || 'No services yet'}
            description={t.settings.noGarmentsDesc || 'Add the garments you stitch to get started'}
            action={
              <button
                onClick={() => navigate('/services/new')}
                className="px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors"
              >
                {t.settings.addGarment}
              </button>
            }
          />
        ) : search.trim() ? (
          <div className="text-center py-8">
            <p className="text-sm text-slate-400">{(t.settings.noSearchResults || 'No services match "{query}"').replace('{query}', search)}</p>
          </div>
        ) : null}
      </div>

      {/* Floating add button — mobile */}
      <div className="md:hidden fixed bottom-20 left-0 right-0 flex justify-center z-30">
        <button
          onClick={() => navigate('/services/new')}
          className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-full active:bg-primary-700 transition-colors font-semibold text-sm shadow-lg shadow-primary-600/25"
        >
          <Plus size={18} />
          {t.settings.addGarment}
        </button>
      </div>

      <ConfirmDialog
        open={!!deleting}
        title={t.settings.deleteGarmentTitle || 'Delete Service'}
        message={(t.settings.deleteGarmentMessage || 'Delete {name}?').replace('{name}', deleting?.name ?? '')}
        confirmLabel={t.common.delete}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
