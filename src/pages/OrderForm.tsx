import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, Ruler, Plus, Camera, X, UsersRound, Search, SlidersHorizontal, Check } from 'lucide-react';
import { addOrder, addMeasurement, addVoiceNote, uploadFabricPhoto, useCustomersLoading, useCustomer, useFamilyMembers, useMeasurements, useGarmentsLoading, useDebouncedValue, useStudioMembers } from '../hooks/useDB';
import PersonPicker from '../components/PersonPicker';
import VoiceRecorder from '../components/VoiceRecorder';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { GarmentPicker, resolveGarment, GarmentIcon, garmentDisplayName, FreeMeasurementFields, DefinedMeasurementFields } from './MeasurementForm';
import { ListLoader } from '../components/PageLoader';
import MeasuringTape from '../components/MeasuringTape';

const AVATAR_COLORS = [
  { bg: 'bg-primary-50', text: 'text-primary-700' },
  { bg: 'bg-amber-50', text: 'text-amber-700' },
  { bg: 'bg-rose-50', text: 'text-rose-700' },
  { bg: 'bg-blue-50', text: 'text-blue-700' },
  { bg: 'bg-purple-50', text: 'text-purple-700' },
  { bg: 'bg-orange-50', text: 'text-orange-700' },
];

function avatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function OrderForm() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const presetCustomer = searchParams.get('customer');
  const presetFamily = searchParams.get('family');
  const presetGarment = searchParams.get('garment');
  const presetMeasurement = searchParams.get('measurement');
  const navigate = useNavigate();
  const isStudioOwner = user?.businessType === 'STUDIO' && user?.studioRole === 'OWNER';
  const { data: studioMembers } = useStudioMembers(isStudioOwner);

  const [step, setStep] = useState(presetCustomer ? 2 : 1);
  const [customerId, setCustomerId] = useState(presetCustomer ? Number(presetCustomer) : 0);
  const [familyMemberId, setFamilyMemberId] = useState<number | null>(presetFamily ? Number(presetFamily) : null);
  const [garmentType, setGarmentType] = useState(presetGarment || '');
  const [measurementId, setMeasurementId] = useState<number | null>(presetMeasurement ? Number(presetMeasurement) : null);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voiceDuration, setVoiceDuration] = useState(0);
  const [dueDate, setDueDate] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [assignedToId, setAssignedToId] = useState<number | null>(null);

  const [fabricPhoto, setFabricPhoto] = useState<File | null>(null);
  const [fabricPreview, setFabricPreview] = useState<string | null>(null);
  const fabricInputRef = useRef<HTMLInputElement>(null);

  const [showNewMeasurement, setShowNewMeasurement] = useState(false);
  const [measurementValues, setMeasurementValues] = useState<Record<string, string>>({});
  const [measurementVoiceBlob, setMeasurementVoiceBlob] = useState<Blob | null>(null);
  const [measurementVoiceDuration, setMeasurementVoiceDuration] = useState(0);

  const [customerSearch, setCustomerSearch] = useState('');
  const debouncedCustomerSearch = useDebouncedValue(customerSearch);
  const { data: customers, loading: customersLoading } = useCustomersLoading(debouncedCustomerSearch);
  const customer = useCustomer(customerId || undefined);
  const familyMembers = useFamilyMembers(customerId || undefined);
  const measurements = useMeasurements(customerId || undefined);
  const { data: apiGarments, loading: garmentsLoading } = useGarmentsLoading();

  const [selectedForContinue, setSelectedForContinue] = useState<number | null>(presetCustomer ? Number(presetCustomer) : null);
  const selectedCustomerName = customers?.find(c => c.id === selectedForContinue)?.name;

  const filteredMeasurements = measurements?.filter(m => {
    const matchesGarment = !garmentType || m.garmentType === garmentType;
    const matchesPerson = familyMemberId ? m.familyMemberId === familyMemberId : !m.familyMemberId;
    return matchesGarment && matchesPerson;
  });

  const selectedGarment = resolveGarment(garmentType, apiGarments);
  const isInitialMount = useRef(true);

  useEffect(() => {
    setDueDate(new Date().toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setMeasurementId(null);
    setShowNewMeasurement(false);
    setMeasurementValues({});
    setMeasurementVoiceBlob(null);
    setMeasurementVoiceDuration(0);
  }, [garmentType, familyMemberId]);

  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    if (!customerId || !garmentType || !totalAmount || saving) return;
    setSaving(true);
    try {

    const total = parseFloat(totalAmount);
    const advance = parseFloat(advanceAmount) || 0;

    let finalMeasurementId = measurementId;

    if (showNewMeasurement) {
      const numValues: Record<string, number> = {};
      for (const [k, v] of Object.entries(measurementValues)) {
        const n = parseFloat(v);
        if (!isNaN(n) && n > 0) numValues[k] = n;
      }
      if (Object.keys(numValues).length > 0) {
        finalMeasurementId = await addMeasurement({
          customerId,
          familyMemberId,
          garmentType,
          values: numValues,
          notes: '',
        }) as number;
        if (measurementVoiceBlob && finalMeasurementId) {
          await addVoiceNote({ entityType: 'measurement', entityId: finalMeasurementId, audio: measurementVoiceBlob, duration: measurementVoiceDuration });
        }
      }
    }

    const orderId = await addOrder({
      customerId,
      familyMemberId,
      garmentType,
      measurementId: finalMeasurementId,
      fabricDetails: '',
      designNotes: '',
      dueDate,
      status: 'pending',
      totalAmount: total,
      paidAmount: advance,
      fabricPhotoUrl: null,
      finishedPhotoUrl: null,
      ...(isStudioOwner && assignedToId ? { assignedToId } : {}),
    });

    if (fabricPhoto) {
      await uploadFabricPhoto(orderId as number, fabricPhoto);
    }

    if (voiceBlob) {
      await addVoiceNote({ entityType: 'order', entityId: orderId as number, audio: voiceBlob, duration: voiceDuration });
    }

    toast(t.toast.orderCreated);
    navigate(`/orders/${orderId}`, { replace: true });
    } finally {
      setSaving(false);
    }
  }

  function handleContinueWithCustomer() {
    if (!selectedForContinue) return;
    setCustomerId(selectedForContinue);
    setStep(2);
  }

  return (
    <div>
      {step === 1 && (
        <div className="min-h-dvh md:min-h-0 flex flex-col md:block pb-24 md:pb-0">
          {/* Sheet-style customer selector */}
          <div className="flex-1 flex flex-col md:block">
            {/* Sheet header */}
            <div className="px-5 pt-6 pb-4">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-xl font-bold text-slate-900">{t.order.selectCustomer}</h1>
                <button
                  onClick={() => navigate(-1)}
                  className="text-sm font-medium text-slate-500"
                >
                  Cancel
                </button>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by name or phone"
                    value={customerSearch}
                    onChange={e => setCustomerSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
                  />
                </div>
                <button className="flex items-center justify-center shrink-0 w-10 h-10 rounded-xl border border-slate-200">
                  <SlidersHorizontal size={16} className="text-slate-400" />
                </button>
              </div>

              {/* Add new customer link */}
              <button
                onClick={() => navigate('/customers/new')}
                className="flex items-center gap-2 mt-4 text-sm font-semibold text-primary-600"
              >
                <Plus size={18} className="text-primary-600" />
                Add a new customer
              </button>
            </div>

            {/* Customer list */}
            <div className="flex-1 overflow-y-auto px-5">
              {customersLoading ? (
                <ListLoader count={4} />
              ) : customers && customers.length > 0 ? (
                <div className="space-y-1">
                  {customers.map(c => {
                    const isSelected = selectedForContinue === c.id;
                    const initial = c.name ? c.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : '?';
                    const color = avatarColor(c.name);
                    const orderCount = (c as any).orderCount ?? (c as any)._count?.orders ?? 0;

                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedForContinue(c.id!)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors text-left ${
                          isSelected ? 'bg-primary-50' : 'active:bg-slate-50'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-full ${color.bg} flex items-center justify-center shrink-0 text-xs font-bold ${color.text}`}>
                          {initial}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-slate-900">{c.name}</div>
                          <div className="text-xs text-slate-400">+91 {c.phone} · {orderCount} orders</div>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-primary-600 bg-primary-600' : 'border-slate-300'
                        }`}>
                          {isSelected && <Check size={14} className="text-white" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-400 mb-3">{t.order.noCustomersFound}</p>
                  <button
                    onClick={() => navigate('/customers/new')}
                    className="px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold active:bg-primary-700 transition-colors"
                  >
                    {t.order.addCustomerFirst}
                  </button>
                </div>
              )}
            </div>

            {/* Fixed continue button */}
            {selectedForContinue && (
              <div className="fixed bottom-20 left-0 right-0 px-5 pb-4 z-30 md:static md:px-5 md:py-4">
                <button
                  onClick={handleContinueWithCustomer}
                  className="w-full py-3.5 bg-primary-600 text-white rounded-2xl font-semibold text-sm active:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25"
                >
                  Continue with {selectedCustomerName || '...'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          {/* Header with measuring tape */}
          <div className="relative md:hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
            <MeasuringTape />
            <div className="relative z-10 flex items-center gap-2 px-4 h-14">
              <button onClick={() => { if (presetCustomer) navigate(-1); else setStep(1); }} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
                <ChevronLeft size={22} className="text-slate-700" />
              </button>
              <h1 className="text-lg font-bold text-slate-900 truncate">{t.order.newOrder}</h1>
            </div>
          </div>

          {/* Desktop header */}
          <div className="hidden md:block">
            <div className="flex items-center gap-2 px-0 h-16">
              <button onClick={() => { if (presetCustomer) navigate(-1); else setStep(1); }} className="p-2 -ml-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors">
                <ChevronLeft size={22} />
              </button>
              <h1 className="text-xl font-bold text-slate-900 truncate">{t.order.newOrder}</h1>
            </div>
          </div>

          <div className="px-4 md:px-0 py-4 space-y-5 md:max-w-2xl">
          {customer && familyMembers && familyMembers.length > 0 && (
            <PersonPicker
              customerName={customer.name}
              familyMembers={familyMembers}
              selectedId={familyMemberId}
              onChange={setFamilyMemberId}
            />
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">{t.order.selectGarment}</label>
            <GarmentPicker
              garments={apiGarments}
              selected={garmentType}
              onSelect={setGarmentType}
              t={t}
              loading={garmentsLoading}
            />
          </div>

          {garmentType && (
            <>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Ruler size={16} className="text-primary-600" />
                  <label className="text-sm font-semibold text-slate-700">{t.measurement.title}</label>
                </div>

                {filteredMeasurements && filteredMeasurements.length > 0 && !showNewMeasurement && (
                  <div className="space-y-2 mb-3">
                    {filteredMeasurements.map(m => {
                      const isSelected = measurementId === m.id;
                      const vals = m.values as Record<string, number>;
                      return (
                        <div key={m.id}>
                          <button
                            type="button"
                            onClick={() => setMeasurementId(m.id!)}
                            className={`w-full p-3 rounded-xl border-2 text-left text-sm transition-colors ${
                              isSelected ? 'border-primary-500 bg-primary-50' : 'border-slate-100'
                            }`}
                          >
                            <span className="font-medium">{garmentDisplayName(m.garmentType, apiGarments, t)}</span>
                            <span className="text-xs text-slate-400 ml-2">
                              ({Object.keys(vals).length} {t.measurement.valuesSaved})
                            </span>
                          </button>
                          {isSelected && Object.keys(vals).length > 0 && (
                            <div className="mt-2 p-3 bg-slate-50 rounded-xl">
                              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mb-3">
                                {Object.entries(vals).map(([key, val]) => {
                                  const fieldDef = selectedGarment?.fields.find(f => f.key === key);
                                  const label = fieldDef ? (t.field[fieldDef.label as keyof typeof t.field] ?? fieldDef.label) : key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                                  return (
                                    <div key={key} className="flex justify-between">
                                      <span className="text-xs text-slate-500">{label}</span>
                                      <span className="text-xs font-semibold text-slate-800">{val}"</span>
                                    </div>
                                  );
                                })}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const prefill: Record<string, string> = {};
                                  for (const [k, v] of Object.entries(vals)) prefill[k] = String(v);
                                  setMeasurementValues(prefill);
                                  setShowNewMeasurement(true);
                                  setMeasurementId(null);
                                }}
                                className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-primary-700 bg-primary-50 rounded-lg active:bg-primary-100 transition-colors"
                              >
                                {t.common.edit} {t.measurement.title}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {!showNewMeasurement ? (
                  !measurementId && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewMeasurement(true);
                      setMeasurementId(null);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-primary-50 text-primary-700 rounded-xl font-semibold text-sm active:bg-primary-100 transition-colors border-2 border-dashed border-primary-200"
                  >
                    <Plus size={16} />
                    {t.measurement.addNew}
                  </button>
                  )
                ) : (
                  <div className="bg-slate-50 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <GarmentIcon garment={selectedGarment} size="text-lg" />
                        <h4 className="text-sm font-bold text-slate-700">{selectedGarment?.name ?? garmentType}</h4>
                        <span className="text-xs text-slate-400">{t.measurement.inInches}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewMeasurement(false);
                          setMeasurementValues({});
                          setMeasurementVoiceBlob(null);
                          setMeasurementVoiceDuration(0);
                        }}
                        className="text-xs text-slate-400 underline"
                      >
                        {t.common.cancel}
                      </button>
                    </div>
                    {selectedGarment && selectedGarment.fields.length > 0 ? (
                      <DefinedMeasurementFields fields={selectedGarment.fields} values={measurementValues} onChange={setMeasurementValues} />
                    ) : (
                      <FreeMeasurementFields values={measurementValues} onChange={setMeasurementValues} />
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">{t.voice.orderNotes}</label>
                <VoiceRecorder
                  audio={voiceBlob ?? undefined}
                  duration={voiceDuration}
                  onChange={(blob, dur) => { setVoiceBlob(blob); setVoiceDuration(dur); }}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">{t.order.fabricPhoto}</label>
                <input
                  ref={fabricInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setFabricPhoto(file);
                      setFabricPreview(URL.createObjectURL(file));
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                {fabricPreview ? (
                  <div className="relative">
                    <img src={fabricPreview} alt={t.order.fabricPhoto} className="w-full rounded-xl object-cover max-h-48" />
                    <button
                      type="button"
                      onClick={() => { setFabricPhoto(null); setFabricPreview(null); }}
                      className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-full text-white active:bg-black/70"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fabricInputRef.current?.click()}
                    className="w-full flex flex-col items-center gap-2 py-6 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 active:border-primary-300 active:text-primary-500 transition-colors"
                  >
                    <Camera size={24} />
                    <span className="text-xs font-semibold">{t.order.addFabricPhoto}</span>
                  </button>
                )}
              </div>

              {isStudioOwner && studioMembers?.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <UsersRound size={14} className="text-violet-600" />
                      {t.studio.assignTo}
                    </span>
                  </label>
                  <select
                    value={assignedToId ?? ''}
                    onChange={e => setAssignedToId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-4 py-3.5 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">{t.studio.noSelection}</option>
                    {studioMembers.map(m => (
                      <option key={m.userId} value={m.userId}>{m.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.order.dueDate}</label>
                <input
                  type="date"
                  value={dueDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={e => setDueDate(e.target.value)}
                  className="w-full px-4 py-3.5 bg-slate-50 rounded-xl border border-slate-200 text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.order.totalAmount}</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 font-medium">₹</span>
                    <input
                      type="number"
                      value={totalAmount}
                      onChange={e => setTotalAmount(e.target.value)}
                      placeholder="0"
                      min="0"
                      className="w-full pl-7 pr-4 py-3.5 bg-slate-50 rounded-xl border border-slate-200 text-base font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.order.advancePaid}</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 font-medium">₹</span>
                    <input
                      type="number"
                      value={advanceAmount}
                      onChange={e => setAdvanceAmount(e.target.value)}
                      placeholder="0"
                      min="0"
                      className="w-full pl-7 pr-4 py-3.5 bg-slate-50 rounded-xl border border-slate-200 text-base font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={!totalAmount || saving}
                className="w-full py-4 bg-primary-600 text-white rounded-2xl font-semibold text-base active:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? '...' : t.order.createOrder}
              </button>
            </>
          )}
          </div>
        </div>
      )}
    </div>
  );
}
