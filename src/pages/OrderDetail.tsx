import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Calendar, Ruler, IndianRupee, Plus, ChevronRight,
  Trash2, ArrowRight, Mic, Play, Pause, Shirt, FileText, Receipt, Camera, X, UsersRound, RefreshCw, MessageCircle
} from 'lucide-react';
import { useOrderLoading, useVoiceNote, useGarments, updateOrderStatus, addPayment, deleteOrder, uploadOrderPhoto, removeOrderPhoto, uploadFabricPhoto, removeFabricPhoto, useStudioMembers, assignOrder } from '../hooks/useDB';
import { imageUrl } from '../api/client';
import { ORDER_STATUS_KEYS } from '../data/garments';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { resolveGarment, GarmentIcon, garmentDisplayName } from './MeasurementForm';
import type { OrderStatus } from '../types';
import PageHeader from '../components/PageHeader';
import ConfirmDialog from '../components/ConfirmDialog';
import { DetailLoader } from '../components/PageLoader';
import OrderReceipt from '../components/OrderReceipt';

function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  pending: 'cutting',
  cutting: 'stitching',
  stitching: 'ready',
  ready: 'delivered',
  delivered: null,
};

export default function OrderDetail() {
  const { id } = useParams();
  const orderId = Number(id);
  const { data: order, loading: _loading } = useOrderLoading(orderId);
  const apiGarments = useGarments();
  const voiceNote = useVoiceNote('order', orderId);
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
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceUrlRef = useRef<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fabricPhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const pending = sessionStorage.getItem('darzi-wa-prompt');
      if (pending === String(orderId) && order?.status === 'ready') {
        sessionStorage.removeItem('darzi-wa-prompt');
        setTimeout(() => setShowWhatsAppPrompt(true), 300);
      }
    } catch {}
  });

  if (!order) {
    return (
      <div>
        <PageHeader title={t.order.order} back />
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
  const nextStatus = NEXT_STATUS[order.status as OrderStatus];

  function openWhatsApp(statusOverride?: string) {
    if (!order) return;
    const shop = user?.shopName || 'DarziBook';
    const custName = familyMember
      ? `${customer?.name} (${familyMember.name})`
      : (customer?.name ?? '');
    const gName = garmentDisplayName(order.garmentType, apiGarments, t);
    const st = statusOverride || (t.status[order.status as keyof typeof t.status] || order.status);
    const due = order.dueDate ? formatDate(order.dueDate + 'T00:00:00') : '—';
    const balance = order.totalAmount - order.paidAmount;

    const lines: string[] = [];
    lines.push(`🧵 *${shop}*`);
    lines.push(`━━━━━━━━━━━━━━━━`);
    lines.push(`📋 *${t.order.order} #${orderId}*`);
    lines.push('');
    lines.push(`👤 ${t.customer.customer}: *${custName}*`);
    lines.push(`👔 ${t.order.garmentLabel}: *${gName}*`);
    lines.push(`📌 ${t.order.statusLabel}: *${st}*`);
    lines.push(`📅 ${t.order.dueDate}: ${due}`);

    if (order.fabricDetails) {
      lines.push(`🧶 ${t.order.fabric}: ${order.fabricDetails}`);
    }
    if (order.designNotes) {
      lines.push(`📝 ${t.order.designNotes}: ${order.designNotes}`);
    }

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

  async function handleNextStatus() {
    if (nextStatus) {
      if (nextStatus === 'ready') {
        try { sessionStorage.setItem('darzi-wa-prompt', String(orderId)); } catch {}
      }
      await updateOrderStatus(orderId, nextStatus);
      toast(t.toast.orderStatusUpdated);
    }
  }

  async function handleAddPayment() {
    const amt = parseFloat(paymentAmount);
    if (!amt || amt <= 0) return;
    await addPayment({
      orderId,
      amount: amt,
      date: new Date(),
      note: paymentNote.trim(),
    });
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
    try {
      await uploadOrderPhoto(orderId, file);
      toast(t.toast.photoUploaded);
    } catch {
      toast(t.toast.photoFailed);
    }
    setPhotoUploading(false);
    if (photoInputRef.current) photoInputRef.current.value = '';
  }

  async function handlePhotoRemove() {
    try {
      await removeOrderPhoto(orderId);
      toast(t.toast.photoRemoved);
    } catch {
      toast(t.toast.photoFailed);
    }
  }

  async function handleFabricPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFabricPhotoUploading(true);
    try {
      await uploadFabricPhoto(orderId, file);
      toast(t.toast.photoUploaded);
    } catch {
      toast(t.toast.photoFailed);
    }
    setFabricPhotoUploading(false);
    if (fabricPhotoInputRef.current) fabricPhotoInputRef.current.value = '';
  }

  async function handleFabricPhotoRemove() {
    try {
      await removeFabricPhoto(orderId);
      toast(t.toast.photoRemoved);
    } catch {
      toast(t.toast.photoFailed);
    }
  }

  async function handleDelete() {
    await deleteOrder(orderId);
    toast(t.toast.orderDeleted);
    navigate('/orders', { replace: true });
  }

  return (
    <div>
      <PageHeader
        title={`${t.order.order} #${orderId}`}
        back
        action={
          <button
            onClick={() => setShowDelete(true)}
            className="p-2 rounded-xl hover:bg-rose-50 active:bg-rose-100 transition-colors"
            title={t.common.delete}
          >
            <Trash2 size={18} className="text-rose-500" />
          </button>
        }
      />

      <div className="px-4 md:px-0 py-4 space-y-4">
        {/* Status dropdown */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">{t.order.statusLabel}</span>
            <select
              value={order.status}
              onChange={async (e) => {
                await updateOrderStatus(orderId, e.target.value as OrderStatus);
                if (e.target.value === 'ready') {
                  try { sessionStorage.setItem('darzi-wa-prompt', String(orderId)); } catch {}
                }
                toast(t.toast.orderStatusUpdated);
              }}
              className="px-3 py-2 bg-primary-50 text-primary-700 rounded-lg text-sm font-semibold border-0 focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
            >
              {ORDER_STATUS_KEYS.map(key => (
                <option key={key} value={key}>{t.status[key]}</option>
              ))}
            </select>
          </div>
        </div>

        {nextStatus && (
          <button
            onClick={handleNextStatus}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors"
          >
            {t.order.moveTo} {t.status[nextStatus]}
            <ArrowRight size={16} />
          </button>
        )}

        {customer && (
          <button
            onClick={() => navigate(`/customers/${customer.id}`)}
            className="w-full flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100 active:bg-slate-50 transition-colors text-left"
          >
            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
              <span className="text-base font-bold text-primary-700">
                {customer.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-slate-800">
                {customer.name}
                {familyMember && (
                  <span className="text-xs font-normal text-primary-600 ml-1.5">
                    — {t.common.forLabel} {familyMember.name} ({t.relation[familyMember.relation as keyof typeof t.relation]})
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400">{customer.phone}</div>
            </div>
            <ChevronRight size={16} className="text-slate-300" />
          </button>
        )}

        <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <GarmentIcon garment={garment} />
            <div>
              <div className="text-base font-bold text-slate-800">{garmentDisplayName(order.garmentType, apiGarments, t)}</div>
            </div>
          </div>

          {voiceNote && (
            <div className="flex items-center gap-3 bg-primary-50 rounded-xl p-3">
              <button
                onClick={voicePlaying ? pauseVoice : playVoice}
                className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0 active:bg-primary-700 transition-colors"
                title={voicePlaying ? t.common.pause : t.common.play}
              >
                {voicePlaying ? <Pause size={18} className="text-white" /> : <Play size={18} className="text-white ml-0.5" />}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <Mic size={12} className="text-primary-600" />
                  <span className="text-xs font-semibold text-primary-700">{t.voice.voiceNote}</span>
                </div>
                <div className="w-full h-1.5 bg-primary-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary-600 rounded-full transition-all duration-200"
                    style={{ width: `${voiceProgress * 100}%` }}
                  />
                </div>
              </div>
              <span className="text-xs font-medium text-primary-600 tabular-nums">{formatVoiceTime(voiceNote.duration)}</span>
            </div>
          )}

          {order.fabricDetails && (
            <div className="flex gap-2">
              <Shirt size={16} className="text-slate-400 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-xs font-medium text-slate-500">{t.order.fabric}</div>
                <div className="text-sm text-slate-700">{order.fabricDetails}</div>
              </div>
            </div>
          )}

          {order.designNotes && (
            <div className="flex gap-2">
              <FileText size={16} className="text-slate-400 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-xs font-medium text-slate-500">{t.order.designNotes}</div>
                <div className="text-sm text-slate-700">{order.designNotes}</div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Calendar size={16} className="text-slate-400 mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-xs font-medium text-slate-500">{t.order.dueDate}</div>
              <div className="text-sm text-slate-700">{formatDate(order.dueDate + 'T00:00:00')}</div>
            </div>
          </div>
        </div>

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
                await assignOrder(orderId, val);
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

        {measurement && (
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Ruler size={16} className="text-primary-600" />
              <h3 className="text-sm font-bold text-slate-800">{t.measurement.title}</h3>
              <span className="text-xs text-slate-400">({t.measurement.inInches})</span>
            </div>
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
          </div>
        )}

        {/* Fabric Photo */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Camera size={16} className="text-amber-600" />
              <h3 className="text-sm font-bold text-slate-800">{t.order.fabricPhoto}</h3>
            </div>
            {order.fabricPhotoUrl && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => fabricPhotoInputRef.current?.click()}
                  className="text-xs font-semibold text-primary-600 active:text-primary-700"
                >
                  {t.order.changeFabricPhoto}
                </button>
                <span className="text-slate-300">·</span>
                <button
                  onClick={handleFabricPhotoRemove}
                  className="text-xs font-semibold text-rose-500 active:text-rose-600"
                >
                  {t.order.removeFabricPhoto}
                </button>
              </div>
            )}
          </div>

          <input
            ref={fabricPhotoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFabricPhotoUpload}
            className="hidden"
          />

          {order.fabricPhotoUrl ? (
            <>
              <img
                src={imageUrl(order.fabricPhotoUrl)!}
                alt={t.order.fabricPhoto}
                onClick={() => setFabricPhotoPreview(true)}
                className="w-full rounded-xl object-cover max-h-64 cursor-pointer active:opacity-90 transition-opacity"
              />
              {fabricPhotoPreview && (
                <div
                  className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
                  onClick={() => setFabricPhotoPreview(false)}
                >
                  <button
                    onClick={() => setFabricPhotoPreview(false)}
                    className="absolute top-4 right-4 p-2 bg-white/20 rounded-full text-white"
                    title={t.common.close}
                  >
                    <X size={20} />
                  </button>
                  <img
                    src={imageUrl(order.fabricPhotoUrl)!}
                    alt={t.order.fabricPhoto}
                    className="max-w-full max-h-full object-contain rounded-lg"
                  />
                </div>
              )}
            </>
          ) : (
            <button
              onClick={() => fabricPhotoInputRef.current?.click()}
              disabled={fabricPhotoUploading}
              className="w-full flex flex-col items-center gap-2 py-6 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 active:border-primary-300 active:text-primary-500 transition-colors"
            >
              <Camera size={24} />
              <span className="text-xs font-semibold">
                {fabricPhotoUploading ? t.order.photoUploading : t.order.addFabricPhoto}
              </span>
            </button>
          )}
        </div>

        {/* Finished Garment Photo */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Camera size={16} className="text-primary-600" />
              <h3 className="text-sm font-bold text-slate-800">{t.order.finishedPhoto}</h3>
            </div>
            {order.finishedPhotoUrl && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => photoInputRef.current?.click()}
                  className="text-xs font-semibold text-primary-600 active:text-primary-700"
                >
                  {t.order.changePhoto}
                </button>
                <span className="text-slate-300">·</span>
                <button
                  onClick={handlePhotoRemove}
                  className="text-xs font-semibold text-rose-500 active:text-rose-600"
                >
                  {t.order.removePhoto}
                </button>
              </div>
            )}
          </div>

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          {order.finishedPhotoUrl ? (
            <>
              <img
                src={imageUrl(order.finishedPhotoUrl)!}
                alt={t.order.finishedPhoto}
                onClick={() => setPhotoPreview(true)}
                className="w-full rounded-xl object-cover max-h-64 cursor-pointer active:opacity-90 transition-opacity"
              />
              {photoPreview && (
                <div
                  className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
                  onClick={() => setPhotoPreview(false)}
                >
                  <button
                    onClick={() => setPhotoPreview(false)}
                    className="absolute top-4 right-4 p-2 bg-white/20 rounded-full text-white"
                    title={t.common.close}
                  >
                    <X size={20} />
                  </button>
                  <img
                    src={imageUrl(order.finishedPhotoUrl)!}
                    alt={t.order.finishedPhoto}
                    className="max-w-full max-h-full object-contain rounded-lg"
                  />
                </div>
              )}
            </>
          ) : (
            <button
              onClick={() => photoInputRef.current?.click()}
              disabled={photoUploading}
              className="w-full flex flex-col items-center gap-2 py-6 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 active:border-primary-300 active:text-primary-500 transition-colors"
            >
              <Camera size={24} />
              <span className="text-xs font-semibold">
                {photoUploading ? t.order.photoUploading : t.order.addPhoto}
              </span>
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center gap-2 mb-3">
            <IndianRupee size={16} className="text-primary-600" />
            <h3 className="text-sm font-bold text-slate-800">{t.payment.title}</h3>
          </div>

          <div className="space-y-2 mb-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">{t.payment.total}</span>
              <span className="text-sm font-bold text-slate-800">₹{order.totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">{t.payment.paid}</span>
              <span className="text-sm font-semibold text-primary-600">₹{order.paidAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="border-t border-slate-100 pt-2 flex justify-between items-center">
              <span className="text-sm font-semibold text-slate-700">{t.payment.pending}</span>
              <span className={`text-base font-bold ${pending > 0 ? 'text-rose-500' : 'text-primary-600'}`}>
                ₹{pending.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {payments.length > 0 && (
            <div className="mb-3 space-y-1.5">
              <div className="text-xs font-medium text-slate-400 uppercase">{t.payment.history}</div>
              {payments.map((p: any) => (
                <div key={p.id} className="flex justify-between items-center text-xs">
                  <div>
                    <span className="text-slate-500">{formatDate(p.date)}</span>
                    {p.note && <span className="text-slate-400 ml-2">({p.note})</span>}
                  </div>
                  <span className="font-semibold text-primary-700">+₹{p.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          )}

          {pending > 0 && (
            <div className="bg-rose-50 border border-rose-100 rounded-xl px-3 py-2 flex items-center gap-2">
              <IndianRupee size={14} className="text-rose-500" />
              <span className="text-xs font-semibold text-rose-600">₹{pending.toLocaleString('en-IN')} balance remaining</span>
            </div>
          )}

          {pending > 0 && !showPayment && (
            <button
              onClick={() => setShowPayment(true)}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary-50 text-primary-700 rounded-xl font-semibold text-sm active:bg-primary-100 transition-colors"
            >
              <Plus size={16} />
              {t.payment.addPayment}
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
                <button
                  onClick={() => setShowPayment(false)}
                  className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm active:bg-slate-200 transition-colors"
                >
                  {t.common.cancel}
                </button>
                <button
                  onClick={handleAddPayment}
                  className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors"
                >
                  {t.payment.savePayment}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Receipt & Reorder buttons */}
        <div className="px-4 md:px-0 pb-6 space-y-3">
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
            id: orderId,
            garmentType: order.garmentType,
            garmentName: garmentDisplayName(order.garmentType, apiGarments, t),
            dueDate: order.dueDate,
            totalAmount: order.totalAmount,
            paidAmount: order.paidAmount,
            createdAt: order.createdAt,
            status: order.status,
          }}
          customer={customer}
          familyMember={familyMember}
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
              <button
                onClick={() => setShowWhatsAppPrompt(false)}
                className="flex-1 py-3 rounded-xl text-sm font-semibold bg-slate-100 text-slate-700 active:bg-slate-200 transition-colors"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={() => {
                  setShowWhatsAppPrompt(false);
                  openWhatsApp(t.status.ready);
                }}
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
