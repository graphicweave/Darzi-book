import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { addMeasurement, updateMeasurement, useMeasurementLoading, deleteMeasurement, useCustomer, useFamilyMembers, useGarmentsLoading, addVoiceNote, useVoiceNote } from '../hooks/useDB';
import type { ApiGarment } from '../hooks/useDB';
import { imageUrl as toImageUrl } from '../api/client';
import { GARMENTS } from '../data/garments';
import PageHeader from '../components/PageHeader';
import PersonPicker from '../components/PersonPicker';
import ConfirmDialog from '../components/ConfirmDialog';
import VoiceRecorder from '../components/VoiceRecorder';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { DetailLoader } from '../components/PageLoader';
import { HAS_SPEECH, startSpeech } from '../hooks/useSpeech';
import { wordToNumber } from '../utils/numberWords';
import type { SpeechSession } from '../hooks/useSpeech';
import { Trash2, Plus, X, Mic, MicOff } from 'lucide-react';
import MeasuringTape from '../components/MeasuringTape';

export default function MeasurementForm() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { customerId, measurementId } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = !!measurementId;
  const { data: existing, loading: measurementLoading } = useMeasurementLoading(measurementId ? Number(measurementId) : undefined);
  const customer = useCustomer(customerId ? Number(customerId) : undefined);
  const familyMembers = useFamilyMembers(customerId ? Number(customerId) : undefined);
  const { data: apiGarments, loading: garmentsLoading } = useGarmentsLoading();
  const navigate = useNavigate();

  const presetType = searchParams.get('type');
  const presetFamilyMember = searchParams.get('familyMember');
  const existingVoice = useVoiceNote('measurement', measurementId ? Number(measurementId) : undefined);
  const [garmentType, setGarmentType] = useState(presetType ?? '');
  const [familyMemberId, setFamilyMemberId] = useState<number | null>(presetFamilyMember ? Number(presetFamilyMember) : null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voiceDuration, setVoiceDuration] = useState(0);
  const [existingAudioUrl, setExistingAudioUrl] = useState<string | undefined>(undefined);
  const [voiceLoaded, setVoiceLoaded] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState(false);

  useEffect(() => {
    if (existing) {
      setGarmentType(existing.garmentType);
      setFamilyMemberId(existing.familyMemberId);
      const strValues: Record<string, string> = {};
      for (const [k, v] of Object.entries(existing.values)) {
        strValues[k] = String(v);
      }
      setValues(strValues);
    }
  }, [existing]);

  useEffect(() => {
    if (existingVoice && !voiceLoaded) {
      setExistingAudioUrl(existingVoice.audioUrl);
      setVoiceDuration(existingVoice.duration);
      setVoiceLoaded(true);
    }
  }, [existingVoice, voiceLoaded]);

  if (isEdit && measurementLoading) {
    return (
      <div>
        <PageHeader title={t.measurement.editMeasurement} back />
        <DetailLoader />
      </div>
    );
  }

  const selectedGarment = resolveGarment(garmentType, apiGarments);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!garmentType || !customerId || saving) return;
    setFieldError(false);

    const numValues: Record<string, number> = {};
    for (const [k, v] of Object.entries(values)) {
      const n = parseFloat(v);
      if (!isNaN(n) && n > 0) numValues[k] = n;
    }

    if (Object.keys(numValues).length === 0) {
      setFieldError(true);
      return;
    }

    setSaving(true);
    try {

    if (isEdit && measurementId) {
      await updateMeasurement(Number(measurementId), {
        garmentType,
        familyMemberId,
        values: numValues,
        notes: '',
      });
      if (voiceBlob) {
        await addVoiceNote({ entityType: 'measurement', entityId: Number(measurementId), audio: voiceBlob, duration: voiceDuration });
      }
    } else {
      const newId = await addMeasurement({
        customerId: Number(customerId),
        familyMemberId,
        garmentType,
        values: numValues,
        notes: '',
      });
      if (voiceBlob) {
        await addVoiceNote({ entityType: 'measurement', entityId: newId as number, audio: voiceBlob, duration: voiceDuration });
      }
    }
    toast(t.toast.measurementSaved);
    navigate(-1);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (measurementId) {
      await deleteMeasurement(Number(measurementId));
      toast(t.toast.measurementDeleted);
      navigate(-1);
    }
  }

  return (
    <div>
      <div className="relative md:hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
        <MeasuringTape />
      </div>
      <PageHeader
        title={isEdit ? t.measurement.editMeasurement : t.measurement.newMeasurement}
        back
        action={
          isEdit ? (
            <button
              onClick={() => setShowDelete(true)}
              className="p-2 rounded-xl hover:bg-rose-50 active:bg-rose-100 transition-colors"
              title={t.common.delete}
            >
              <Trash2 size={18} className="text-rose-500" />
            </button>
          ) : undefined
        }
      />

      <form onSubmit={handleSubmit} className="px-4 md:px-0 py-4 space-y-5 md:max-w-2xl">
        {customer && familyMembers && familyMembers.length > 0 && (
          <PersonPicker
            customerName={customer.name}
            familyMembers={familyMembers}
            selectedId={familyMemberId}
            onChange={setFamilyMemberId}
          />
        )}

        {!isEdit && (
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">{t.measurement.selectGarment}</label>
            <GarmentPicker
              garments={apiGarments}
              selected={garmentType}
              onSelect={(type) => { setGarmentType(type); setValues({}); }}
              t={t}
              loading={garmentsLoading}
            />
          </div>
        )}

        {selectedGarment && garmentType && (
          <>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <GarmentIcon garment={selectedGarment} size="text-xl" />
                <h3 className="text-sm font-bold text-slate-800">{selectedGarment.name} {t.measurement.title}</h3>
                <span className="text-xs text-slate-400">{t.measurement.inInches}</span>
              </div>
              {selectedGarment.fields.length > 0 ? (
                <DefinedMeasurementFields fields={selectedGarment.fields} values={values} onChange={setValues} />
              ) : (
                <FreeMeasurementFields values={values} onChange={setValues} />
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">{t.customer.notes}</label>
              <VoiceRecorder
                audio={voiceBlob ?? undefined}
                audioUrl={existingAudioUrl}
                duration={voiceDuration}
                onChange={(blob, dur) => { setVoiceBlob(blob); setExistingAudioUrl(undefined); setVoiceDuration(dur); }}
              />
            </div>

            {fieldError && (
              <p className="text-sm text-rose-600 font-medium">{t.measurement.atLeastOne}</p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-4 bg-primary-600 text-white rounded-xl font-semibold text-base active:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {saving ? '...' : isEdit ? t.common.saveChanges : t.measurement.saveMeasurement}
            </button>
          </>
        )}
      </form>

      <ConfirmDialog
        open={showDelete}
        title={t.measurement.deleteTitle}
        message={t.measurement.deleteMessage}
        confirmLabel={t.common.delete}
        danger
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  );
}

// ─── Shared garment helpers (used across pages) ─────────────────

export interface ResolvedGarment {
  id: string;
  name: string;
  imageUrl: string | null;
  fields: { key: string; label: string }[];
}

export function resolveGarment(garmentType: string, apiGarments?: ApiGarment[]): ResolvedGarment | null {
  if (!garmentType) return null;

  if (apiGarments) {
    const apiMatch = apiGarments.find(g => `custom_${g.id}` === garmentType || g.name === garmentType);
    if (apiMatch) {
      let raw: any = apiMatch.fields;
      if (typeof raw === 'string') try { raw = JSON.parse(raw); } catch { raw = []; }
      const fields = Array.isArray(raw)
        ? raw.map((f: any) => typeof f === 'string' ? { key: f, label: f } : f)
        : [];
      return {
        id: `custom_${apiMatch.id}`,
        name: apiMatch.name,
        imageUrl: apiMatch.imageUrl,
        fields,
      };
    }
  }

  const hardcoded = GARMENTS[garmentType as keyof typeof GARMENTS];
  if (hardcoded) {
    return {
      id: hardcoded.type,
      name: garmentType,
      imageUrl: null,
      fields: hardcoded.fields,
    };
  }

  return { id: garmentType, name: garmentType, imageUrl: null, fields: [] };
}

export function garmentDisplayName(garmentType: string, apiGarments?: ApiGarment[], t?: Record<string, any>): string {
  if (apiGarments) {
    const apiMatch = apiGarments.find(g => `custom_${g.id}` === garmentType || g.name === garmentType);
    if (apiMatch) return apiMatch.name;
  }
  if (t?.garment?.[garmentType]) return t.garment[garmentType];
  return garmentType;
}

export function GarmentIcon({ garment, size = 'text-2xl' }: { garment: ResolvedGarment | null; size?: string }) {
  if (!garment) return <span className={size}>🧵</span>;
  const src = toImageUrl(garment.imageUrl);
  if (src) {
    return (
      <img
        src={src}
        alt={garment.name}
        className="w-8 h-8 rounded-lg object-cover"
        onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
      />
    );
  }
  const hardcoded = GARMENTS[garment.id as keyof typeof GARMENTS];
  return <span className={size}>{hardcoded?.icon ?? '🧵'}</span>;
}

function parseVoiceText(text: string): { label: string; value: string } | null {
  const cleaned = text.trim().replace(/\s*(inches?|inch|in|इंच|انچ)\s*$/i, '').trim();
  // Try digits first
  const digitMatch = cleaned.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*$/);
  if (digitMatch) {
    const label = digitMatch[1].trim().replace(/\b\w/g, c => c.toUpperCase());
    const value = digitMatch[2].replace(',', '.');
    if (label && value) return { label, value };
  }
  // Try word-to-number on last word(s)
  const words = cleaned.split(/\s+/);
  for (let take = Math.min(words.length - 1, 3); take >= 1; take--) {
    const tail = words.slice(-take).join(' ');
    const num = wordToNumber(tail);
    if (num !== null && words.length > take) {
      const label = words.slice(0, -take).join(' ').trim().replace(/\b\w/g, c => c.toUpperCase());
      if (label) return { label, value: String(num) };
    }
  }
  return null;
}

const SPEECH_LANG: Record<string, string> = { en: 'en-IN', hi: 'hi-IN', ur: 'ur-PK' };

export function DefinedMeasurementFields({ fields, values, onChange }: {
  fields: { key: string; label: string }[];
  values: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const { t, lang } = useI18n();
  const [listening, setListening] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [lastHeard, setLastHeard] = useState('');
  const [flash, setFlash] = useState(false);
  const sessionRef = useRef<SpeechSession | null>(null);
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const activeFieldRef = useRef(activeField);
  activeFieldRef.current = activeField;
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [extraFields, setExtraFields] = useState<{ label: string; value: string }[]>(() => {
    const definedKeys = new Set(fields.map(f => f.key));
    return Object.entries(values)
      .filter(([k]) => !definedKeys.has(k))
      .map(([k, v]) => ({ label: k.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '), value: v }));
  });
  const extraRef = useRef(extraFields);
  extraRef.current = extraFields;

  useEffect(() => {
    return () => {
      sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, []);

  function updateValue(key: string, val: string) {
    const updated = { ...values, [key]: val };
    syncExtraToParent(updated, extraFields);
  }

  function syncExtraToParent(base: Record<string, string>, extras: { label: string; value: string }[]) {
    const merged = { ...base };
    for (const e of extras) {
      if (!e.label.trim()) continue;
      const key = e.label.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
      if (key) merged[key] = e.value;
    }
    onChange(merged);
  }

  function updateExtra(i: number, field: 'label' | 'value', val: string) {
    const updated = extraFields.map((e, j) => j === i ? { ...e, [field]: val } : e);
    setExtraFields(updated);
    syncExtraToParent(values, updated);
  }

  function addExtra() {
    setExtraFields([...extraFields, { label: '', value: '' }]);
  }

  function removeExtra(i: number) {
    const updated = extraFields.filter((_, j) => j !== i);
    setExtraFields(updated);
    syncExtraToParent(values, updated);
  }

  function handleVoiceResult(text: string) {
    const cleaned = text.trim().replace(/\s*(inches?|inch|in|इंच|انچ)\s*$/i, '').trim();

    function extractNumber(str: string): { numVal: string; prefix: string } | null {
      // Try digits first
      const digitMatch = str.match(/(\d+(?:[.,]\d+)?)\s*$/);
      if (digitMatch) {
        return { numVal: digitMatch[1].replace(',', '.'), prefix: str.slice(0, -digitMatch[0].length).trim().toLowerCase() };
      }
      // Try word-to-number on the last word(s)
      const words = str.split(/\s+/);
      for (let take = Math.min(words.length, 3); take >= 1; take--) {
        const tail = words.slice(-take).join(' ');
        const num = wordToNumber(tail);
        if (num !== null) {
          const pre = words.slice(0, -take).join(' ').trim().toLowerCase();
          return { numVal: String(num), prefix: pre };
        }
      }
      return null;
    }

    const result = extractNumber(cleaned);

    if (result) {
      const { numVal, prefix } = result;

      if (prefix) {
        const match = fields.find(f =>
          f.label.toLowerCase() === prefix ||
          f.key === prefix ||
          f.label.toLowerCase().startsWith(prefix) ||
          prefix.startsWith(f.label.toLowerCase())
        );
        if (match) {
          const updated = { ...valuesRef.current, [match.key]: numVal };
          syncExtraToParent(updated, extraRef.current);
          setLastHeard(`${match.label} ${numVal}`);
          setFlash(true);
          setTimeout(() => setFlash(false), 600);
          const keys = fields.map(f => f.key);
          const idx = keys.indexOf(match.key);
          if (idx < keys.length - 1) {
            setActiveField(keys[idx + 1]);
            inputRefs.current[keys[idx + 1]]?.focus();
          }
          return;
        }
      }

      const currentKey = activeFieldRef.current;
      if (currentKey) {
        const updated = { ...valuesRef.current, [currentKey]: numVal };
        syncExtraToParent(updated, extraRef.current);
        setLastHeard(`${fields.find(f => f.key === currentKey)?.label ?? currentKey} ${numVal}`);
        setFlash(true);
        setTimeout(() => setFlash(false), 600);
        const keys = fields.map(f => f.key);
        const idx = keys.indexOf(currentKey);
        if (idx < keys.length - 1) {
          setActiveField(keys[idx + 1]);
          inputRefs.current[keys[idx + 1]]?.focus();
        }
        return;
      }
    }

    setLastHeard(cleaned);
  }

  async function toggleVoice() {
    if (listening) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setListening(false);
      return;
    }

    setListening(true);
    setLastHeard('');
    if (!activeField && fields.length > 0) setActiveField(fields[0].key);

    const session = await startSpeech(
      SPEECH_LANG[lang] || 'en-IN',
      (text) => handleVoiceResult(text),
      () => { sessionRef.current = null; setListening(false); },
    );

    if (!session) {
      setListening(false);
      return;
    }
    sessionRef.current = session;
  }

  function startVoiceForField(fieldKey: string) {
    if (listening && activeField === fieldKey) {
      toggleVoice();
      return;
    }
    if (listening) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setListening(false);
    }
    setActiveField(fieldKey);
    inputRefs.current[fieldKey]?.focus();
    toggleVoice();
  }

  return (
    <div className="space-y-2">
      {listening && lastHeard && (
        <div className={`text-center text-xs px-3 py-1.5 rounded-lg transition-colors ${
          flash ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-500'
        }`}>
          {flash ? t.measureEntry.addedPrefix : t.measureEntry.heardPrefix}&ldquo;{lastHeard}&rdquo;
        </div>
      )}

      {fields.map(field => {
        const isActive = activeField === field.key;
        const isListeningHere = isActive && listening;
        return (
          <div
            key={field.key}
            className={`flex items-center gap-2 px-2 py-1.5 -mx-2 rounded-xl transition-colors ${isListeningHere ? 'bg-primary-50' : ''}`}
          >
            <span className={`w-24 flex-shrink-0 text-sm font-medium truncate transition-colors ${
              isListeningHere ? 'text-primary-700 font-bold' : 'text-slate-700'
            }`}>
              {field.label}
            </span>
            <div className="flex-1 relative">
              <input
                ref={el => { inputRefs.current[field.key] = el; }}
                type="number"
                step="0.25"
                min="0"
                value={values[field.key] ?? ''}
                onChange={e => updateValue(field.key, e.target.value)}
                onFocus={() => setActiveField(field.key)}
                placeholder="0"
                className={`w-full px-3 py-2.5 bg-slate-50 rounded-xl border text-base text-center font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors ${
                  isListeningHere ? 'border-primary-400 bg-primary-50 ring-2 ring-primary-200' : 'border-slate-200'
                }`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">"</span>
            </div>
            {HAS_SPEECH && (
              <button
                type="button"
                onClick={() => startVoiceForField(field.key)}
                className={`p-2 rounded-xl flex-shrink-0 transition-all ${
                  isListeningHere
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-200'
                    : 'text-slate-400 active:bg-slate-100 hover:text-primary-600'
                }`}
                title={isListeningHere ? 'Stop' : 'Speak'}
              >
                {isListeningHere ? (
                  <span className="relative flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                    <MicOff size={16} className="relative" />
                  </span>
                ) : (
                  <Mic size={16} />
                )}
              </button>
            )}
          </div>
        );
      })}

      {extraFields.map((entry, i) => (
        <div key={`extra-${i}`} className="flex items-center gap-2">
          <input
            type="text"
            value={entry.label}
            onChange={e => updateExtra(i, 'label', e.target.value)}
            placeholder={t.measureEntry.fieldPlaceholder}
            className="w-28 flex-shrink-0 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <div className="flex-1 relative">
            <input
              type="number"
              step="0.25"
              min="0"
              value={entry.value}
              onChange={e => updateExtra(i, 'value', e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-base text-center font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">"</span>
          </div>
          <button
            type="button"
            onClick={() => removeExtra(i)}
            className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors flex-shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={addExtra}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg active:bg-slate-200 transition-colors"
      >
        <Plus size={14} /> {t.measureEntry.addMoreFields}
      </button>
    </div>
  );
}

export function FreeMeasurementFields({ values, onChange }: {
  values: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const { t, lang } = useI18n();
  const [entries, setEntries] = useState<{ label: string; value: string }[]>(() => {
    const existing = Object.entries(values);
    if (existing.length === 0) return [{ label: '', value: '' }];
    return existing.map(([k, v]) => ({
      label: k.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      value: v,
    }));
  });
  const [listening, setListening] = useState(false);
  const [lastHeard, setLastHeard] = useState('');
  const [flash, setFlash] = useState(false);
  const sessionRef = useRef<SpeechSession | null>(null);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  useEffect(() => {
    return () => {
      sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, []);

  function syncToParent(updated: { label: string; value: string }[]) {
    const newValues: Record<string, string> = {};
    for (const e of updated) {
      if (!e.label.trim()) continue;
      const key = e.label.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
      if (key) newValues[key] = e.value;
    }
    onChange(newValues);
  }

  function updateEntry(i: number, field: 'label' | 'value', val: string) {
    const updated = entries.map((e, j) => j === i ? { ...e, [field]: val } : e);
    setEntries(updated);
    syncToParent(updated);
  }

  function addEntry() {
    setEntries([...entries, { label: '', value: '' }]);
  }

  function removeEntry(i: number) {
    const updated = entries.filter((_, j) => j !== i);
    if (updated.length === 0) {
      setEntries([{ label: '', value: '' }]);
      onChange({});
    } else {
      setEntries(updated);
      syncToParent(updated);
    }
  }

  function addVoiceEntry(label: string, value: string) {
    const current = entriesRef.current;
    const cleaned = current.filter(e => e.label.trim() || e.value.trim());
    const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    const key = normalize(label);
    const idx = cleaned.findIndex(e => normalize(e.label) === key);
    const updated = idx >= 0
      ? cleaned.map((e, i) => i === idx ? { ...e, value } : e)
      : [...cleaned, { label, value }];
    setEntries(updated);
    entriesRef.current = updated;
    syncToParent(updated);
    setFlash(true);
    setTimeout(() => setFlash(false), 600);
  }

  async function toggleVoice() {
    if (listening) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setListening(false);
      return;
    }

    setListening(true);
    setLastHeard('');

    const session = await startSpeech(
      SPEECH_LANG[lang] || 'en-IN',
      (text) => {
        setLastHeard(text.trim());
        const parsed = parseVoiceText(text);
        if (parsed) {
          addVoiceEntry(parsed.label, parsed.value);
        }
      },
      () => { sessionRef.current = null; setListening(false); },
    );

    if (!session) {
      setListening(false);
      return;
    }
    sessionRef.current = session;
  }

  return (
    <div className="space-y-2">
      {/* Two input modes */}
      {HAS_SPEECH && (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={toggleVoice}
            className={`w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-semibold text-sm transition-all ${
              listening
                ? 'bg-rose-500 text-white shadow-lg shadow-rose-200'
                : 'bg-primary-600 text-white active:bg-primary-700'
            }`}
          >
            {listening ? (
              <>
                <span className="relative flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                  <MicOff size={16} className="relative" />
                </span>
                {t.measureEntry.listeningHint}
              </>
            ) : (
              <>
                <Mic size={16} />
                {t.measureEntry.speakMeasurements}
              </>
            )}
          </button>
          {lastHeard && (
            <div className={`text-center text-xs px-3 py-1.5 rounded-lg transition-colors ${
              flash ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-500'
            }`}>
              {flash ? t.measureEntry.addedPrefix : t.measureEntry.heardPrefix}&ldquo;{lastHeard}&rdquo;
            </div>
          )}
        </div>
      )}

      {/* Divider */}
      {HAS_SPEECH && (
        <div className="flex items-center gap-3 py-1">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{t.measureEntry.orTypeManually}</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>
      )}

      {/* Manual entries */}
      {entries.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            type="text"
            value={entry.label}
            onChange={e => updateEntry(i, 'label', e.target.value)}
            placeholder={t.measureEntry.fieldPlaceholder}
            className="w-32 flex-shrink-0 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <div className="flex-1 relative">
            <input
              type="number"
              step="0.25"
              min="0"
              value={entry.value}
              onChange={e => updateEntry(i, 'value', e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-base text-center font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">"</span>
          </div>
          <button
            type="button"
            onClick={() => removeEntry(i)}
            className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors flex-shrink-0"
            title={t.common.remove}
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addEntry}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg active:bg-slate-200 transition-colors"
      >
        <Plus size={14} /> {t.measureEntry.addField}
      </button>
    </div>
  );
}

export function GarmentPicker({ garments, selected, onSelect, t, loading, returnTo }: {
  garments?: ApiGarment[];
  selected: string;
  onSelect: (type: string) => void;
  t: Record<string, any>;
  loading?: boolean;
  returnTo?: string;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map(i => (
          <div key={i} className="flex flex-col items-center gap-1 p-3 rounded-xl border-2 border-slate-100 bg-white animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-slate-200" />
            <div className="w-12 h-3 rounded bg-slate-200 mt-1" />
          </div>
        ))}
      </div>
    );
  }

  if (!garments || garments.length === 0) {
    return (
      <div className="bg-amber-50 rounded-xl p-4 text-center">
        <p className="text-sm text-amber-700 font-medium">{t.measureEntry?.noGarments ?? 'No garments added yet'}</p>
        <Link to={`/services/new${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`} className="inline-block mt-2 px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl active:bg-primary-700 transition-colors">
          + {t.settings.addGarment}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {garments.map(g => {
        const typeKey = `custom_${g.id}`;
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => onSelect(typeKey)}
            className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-colors ${
              selected === typeKey
                ? 'border-primary-500 bg-primary-50'
                : 'border-slate-100 bg-white active:bg-slate-50'
            }`}
          >
            {toImageUrl(g.imageUrl) ? (
              <img src={toImageUrl(g.imageUrl)!} alt={g.name} className="w-8 h-8 rounded-lg object-cover" />
            ) : (
              <span className="text-2xl">🧵</span>
            )}
            <span className="text-xs font-medium text-slate-700 text-center leading-tight">{g.name}</span>
          </button>
        );
      })}
    </div>
  );
}
