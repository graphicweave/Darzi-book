import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Phone, User, Users, Ruler, Camera, Loader2,
  ArrowRight, ChevronDown, CreditCard, Image as ImageIcon,
} from 'lucide-react';
import {
  useKarigarOrderDetail, updateKarigarOrderStatus, karigarUploadFinishedPhoto,
} from '../hooks/useDB';
import { imageUrl } from '../api/client';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import type { OrderStatus } from '../types';

const ORDER_STATUS_FLOW: OrderStatus[] = ['pending', 'cutting', 'stitching', 'ready'];
const NEXT_STATUS: Record<string, OrderStatus | null> = {
  pending: 'cutting', cutting: 'stitching', stitching: 'ready', ready: null,
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function KarigarOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { toast } = useToast();
  const { data: order, loading } = useKarigarOrderDetail(Number(id));
  const [updating, setUpdating] = useState(false);
  const [showAllStatus, setShowAllStatus] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary-400" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="px-4 pt-6">
        <button onClick={() => navigate('/', { replace: true })} className="flex items-center gap-1 text-sm text-primary-600 font-semibold mb-4">
          <ArrowLeft size={16} /> {t.studio.backToOrders}
        </button>
        <p className="text-sm text-slate-500">Order not found</p>
      </div>
    );
  }

  const nextStatus = NEXT_STATUS[order.status];

  async function handleStatusChange(status: string) {
    setUpdating(true);
    try {
      await updateKarigarOrderStatus(order.id, status);
      toast(t.toast.orderStatusUpdated);
    } catch { /* */ }
    setUpdating(false);
    setShowAllStatus(false);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await karigarUploadFinishedPhoto(order.id, file);
      toast(t.studio.photoUploadSuccess);
    } catch { /* */ }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    cutting: 'bg-blue-100 text-blue-700',
    stitching: 'bg-violet-100 text-violet-700',
    ready: 'bg-emerald-100 text-emerald-700',
    delivered: 'bg-slate-100 text-slate-500',
  };

  const totalPaid = (order.payments ?? []).reduce((s: number, p: any) => s + p.amount, 0);
  const balance = order.totalAmount - totalPaid;

  return (
    <div className="px-4 pt-4 pb-8 md:px-0 md:pt-6">
      {/* Back button */}
      <button onClick={() => navigate('/')} className="flex items-center gap-1 text-sm text-primary-600 font-semibold mb-4">
        <ArrowLeft size={16} /> {t.studio.backToOrders}
      </button>

      {/* Order header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
        <div className="flex items-start justify-between mb-2">
          <div>
            <p className="text-base font-bold text-slate-800">#{order.id} · {order.garmentType}</p>
            <p className="text-xs text-slate-400 mt-0.5">{t.order.dueDate}: {formatDate(order.dueDate)}</p>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColors[order.status] || 'bg-slate-100 text-slate-500'}`}>
            {t.status[order.status as keyof typeof t.status]}
          </span>
        </div>

        {order.fabricDetails && (
          <p className="text-xs text-slate-500 mb-2">{t.order.fabricDetails}: {order.fabricDetails}</p>
        )}
        {order.notes && (
          <p className="text-xs text-slate-500 mb-2">{t.order.notes}: {order.notes}</p>
        )}

        {/* Status actions */}
        {order.status !== 'delivered' && order.status !== 'ready' && (
          <div className="mt-3 pt-3 border-t border-slate-100">
            {!showAllStatus ? (
              <div className="flex gap-2">
                {nextStatus && (
                  <button
                    onClick={() => handleStatusChange(nextStatus)}
                    disabled={updating}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-primary-600 text-white rounded-xl text-xs font-bold active:bg-primary-700 transition-colors disabled:opacity-50"
                  >
                    {updating ? <Loader2 size={14} className="animate-spin" /> : (
                      <>{t.order.moveTo} {t.status[nextStatus]} <ArrowRight size={14} /></>
                    )}
                  </button>
                )}
                <button onClick={() => setShowAllStatus(true)} className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 active:bg-slate-50">
                  <ChevronDown size={14} />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {ORDER_STATUS_FLOW.map(s => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    disabled={updating || s === order.status}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      s === order.status ? 'bg-primary-600 text-white' : 'bg-slate-50 text-slate-600 active:bg-slate-100 border border-slate-200'
                    } disabled:opacity-50`}
                  >
                    {t.status[s]}
                  </button>
                ))}
                <button onClick={() => setShowAllStatus(false)} className="px-3 py-2 text-xs text-slate-400 underline">
                  {t.common.cancel}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
        <div className="flex items-center gap-2 mb-2">
          <CreditCard size={16} className="text-slate-500" />
          <span className="text-sm font-bold text-slate-800">{t.studio.orderPayments}</span>
        </div>
        <div className="flex gap-4 text-xs">
          <div>
            <span className="text-slate-400">{t.order.totalAmount}: </span>
            <span className="font-semibold text-slate-700">₹{order.totalAmount}</span>
          </div>
          <div>
            <span className="text-slate-400">{t.studio.paid}: </span>
            <span className="font-semibold text-emerald-600">₹{totalPaid}</span>
          </div>
          {balance > 0 && (
            <div>
              <span className="text-slate-400">{t.studio.balance}: </span>
              <span className="font-semibold text-red-500">₹{balance}</span>
            </div>
          )}
        </div>
      </div>

      {/* Customer info */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <User size={16} className="text-slate-500" />
            <span className="text-sm font-bold text-slate-800">{t.studio.customerInfo}</span>
          </div>
          <button
            onClick={() => navigate(`/customers/${order.customer.id}`)}
            className="text-xs font-semibold text-primary-600 active:text-primary-700"
          >
            {t.studio.viewCustomer}
          </button>
        </div>
        <div className="space-y-1">
          <p className="text-sm text-slate-700">{order.customer.name}</p>
          <div className="flex items-center gap-1">
            <Phone size={12} className="text-slate-400" />
            <a href={`tel:${order.customer.phone}`} className="text-xs text-primary-600">{order.customer.phone}</a>
          </div>
        </div>
        {order.familyMember && (
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-1.5">
            <Users size={12} className="text-slate-400" />
            <span className="text-xs text-slate-500">{t.family.whoIsThisFor}: <span className="font-semibold text-slate-700">{order.familyMember.name}</span> ({order.familyMember.relation})</span>
          </div>
        )}
      </div>

      {/* Measurement linked to this order */}
      {order.measurement && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
          <div className="flex items-center gap-2 mb-2">
            <Ruler size={16} className="text-slate-500" />
            <span className="text-sm font-bold text-slate-800">{t.studio.measurements}</span>
          </div>
          <p className="text-xs text-slate-500 mb-2">{order.measurement.garmentType}</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {Object.entries(order.measurement.values as Record<string, number>).map(([k, v]) => (
              <div key={k} className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-xs text-slate-500 capitalize">{k.replace(/_/g, ' ')}</span>
                <span className="text-xs font-semibold text-slate-700">{v}"</span>
              </div>
            ))}
          </div>
          {order.measurement.notes && (
            <p className="text-xs text-slate-400 mt-2 italic">{order.measurement.notes}</p>
          )}
        </div>
      )}

      {/* Finished photo */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
        <div className="flex items-center gap-2 mb-3">
          <ImageIcon size={16} className="text-slate-500" />
          <span className="text-sm font-bold text-slate-800">{t.order.finishedPhoto}</span>
        </div>

        {order.finishedPhotoUrl ? (
          <img
            src={imageUrl(order.finishedPhotoUrl) || ''}
            alt="Finished garment"
            className="w-full max-h-72 object-contain rounded-xl bg-slate-50"
          />
        ) : (
          <div className="text-center py-6">
            <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center mx-auto mb-2">
              <Camera size={24} className="text-slate-300" />
            </div>
            <p className="text-xs text-slate-400 mb-3">{t.studio.uploadFinishedPhoto}</p>
          </div>
        )}

        <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} className="hidden" />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="w-full mt-2 py-2.5 bg-violet-50 text-violet-700 rounded-xl text-xs font-bold active:bg-violet-100 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
          {order.finishedPhotoUrl ? t.studio.uploadFinishedPhoto : t.studio.uploadFinishedPhoto}
        </button>
      </div>
    </div>
  );
}
