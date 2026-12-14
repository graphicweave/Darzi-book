import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Ruler, Plus, ChevronLeft, AlertCircle,
  Trash2, Mic, Play, Pause, Camera, X, UsersRound, RefreshCw, MessageCircle, Receipt, ChevronDown
} from 'lucide-react';
import { useOrderLoading, useVoiceNote, useGarments, useUpiId, updateOrderStatus, addPayment, deleteOrder, uploadOrderPhoto, removeOrderPhoto, uploadFabricPhoto, removeFabricPhoto, useStudioMembers, assignOrder } from '../hooks/useDB';
import { imageUrl } from '../api/client';
import { ORDER_STATUS_KEYS } from '../data/garments';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { resolveGarment, garmentDisplayName } from './MeasurementForm';
import type { OrderStatus } from '../types';
import ConfirmDialog from '../components/ConfirmDialog';
import { DetailLoader } from '../components/PageLoader';
import OrderReceipt from '../components/OrderReceipt';
import MeasuringTape from '../components/MeasuringTape';
import { formatDateLong as formatDate, formatDate as formatDateShort } from '../utils/formatDate';

const AVATAR_COLORS = [
  { bg: 'bg-primary-50', text: 'text-primary-700' },
  { bg: 'bg-amber-50', text: 'text-amber-700' },
  { bg: 'bg-rose-50', text: 'text-rose-700' },
  { bg: 'bg-blue-50', text: 'text-blue-700' },
  { bg: 'bg-purple-50', text: 'text-purple-700' },
];

function avatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function OrderDetail() {
  const { id } = useParams();
  const orderParam = id;
  const { data: order, loading: _loading } = useOrderLoading(orderParam);
  const apiGarments = useGarments();
  const { data: upiData } = useUpiId();
  const voiceNote = useVoiceNote('order', order?.id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const isStudioOwner = user?.businessType === 'STUDIO' && user?.studioRole === 'OWNER';
  const { data: studioMembers } = useStudioMembers(isStudioOwner);

  const [showPayment, setShowPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [voiceProgress, setVoiceProgress] = useState(0);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(false);
  const [fabricPhotoUploading, setFabricPhotoUploading] = useState(false);
  const [fabricPhotoPreview, setFabricPhotoPreview] = useState(false);
  const [showWhatsAppPrompt, setShowWhatsAppPrompt] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceUrlRef = useRef<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fabricPhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const pending = sessionStorage.getItem('darzi-wa-prompt');
      if (pending === String(order?.id) && order?.status === 'ready') {
        sessionStorage.removeItem('darzi-wa-prompt');
        setTimeout(() => setShowWhatsAppPrompt(true), 300);
      }
    } catch {}
  });

  if (!order) {
    return (
      <div>
        <div className="relative md:hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
          <MeasuringTape />
          <div className="relative z-10 flex items-center gap-2 px-4 h-14">
            <button onClick={() => navigate('/orders')} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
              <ChevronLeft size={22} />
            </button>
            <h1 className="text-lg font-bold text-slate-900">{t.order.title}</h1>
          </div>
        </div>
        <DetailLoader />
      </div>
    );
  }

  const customer = order.customer;
  const familyMember = order.familyMember;
  const measurement = order.measurement;
  const payments = order.payments ?? [];
  const garment = resolveGarment(order.garmentType, apiGarments);
  const pending = order.totalAmount - order.paidAmount;
  const customerName = customer?.name ?? '...';
  const color = avatarColor(customerName);
  const initial = customerName.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
  const displayName = garmentDisplayName(order.garmentType, apiGarments, t);
  const qty = (order as any).quantity ?? 1;

  function openWhatsApp(statusOverride?: string) {
    if (!order) return;
    const shop = user?.shopName || 'DarziBook';
    const custName = familyMember
      ? `${customer?.name} (${familyMember.name})`
      : (customer?.name ?? '');
    const gName = garmentDisplayName(order.garmentType, apiGarments, t);
    const st = statusOverride || (t.status[order.status as keyof typeof t.status] || order.status);
    const due = order.dueDate ? formatDateShort(order.dueDate) : '—';
    const balance = order.totalAmount - order.paidAmount;

    const lines: string[] = [];
    lines.push(`🧵 *${shop}*`);
    lines.push(`━━━━━━━━━━━━━━━━`);
    lines.push(`📋 *${t.order.order} ${order.orderNumber || '#' + order.id}*`);
    lines.push('');
    lines.push(`👤 ${t.customer.customer}: *${custName}*`);
    lines.push(`👔 ${t.order.garmentLabel}: *${gName}*`);
    lines.push(`📌 ${t.order.statusLabel}: *${st}*`);
    lines.push(`📅 ${t.order.dueDate}: ${due}`);

    if (order.fabricDetails) lines.push(`🧶 ${t.order.fabric}: ${order.fabricDetails}`);
    if (order.designNotes) lines.push(`📝 ${t.order.designNotes}: ${order.designNotes}`);

    if (measurement) {
      lines.push('');
      lines.push(`📐 *${t.measurement.title}*`);
      const vals = measurement.values as Record<string, number>;
      if (garment?.fields && garment.fields.length > 0) {
        garment.fields.forEach(f => {
          const v = vals[f.key];
          if (v) lines.push(`  ${t.field[f.label as keyof typeof t.field] ?? f.label}: ${v}"`);
        });
      } else {
        Object.entries(vals).filter(([, v]) => v > 0).forEach(([key, val]) => {
          const label = key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          lines.push(`  ${label}: ${val}"`);
        });
      }
    }

    lines.push('');
    lines.push(`💰 *${t.payment.title}*`);
    lines.push(`  ${t.payment.total}: ₹${order.totalAmount}`);
    lines.push(`  ${t.payment.paid}: ₹${order.paidAmount}`);
    lines.push(`  ${t.order.balance}: *₹${balance}*`);
    lines.push('');
    lines.push(`— ${shop} ✂️`);

    const msg = lines.join('\n');
    const phone = customer?.phone?.replace(/\D/g, '') ?? '';
    const url = phone
      ? `https://wa.me/${phone.startsWith('91') ? phone : '91' + phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  }

  async function handleAddPayment() {
    const amt = parseFloat(paymentAmount);
    if (!amt || amt <= 0) return;
    await addPayment({ orderId: order!.id!, amount: amt, date: new Date(), note: paymentNote.trim() });
    setPaymentAmount('');
    setPaymentNote('');
    setShowPayment(false);
    toast(t.toast.paymentAdded);
  }

  function formatVoiceTime(sec: number) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function playVoice() {
    if (!voiceNote) return;
    if (voiceUrlRef.current) URL.revokeObjectURL(voiceUrlRef.current);
    const url = voiceNote.audioUrl;
    voiceUrlRef.current = null;
    const el = new Audio(url);
    voiceAudioRef.current = el;
    el.onended = () => { setVoicePlaying(false); setVoiceProgress(0); };
    el.ontimeupdate = () => { if (el.duration) setVoiceProgress(el.currentTime / el.duration); };
    el.onerror = () => { setVoicePlaying(false); setVoiceProgress(0); };
    el.play().catch(() => setVoicePlaying(false));
    setVoicePlaying(true);
  }

  function pauseVoice() {
    voiceAudioRef.current?.pause();
    setVoicePlaying(false);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    try { await uploadOrderPhoto(order!.id!, file); toast(t.toast.photoUploaded); } catch { toast(t.toast.photoFailed); }
    setPhotoUploading(false);
    if (photoInputRef.current) photoInputRef.current.value = '';
  }

  async function handlePhotoRemove() {
    try { await removeOrderPhoto(order!.id!); toast(t.toast.photoRemoved); } catch { toast(t.toast.photoFailed); }
  }

  async function handleFabricPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFabricPhotoUploading(true);
    try { await uploadFabricPhoto(order!.id!, file); toast(t.toast.photoUploaded); } catch { toast(t.toast.photoFailed); }
    setFabricPhotoUploading(false);
    if (fabricPhotoInputRef.current) fabricPhotoInputRef.current.value = '';
  }

  async function handleFabricPhotoRemove() {
    try { await removeFabricPhoto(order!.id!); toast(t.toast.photoRemoved); } catch { toast(t.toast.photoFailed); }
  }

  async function handleDelete() {
    await deleteOrder(order!.id!);
    toast(t.toast.orderDeleted);
    navigate('/orders', { replace: true });
  }

  return (
    <div className="pb-6">
      {/* Header with measuring tape */}
      <div className="relative md:hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
        <MeasuringTape />
        <div className="relative z-10 flex items-center gap-2 px-4 h-14">
          <button onClick={() => navigate('/orders')} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
            <ChevronLeft size={22} />
          </button>
          <h1 className="text-lg font-bold text-slate-900">{t.order.title}</h1>
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden md:block">
        <div className="flex items-center gap-2 px-0 h-16">
          <button onClick={() => navigate('/orders')} className="p-2 -ml-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors">
            <ChevronLeft size={22} />
          </button>
          <h1 className="text-xl font-bold text-slate-900">{t.order.title}</h1>
        </div>
      </div>

      <div className="px-4 md:px-0 py-4 space-y-4">
        {/* Customer card with garment info */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <div className="flex items-start gap-3">
            <button onClick={() => customer && navigate(`/customers/${customer.id}`)} className={`w-11 h-11 rounded-full ${color.bg} flex items-center justify-center shrink-0 text-sm font-bold ${color.text}`}>
              {initial}
            </button>
            <div className="flex-1 min-w-0">
              <button onClick={() => customer && navigate(`/customers/${customer.id}`)} className="text-sm font-bold text-slate-900 truncate block text-left">
                {customerName}
                {familyMember && <span className="text-xs font-normal text-primary-600 ml-1">— {familyMember.name}</span>}
              </button>
              <p className="text-xs text-slate-400 mt-0.5">
                {displayName} × {qty}{order.dueDate ? ` · ${t.order.duePrefix} ${formatDate(order.dueDate)}` : ''}
              </p>
            </div>
            <button
              onClick={() => setShowDelete(true)}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-rose-50 active:bg-rose-100 transition-colors shrink-0"
            >
              <Trash2 size={16} className="text-rose-400" />
            </button>
          </div>

          {/* Financial summary */}
          <div className="mt-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">{t.payment.total}</span>
              <span dir="ltr" className="text-sm font-bold text-slate-900">₹{order.totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">{t.order.advancePaid}</span>
              <span dir="ltr" className="text-sm font-semibold text-primary-600">₹{order.paidAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">{t.order.balanceDue}</span>
              <span dir="ltr" className={`text-sm font-bold ${pending > 0 ? 'text-rose-500' : 'text-primary-600'}`}>₹{pending.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Voice note */}
        {voiceNote && (
          <div className="flex items-center gap-3 bg-primary-50 rounded-xl p-3">
            <button
              onClick={voicePlaying ? pauseVoice : playVoice}
              className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0 active:bg-primary-700 transition-colors"
            >
              {voicePlaying ? <Pause size={18} className="text-white" /> : <Play size={18} className="text-white ml-0.5" />}
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <Mic size={12} className="text-primary-600" />
                <span className="text-xs font-semibold text-primary-700">{t.voice.voiceNote}</span>
              </div>
              <div className="w-full h-1.5 bg-primary-200 rounded-full overflow-hidden">
                <div className="h-full bg-primary-600 rounded-full transition-all duration-200" style={{ width: `${voiceProgress * 100}%` }} />
              </div>
            </div>
            <span className="text-xs font-medium text-primary-600 tabular-nums">{formatVoiceTime(voiceNote.duration)}</span>
          </div>
        )}

        {/* Update Status */}
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900">{t.order.updateStatus}</h3>
          <p className="text-xs text-slate-400">{t.order.updateStatusHint}</p>
          <div className="flex items-center gap-2 mt-2">
            <div className="relative flex-1">
              <select
                value={selectedStatus ?? order.status}
                onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
                className="w-full px-4 py-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 appearance-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-pointer"
              >
                {ORDER_STATUS_KEYS.map(key => (
                  <option key={key} value={key}>{t.status[key]}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            <button
              disabled={statusUpdating || !selectedStatus || selectedStatus === order.status}
              onClick={async () => {
                if (!selectedStatus || selectedStatus === order.status) return;
                setStatusUpdating(true);
                try {
                  await updateOrderStatus(order!.id!, selectedStatus);
                  if (selectedStatus === 'ready') {
                    try { sessionStorage.setItem('darzi-wa-prompt', String(order!.id)); } catch {}
                  }
                  toast(t.toast.orderStatusUpdated);
                  setSelectedStatus(null);
                } finally {
                  setStatusUpdating(false);
                }
              }}
              className="px-5 py-3 bg-primary-600 text-white rounded-xl text-sm font-semibold active:bg-primary-700 transition-colors disabled:opacity-40"
            >
              {statusUpdating ? '...' : t.order.update}
            </button>
          </div>
        </div>

        {/* Due date & payment */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">{t.order.dueDatePayment}</h3>

          <div>
            <label className="block text-xs text-slate-400 mb-1">{t.order.deliveryDate}</label>
            <input
              type="date"
              value={order.dueDate}
              className="w-full px-4 py-3 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              readOnly
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.order.totalAmount}</label>
              <div dir="ltr" className="px-4 py-3 bg-white rounded-xl border border-slate-200 text-sm font-medium text-slate-900">
                ₹ {order.totalAmount.toLocaleString('en-IN')}
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.order.advancePaid}</label>
              <div dir="ltr" className="px-4 py-3 bg-white rounded-xl border border-slate-200 text-sm font-medium text-slate-900">
                ₹ {order.paidAmount.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Balance due banner */}
          {pending > 0 && (
            <div className="flex items-center justify-between px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="flex items-center gap-2 text-sm text-amber-700">
                <AlertCircle size={16} />
                <span>{t.order.balanceDueOnDelivery}</span>
              </div>
              <span dir="ltr" className="text-sm font-bold text-amber-700">₹{pending.toLocaleString('en-IN')}</span>
            </div>
          )}

          {/* Payment history */}
          {payments.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-400 uppercase">{t.payment.history}</div>
              {payments.map((p: any) => (
                <div key={p.id} className="flex justify-between items-center text-xs">
                  <div>
                    <span className="text-slate-500">{formatDateShort(p.date)}</span>
                    {p.note && <span className="text-slate-400 ml-2">({p.note})</span>}
                  </div>
                  <span dir="ltr" className="font-semibold text-primary-700">+₹{p.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          )}

          {/* Add payment */}
          {pending > 0 && !showPayment && (
            <button
              onClick={() => setShowPayment(true)}
              className="flex items-center gap-2 text-sm font-semibold text-slate-600"
            >
              <Plus size={16} />
              {t.order.addPendingPayment}
            </button>
          )}

          {showPayment && (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 font-medium">₹</span>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                  placeholder={t.payment.amount}
                  min="0"
                  autoFocus
                  className="w-full pl-7 pr-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-base font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <input
                type="text"
                value={paymentNote}
                onChange={e => setPaymentNote(e.target.value)}
                placeholder={t.payment.notePlaceholder}
                className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
              />
              <div className="flex gap-2">
                <button onClick={() => setShowPayment(false)} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm active:bg-slate-200 transition-colors">
                  {t.common.cancel}
                </button>
                <button onClick={handleAddPayment} className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors">
                  {t.payment.savePayment}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Measurements */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Ruler size={16} className="text-primary-600" />
              <h3 className="text-sm font-bold text-slate-800">{t.measurement.title}</h3>
              {measurement && <span className="text-xs text-slate-400">({t.measurement.inInches})</span>}
            </div>
            {measurement && customer && (
              <button
                onClick={() => navigate(`/customers/${customer.id}/measurements/${order.measurementId}`)}
                className="text-xs font-semibold text-primary-600"
              >
                {t.common.edit}
              </button>
            )}
          </div>
          {measurement ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {(garment?.fields && garment.fields.length > 0
                ? garment.fields.map(f => {
                    const val = (measurement.values as Record<string, number>)[f.key];
                    if (!val) return null;
                    return (
                      <div key={f.key} className="flex justify-between">
                        <span className="text-xs text-slate-500">{t.field[f.label as keyof typeof t.field] ?? f.label}</span>
                        <span className="text-xs font-semibold text-slate-800">{val}"</span>
                      </div>
                    );
                  })
                : Object.entries(measurement.values as Record<string, number>).filter(([, v]) => v > 0).map(([key, val]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-xs text-slate-500">{key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}</span>
                      <span className="text-xs font-semibold text-slate-800">{val}"</span>
                    </div>
                  ))
              )}
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-xs text-slate-400 mb-2">{t.order.noMeasurements}</p>
              {customer && (
                <button
                  onClick={() => navigate(`/customers/${customer.id}/measurements/new?garment=${order.garmentType}&order=${order.id}`)}
                  className="text-xs font-semibold text-primary-600"
                >
                  + {t.order.addMeasurements}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Studio assignment */}
        {isStudioOwner && (
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <UsersRound size={16} className="text-violet-600" />
              <h3 className="text-sm font-bold text-slate-800">{t.studio.assignTo}</h3>
            </div>
            <select
              value={order.assignedTo?.id ?? ''}
              onChange={async (e) => {
                const val = e.target.value ? Number(e.target.value) : null;
                await assignOrder(order!.id!, val);
                toast(val ? t.studio.orderAssigned : t.studio.orderUnassigned);
              }}
              className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">{t.studio.noSelection}</option>
              {(studioMembers ?? []).map(m => (
                <option key={m.userId} value={m.userId}>{m.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Fabric Photo */}
        <input ref={fabricPhotoInputRef} type="file" accept="image/*" capture="environment" onChange={handleFabricPhotoUpload} className="hidden" />
        {order.fabricPhotoUrl ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Camera size={16} className="text-amber-600" />
                <h3 className="text-sm font-bold text-slate-800">{t.order.fabricPhoto}</h3>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => fabricPhotoInputRef.current?.click()} className="text-xs font-semibold text-primary-600">{t.order.changeFabricPhoto}</button>
                <span className="text-slate-300">·</span>
                <button onClick={handleFabricPhotoRemove} className="text-xs font-semibold text-rose-500">{t.order.removeFabricPhoto}</button>
              </div>
            </div>
            <img src={imageUrl(order.fabricPhotoUrl)!} alt={t.order.fabricPhoto} onClick={() => setFabricPhotoPreview(true)} className="w-full rounded-xl object-cover max-h-64 cursor-pointer active:opacity-90 transition-opacity" />
            {fabricPhotoPreview && (
              <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setFabricPhotoPreview(false)}>
                <button onClick={() => setFabricPhotoPreview(false)} className="absolute top-4 right-4 p-2 bg-white/20 rounded-full text-white"><X size={20} /></button>
                <img src={imageUrl(order.fabricPhotoUrl)!} alt={t.order.fabricPhoto} className="max-w-full max-h-full object-contain rounded-lg" />
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2">
              <Camera size={14} className="text-slate-400" />
              <span className="text-sm text-slate-400">{t.order.fabricNotAdded}</span>
            </div>
            <button
              onClick={() => fabricPhotoInputRef.current?.click()}
              disabled={fabricPhotoUploading}
              className="text-xs font-semibold text-primary-600 active:text-primary-700"
            >
              {fabricPhotoUploading ? '...' : t.order.addFabricPhoto}
            </button>
          </div>
        )}

        {/* Finished Garment Photo — only enabled at ready/delivered status */}
        <input ref={photoInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} className="hidden" />
        {order.finishedPhotoUrl ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Camera size={16} className="text-primary-600" />
                <h3 className="text-sm font-bold text-slate-800">{t.order.finishedPhoto}</h3>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => photoInputRef.current?.click()} className="text-xs font-semibold text-primary-600">{t.order.changePhoto}</button>
                <span className="text-slate-300">·</span>
                <button onClick={handlePhotoRemove} className="text-xs font-semibold text-rose-500">{t.order.removePhoto}</button>
              </div>
            </div>
            <img src={imageUrl(order.finishedPhotoUrl)!} alt={t.order.finishedPhoto} onClick={() => setPhotoPreview(true)} className="w-full rounded-xl object-cover max-h-64 cursor-pointer active:opacity-90 transition-opacity" />
            {photoPreview && (
              <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setPhotoPreview(false)}>
                <button onClick={() => setPhotoPreview(false)} className="absolute top-4 right-4 p-2 bg-white/20 rounded-full text-white"><X size={20} /></button>
                <img src={imageUrl(order.finishedPhotoUrl)!} alt={t.order.finishedPhoto} className="max-w-full max-h-full object-contain rounded-lg" />
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2">
              <Camera size={14} className="text-slate-400" />
              <span className="text-sm text-slate-400">{t.order.finishedNotAdded}</span>
            </div>
            {(order.status === 'ready' || order.status === 'delivered') ? (
              <button
                onClick={() => photoInputRef.current?.click()}
                disabled={photoUploading}
                className="text-xs font-semibold text-primary-600 active:text-primary-700"
              >
                {photoUploading ? '...' : t.order.addPhoto}
              </button>
            ) : (
              <span className="text-[11px] text-slate-300">{t.order.availableAtReady}</span>
            )}
          </div>
        )}

        {/* Action buttons */}
        <div className="space-y-3 pt-2">
          <button
            onClick={() => setShowReceipt(true)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-semibold text-sm active:bg-slate-50 transition-colors"
          >
            <Receipt size={16} />
            {t.order.receipt}
          </button>

          <button
            onClick={() => openWhatsApp()}
            className="w-full flex items-center justify-center gap-2 py-3 bg-green-600 text-white rounded-xl font-semibold text-sm active:bg-green-700 transition-colors"
          >
            <MessageCircle size={16} />
            {t.order.shareWhatsApp}
          </button>

          <button
            onClick={() => {
              const params = new URLSearchParams({ customer: String(order.customerId) });
              if (order.familyMemberId) params.set('family', String(order.familyMemberId));
              params.set('garment', order.garmentType);
              if (order.measurementId) params.set('measurement', String(order.measurementId));
              navigate(`/orders/new?${params.toString()}`);
            }}
            className="w-full flex items-center justify-center gap-2 py-3 bg-primary-50 border border-primary-200 text-primary-700 rounded-xl font-semibold text-sm active:bg-primary-100 transition-colors"
          >
            <RefreshCw size={16} />
            {t.order.reorder}
          </button>
        </div>
      </div>

      {showReceipt && customer && (
        <OrderReceipt
          order={{
            id: order.id!,
            orderNumber: order.orderNumber,
            garmentType: order.garmentType,
            garmentName: garmentDisplayName(order.garmentType, apiGarments, t),
            dueDate: order.dueDate,
            totalAmount: order.totalAmount,
            paidAmount: order.paidAmount,
            createdAt: order.createdAt,
            status: order.status,
          }}
          customer={customer}
          tailor={(customer as any).tailor ?? null}
          familyMember={familyMember}
          upiId={upiData?.upiId}
          onClose={() => setShowReceipt(false)}
        />
      )}

      <ConfirmDialog
        open={showDelete}
        title={t.order.deleteTitle}
        message={t.order.deleteMessage}
        confirmLabel={t.common.delete}
        danger
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />

      {showWhatsAppPrompt && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowWhatsAppPrompt(false)} />
          <div className="relative bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm mx-0 sm:mx-4 p-6 pb-8 sm:pb-6 animate-slide-up text-center">
            <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageCircle size={28} className="text-green-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">{t.order.orderReadyTitle}</h3>
            <p className="text-sm text-slate-500 mb-6">{t.order.orderReadyMessage}</p>
            <div className="flex gap-3">
              <button onClick={() => setShowWhatsAppPrompt(false)} className="flex-1 py-3 rounded-xl text-sm font-semibold bg-slate-100 text-slate-700 active:bg-slate-200 transition-colors">
                {t.common.cancel}
              </button>
              <button
                onClick={() => { setShowWhatsAppPrompt(false); openWhatsApp(t.status.ready); }}
                className="flex-1 py-3 rounded-xl text-sm font-semibold bg-green-600 text-white active:bg-green-700 transition-colors"
              >
                {t.order.sendMessage}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
