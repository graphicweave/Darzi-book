import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, Plus, Trash2, Loader2, GripVertical, ImagePlus } from 'lucide-react';
import { useGarmentsLoading, addGarment, updateGarment, uploadGarmentImage } from '../hooks/useDB';
import { imageUrl } from '../api/client';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { DetailLoader } from '../components/PageLoader';
import MeasuringTape from '../components/MeasuringTape';

function initFields(existing: any): string[] {
  if (!existing?.fields) return [''];
  let raw: any = existing.fields;
  if (typeof raw === 'string') try { raw = JSON.parse(raw); } catch { raw = []; }
  if (!Array.isArray(raw) || raw.length === 0) return [''];
  return raw.map((f: any) => typeof f === 'string' ? f : f.label ?? f.key ?? '');
}

export default function ServiceForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');
  const { t } = useI18n();
  const { toast } = useToast();
  const { data: garments, loading } = useGarmentsLoading();
  const existing = isEdit ? garments?.find(g => g.id === Number(id)) : null;

  const [name, setName] = useState('');
  const [imgPath, setImgPath] = useState('');
  const [fields, setFields] = useState<string[]>(['']);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(!isEdit);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (existing && !initialized) {
      setName(existing.name);
      setImgPath(existing.imageUrl ?? '');
      setFields(initFields(existing));
      setInitialized(true);
    }
  }, [existing, initialized]);

  if (isEdit && loading && !initialized) {
    return (
      <div>
        <div className="relative md:hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
          <MeasuringTape />
          <div className="relative z-10 flex items-center gap-2 px-4 h-14">
            <button onClick={() => navigate('/services')} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
              <ChevronLeft size={22} />
            </button>
            <h1 className="text-lg font-bold text-slate-900">{t.settings.editGarment || 'Edit Service'}</h1>
          </div>
        </div>
        <DetailLoader />
      </div>
    );
  }

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const path = await uploadGarmentImage(file);
      setImgPath(path);
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  }

  function updateField(i: number, val: string) {
    setFields(fields.map((f, j) => j === i ? val : f));
  }

  function removeField(i: number) {
    if (fields.length <= 1) return;
    setFields(fields.filter((_, j) => j !== i));
  }

  function addField() {
    setFields([...fields, '']);
  }

  function buildFieldsPayload(): { key: string; label: string }[] {
    return fields
      .map(f => f.trim())
      .filter(Boolean)
      .map(label => ({
        key: label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
        label,
      }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || saving) return;
    const fieldsPayload = buildFieldsPayload();
    if (fieldsPayload.length === 0) return;
    setSaving(true);

    try {
      if (isEdit && existing) {
        await updateGarment(existing.id, { name: name.trim(), imageUrl: imgPath || undefined, fields: fieldsPayload });
        toast(t.toast.garmentUpdated);
        navigate('/services', { replace: true });
      } else {
        await addGarment({ name: name.trim(), imageUrl: imgPath || undefined, fields: fieldsPayload });
        toast(t.toast.garmentAdded);
        if (returnTo) {
          const sep = returnTo.includes('?') ? '&' : '?';
          navigate(`${returnTo}${sep}garment=${encodeURIComponent(name.trim())}`, { replace: true });
        } else {
          navigate('/services', { replace: true });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  const previewSrc = imageUrl(imgPath);
  const hasNoFields = fields.every(f => !f.trim());
  const validFieldsCount = fields.filter(f => f.trim()).length;
  const headerTitle = isEdit ? (t.settings.editGarment || 'Edit Service') : (t.settings.newGarment || 'Add Service');
  const goBack = () => returnTo ? navigate(returnTo, { replace: true }) : navigate('/services');

  return (
    <div className="pb-24 md:pb-0">
      {/* Mobile header */}
      <div className="relative md:hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
        <MeasuringTape />
        <div className="relative z-10 flex items-center gap-2 px-4 h-14">
          <button onClick={goBack} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
            <ChevronLeft size={22} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">{headerTitle}</h1>
            <p className="text-xs text-slate-400">{t.settings.myGarmentsDesc || 'Add the garments you stitch'}</p>
          </div>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden md:block">
        <div className="flex items-center gap-2 px-0 h-16">
          <button onClick={goBack} className="p-2 -ml-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors">
            <ChevronLeft size={22} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{headerTitle}</h1>
            <p className="text-xs text-slate-400">{t.settings.myGarmentsDesc || 'Add the garments you stitch'}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="px-5 md:px-0 py-4 space-y-5 md:max-w-2xl">
        {/* Garment photo upload */}
        <input ref={fileRef} type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
        {previewSrc ? (
          <div className="relative w-full aspect-[16/9] bg-primary-50 rounded-2xl overflow-hidden border-2 border-dashed border-primary-200">
            <img src={previewSrc} alt="preview" className="w-full h-full object-cover" />
            <div className="absolute bottom-3 right-3 flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="px-3 py-1.5 bg-white/90 backdrop-blur rounded-lg text-xs font-semibold text-slate-700 active:bg-white transition-colors shadow-sm"
              >
                {t.order.changePhoto}
              </button>
              <button
                type="button"
                onClick={() => setImgPath('')}
                className="px-3 py-1.5 bg-white/90 backdrop-blur rounded-lg text-xs font-semibold text-rose-500 active:bg-white transition-colors shadow-sm"
              >
                {t.order.removePhoto}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="w-full flex flex-col items-center gap-2 py-10 bg-primary-50 border-2 border-dashed border-primary-200 rounded-2xl text-slate-400 active:border-primary-400 transition-colors"
          >
            {uploading ? (
              <Loader2 size={28} className="animate-spin text-primary-400" />
            ) : (
              <ImagePlus size={28} className="text-slate-400" />
            )}
            <span className="text-sm font-medium text-slate-500">
              {uploading ? (t.settings.uploading || 'Uploading...') : t.settings.uploadGarmentPhoto}
            </span>
            <span className="text-xs text-slate-400">{t.settings.garmentIconDesc}</span>
          </button>
        )}

        {/* Garment name */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.settings.garmentNameLabel}</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder={t.settings.garmentNamePlaceholder}
            className="w-full px-4 py-3 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
          />
        </div>

        {/* Measurement fields */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t.settings.measurementFieldsLabel}</h3>
              <p className="text-xs text-slate-400 mt-0.5">{t.settings.measurementFieldsDesc}</p>
            </div>
            <span className="text-xs font-semibold text-primary-600">{validFieldsCount} fields</span>
          </div>

          <div className="space-y-2 mt-3">
            {fields.map((field, i) => (
              <div key={i} className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-3 py-3">
                <GripVertical size={16} className="text-slate-300 shrink-0" />
                <input
                  type="text"
                  value={field}
                  onChange={e => updateField(i, e.target.value)}
                  placeholder={`Field name (e.g. Chest, Length)`}
                  className="flex-1 text-sm bg-transparent focus:outline-none placeholder:text-slate-400"
                />
                <span className="text-xs text-slate-400 shrink-0">{t.settings.inchesUnit}</span>
                <button
                  type="button"
                  onClick={() => removeField(i)}
                  className="p-1 text-slate-300 hover:text-rose-400 active:text-rose-500 transition-colors shrink-0"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addField}
            className="flex items-center gap-2 mt-3 w-full justify-center py-3 bg-white rounded-xl border border-dashed border-slate-200 text-sm font-semibold text-slate-600 active:bg-slate-50 transition-colors"
          >
            <Plus size={16} />
            {t.settings.addMeasurementFieldBtn}
          </button>

          {hasNoFields && name.trim() && (
            <p className="text-xs text-rose-500 mt-2">{t.settings.measurementFieldsRequired || 'At least one measurement field is required'}</p>
          )}
        </div>

        {/* Fixed bottom submit button on mobile */}
        <div className="md:hidden fixed bottom-20 left-0 right-0 px-5 z-30">
          <button
            type="submit"
            disabled={saving || uploading || !name.trim() || hasNoFields}
            className="w-full py-3.5 bg-primary-600 text-white rounded-2xl font-semibold text-sm active:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25 disabled:opacity-50"
          >
            {saving ? '...' : isEdit ? (t.common.saveChanges || 'Save Changes') : (t.settings.addGarment || 'Add Service')}
          </button>
        </div>

        {/* Desktop submit */}
        <div className="hidden md:block">
          <button
            type="submit"
            disabled={saving || uploading || !name.trim() || hasNoFields}
            className="w-full py-4 bg-primary-600 text-white rounded-xl font-semibold text-base active:bg-primary-700 transition-colors disabled:opacity-50"
          >
            {saving ? '...' : isEdit ? (t.common.saveChanges || 'Save Changes') : (t.settings.addGarment || 'Add Service')}
          </button>
        </div>
      </form>
    </div>
  );
}
