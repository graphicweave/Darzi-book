import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { addCustomer, updateCustomer, useCustomerLoading, addVoiceNote, useVoiceNote } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { ArrowLeft } from 'lucide-react';
import VoiceRecorder from '../components/VoiceRecorder';
import { DetailLoader } from '../components/PageLoader';

export default function CustomerForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const { data: customer, loading } = useCustomerLoading(id ? Number(id) : undefined);
  const navigate = useNavigate();
  const { t } = useI18n();
  const { toast } = useToast();

  const existingVoice = useVoiceNote('customer', id ? Number(id) : undefined);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voiceDuration, setVoiceDuration] = useState(0);
  const [existingAudioUrl, setExistingAudioUrl] = useState<string | undefined>(undefined);
  const [voiceLoaded, setVoiceLoaded] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (customer) {
      setName(customer.name);
      setPhone(customer.phone);
      setAddress(customer.address);
      setNotes(customer.notes || '');
    }
  }, [customer]);

  useEffect(() => {
    if (existingVoice && !voiceLoaded) {
      setExistingAudioUrl(existingVoice.audioUrl);
      setVoiceDuration(existingVoice.duration);
      setVoiceLoaded(true);
    }
  }, [existingVoice, voiceLoaded]);

  function validate() {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = t.auth.nameRequired;
    if (!phone.trim()) errors.phone = t.auth.phoneRequired;
    else if (phone.replace(/\D/g, '').length !== 10) errors.phone = t.auth.phoneLength;
    setFieldErrors(errors);
    return Object.keys(errors).length > 0;
  }

  function clearFieldError(field: string) {
    if (fieldErrors[field]) setFieldErrors(prev => { const n = { ...prev }; delete n[field]; return n; });
  }

  function fieldBorder(field: string) {
    return fieldErrors[field]
      ? 'border-red-400 focus:ring-red-400'
      : 'border-slate-200 focus:ring-primary-500';
  }

  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validate() || saving) return;
    setSaving(true);

    try {
    if (isEdit && id) {
      await updateCustomer(Number(id), { name: name.trim(), phone: phone.trim(), address: address.trim(), notes: notes.trim() });
      if (voiceBlob) {
        await addVoiceNote({ entityType: 'customer', entityId: Number(id), audio: voiceBlob, duration: voiceDuration });
      }
      toast(t.toast.customerUpdated);
      navigate(-1);
    } else {
      const newId = await addCustomer({ name: name.trim(), phone: phone.trim(), address: address.trim(), notes: notes.trim() });
      if (voiceBlob) {
        await addVoiceNote({ entityType: 'customer', entityId: newId as number, audio: voiceBlob, duration: voiceDuration });
      }
      toast(t.toast.customerAdded);
      navigate(`/customers/${newId}`, { replace: true });
    }
    } finally {
      setSaving(false);
    }
  }

  function TransparentHeader({ title }: { title: string }) {
    return (
      <div>
        <div className="flex items-center px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
            <ArrowLeft size={22} className="text-slate-700" />
          </button>
          <h1 className="text-lg font-bold text-slate-900 truncate ml-1">{title}</h1>
        </div>
      </div>
    );
  }

  if (isEdit && loading) {
    return (
      <div>
        <TransparentHeader title={t.customer.editCustomer} />
        <DetailLoader />
      </div>
    );
  }

  return (
    <div>
      <TransparentHeader title={isEdit ? t.customer.editCustomer : t.customer.newCustomer} />

      <form onSubmit={handleSubmit} className="px-4 md:px-0 py-4 space-y-4 md:max-w-2xl">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.customer.name} <span className="text-red-400">*</span></label>
          <input
            type="text"
            value={name}
            onChange={e => { setName(e.target.value); clearFieldError('name'); }}
            placeholder={t.customer.namePlaceholder}
            className={`w-full px-4 py-3.5 bg-slate-50 rounded-xl border ${fieldBorder('name')} text-base focus:outline-none focus:ring-2 focus:border-transparent placeholder:text-slate-400`}
          />
          {fieldErrors.name && <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.customer.phone} <span className="text-red-400">*</span></label>
          <input
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={e => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); clearFieldError('phone'); }}
            placeholder={t.customer.phonePlaceholder}
            className={`w-full px-4 py-3.5 bg-slate-50 rounded-xl border ${fieldBorder('phone')} text-base focus:outline-none focus:ring-2 focus:border-transparent placeholder:text-slate-400`}
          />
          {fieldErrors.phone && <p className="text-xs text-red-500 mt-1">{fieldErrors.phone}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.customer.address}</label>
          <input
            type="text"
            value={address}
            onChange={e => setAddress(e.target.value)}
            placeholder={t.customer.addressPlaceholder}
            className="w-full px-4 py-3.5 bg-slate-50 rounded-xl border border-slate-200 text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.customer.notes}</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder={t.customer.notesPlaceholder}
            rows={3}
            className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">{t.voice?.voiceNote || 'Voice Note'}</label>
          <VoiceRecorder
            audio={voiceBlob ?? undefined}
            audioUrl={existingAudioUrl}
            duration={voiceDuration}
            onChange={(blob, dur) => { setVoiceBlob(blob); setExistingAudioUrl(undefined); setVoiceDuration(dur); }}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 bg-primary-600 text-white rounded-xl font-semibold text-base active:bg-primary-700 transition-colors mt-4 disabled:opacity-50"
        >
          {saving ? '...' : isEdit ? t.common.saveChanges : t.customer.addCustomer}
        </button>
      </form>
    </div>
  );
}
