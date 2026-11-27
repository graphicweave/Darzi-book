import { useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Phone, MapPin, Pencil, Trash2, Plus, Ruler, ClipboardList, Users, Mic, Play, Pause, MessageCircle } from 'lucide-react';
import { useCustomerLoading, useVoiceNote, deleteCustomer, addFamilyMember, updateFamilyMember, deleteFamilyMember, useGarments } from '../hooks/useDB';
import { resolveGarment, GarmentIcon, garmentDisplayName } from './MeasurementForm';
import { RELATION_ICONS } from '../data/relations';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import type { Relation } from '../types';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import FamilyMemberForm from '../components/FamilyMemberForm';
import { DetailLoader } from '../components/PageLoader';
import ScrollPills from '../components/ScrollPills';

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function CustomerDetail() {
  const { id } = useParams();
  const customerId = Number(id);
  const { data: customer, loading } = useCustomerLoading(customerId);
  const apiGarments = useGarments();
  const familyMembers = customer?.familyMembers;
  const measurements = customer?.measurements;
  const orders = customer?.orders;
  const voiceNote = useVoiceNote('customer', customerId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const isStudio = user?.businessType === 'STUDIO';
  const [showDelete, setShowDelete] = useState(false);
  const [showAddFamily, setShowAddFamily] = useState(false);
  const [editingFamilyId, setEditingFamilyId] = useState<number | null>(null);
  const [deletingFamilyId, setDeletingFamilyId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'family' | 'measurements' | 'orders'>('orders');
  const [measureFilter, setMeasureFilter] = useState<'all' | number>('all');
  const [measureLimit, setMeasureLimit] = useState(10);
  const [orderFilter, setOrderFilter] = useState<'all' | number>('all');
  const [orderLimit, setOrderLimit] = useState(10);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceUrlRef = useRef<string | null>(null);

  function playVoice() {
    if (!voiceNote) return;
    if (voiceUrlRef.current) URL.revokeObjectURL(voiceUrlRef.current);
    const url = voiceNote.audioUrl;
    voiceUrlRef.current = null;
    const el = new Audio(url);
    voiceAudioRef.current = el;
    el.onended = () => setVoicePlaying(false);
    el.onerror = () => setVoicePlaying(false);
    el.play().catch(() => setVoicePlaying(false));
    setVoicePlaying(true);
  }

  function pauseVoice() {
    voiceAudioRef.current?.pause();
    setVoicePlaying(false);
  }

  if (loading || !customer) {
    return (
      <div>
        <PageHeader title={t.customer.customer} back />
        <DetailLoader />
      </div>
    );
  }

  async function handleDelete() {
    await deleteCustomer(customerId);
    toast(t.toast.customerDeleted);
    navigate('/customers', { replace: true });
  }

  async function handleAddFamily(data: { name: string; relation: Relation; phone: string }) {
    await addFamilyMember({ customerId, ...data });
    setShowAddFamily(false);
    toast(t.toast.familyMemberAdded);
  }

  async function handleEditFamily(data: { name: string; relation: Relation; phone: string }) {
    if (editingFamilyId) {
      await updateFamilyMember(editingFamilyId, data);
      setEditingFamilyId(null);
      toast(t.toast.familyMemberUpdated);
    }
  }

  async function handleDeleteFamily() {
    if (deletingFamilyId) {
      await deleteFamilyMember(deletingFamilyId);
      setDeletingFamilyId(null);
      toast(t.toast.familyMemberDeleted);
    }
  }

  const editingFamilyMember = editingFamilyId ? familyMembers?.find(fm => fm.id === editingFamilyId) : undefined;

  function getMeasurementPersonLabel(m: { familyMemberId?: number | null }) {
    if (!m.familyMemberId) return null;
    const fm = familyMembers?.find(f => f.id === m.familyMemberId);
    return fm ? `${fm.name} (${t.relation[fm.relation as keyof typeof t.relation]})` : null;
  }

  function getOrderPersonLabel(o: { familyMemberId?: number | null }) {
    if (!o.familyMemberId) return null;
    const fm = familyMembers?.find(f => f.id === o.familyMemberId);
    return fm ? fm.name : null;
  }

  const totalOrders = orders?.length ?? 0;
  const inProgressOrders = orders?.filter(o => o.status !== 'delivered').length ?? 0;
  const outstandingAmount = orders?.reduce((sum, o) => sum + (o.totalAmount - o.paidAmount), 0) ?? 0;
  const customerSince = customer.createdAt ? formatDate(customer.createdAt) : '';

  return (
    <div className="pb-20 md:pb-0">
      <PageHeader
        title={customer.name}
        back
        action={
          <div className="flex gap-1">
            <button
              onClick={() => navigate(`/customers/${id}/edit`)}
              className="p-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors"
              title={t.common.edit}
            >
              <Pencil size={18} className="text-slate-500" />
            </button>
            <button
              onClick={() => setShowDelete(true)}
              className="p-2 rounded-xl hover:bg-rose-50 active:bg-rose-100 transition-colors"
              title={t.common.delete}
            >
              <Trash2 size={18} className="text-rose-500" />
            </button>
          </div>
        }
      />

      <div className="px-4 md:px-0 py-4 space-y-4">
        {/* Customer card */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-bold text-primary-700">
                {customer.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-slate-900 truncate">{customer.name}</h2>
              <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-0.5">
                <Phone size={14} />
                <span>{customer.phone}</span>
              </div>
              {customerSince && (
                <p className="text-xs text-slate-400 mt-0.5">Customer since {customerSince}</p>
              )}
            </div>
          </div>

          {/* Call + WhatsApp */}
          <div className="flex gap-2 mt-3">
            <a
              href={`tel:${customer.phone}`}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary-50 text-primary-700 rounded-xl text-sm font-semibold active:bg-primary-100 transition-colors"
            >
              <Phone size={16} />
              Call
            </a>
            <a
              href={`https://wa.me/91${customer.phone.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-semibold active:bg-emerald-100 transition-colors"
            >
              <MessageCircle size={16} />
              WhatsApp
            </a>
          </div>

          {customer.address && (
            <div className="flex items-center gap-1.5 text-sm text-slate-400 mt-3 pt-3 border-t border-slate-50">
              <MapPin size={14} />
              <span className="truncate">{customer.address}</span>
            </div>
          )}

          {voiceNote && (
            <button
              onClick={voicePlaying ? pauseVoice : playVoice}
              className="flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-primary-50 rounded-lg active:bg-primary-100 transition-colors"
              title={voicePlaying ? t.common.pause : t.common.play}
            >
              {voicePlaying ? <Pause size={14} className="text-primary-600" /> : <Play size={14} className="text-primary-600" />}
              <Mic size={12} className="text-primary-600" />
              <span className="text-xs font-semibold text-primary-700">{t.voice?.voiceNote || 'Voice Note'}</span>
            </button>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <div className="text-lg font-bold text-blue-800">{totalOrders}</div>
            <div className="text-[10px] font-medium text-blue-600">Total</div>
          </div>
          <div className="bg-amber-50 rounded-xl p-3 text-center">
            <div className="text-lg font-bold text-amber-800">{inProgressOrders}</div>
            <div className="text-[10px] font-medium text-amber-600">In progress</div>
          </div>
          <div className="bg-rose-50 rounded-xl p-3 text-center">
            <div className="text-lg font-bold text-rose-800">₹{outstandingAmount > 0 ? outstandingAmount.toLocaleString('en-IN') : '0'}</div>
            <div className="text-[10px] font-medium text-rose-600">Outstanding</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
          {(['orders', 'family', 'measurements'] as const).map(tab => {
            const count = tab === 'family' ? (familyMembers?.length ?? 0) : tab === 'measurements' ? (measurements?.length ?? 0) : (orders?.length ?? 0);
            const icon = tab === 'family' ? <Users size={14} /> : tab === 'measurements' ? <Ruler size={14} /> : <ClipboardList size={14} />;
            const label = tab === 'family' ? t.family.title : tab === 'measurements' ? t.measurement.title : t.order.title;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === tab ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 active:bg-slate-200'
                }`}
              >
                {icon}
                {label}
                {count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    activeTab === tab ? 'bg-primary-100 text-primary-700' : 'bg-slate-200 text-slate-500'
                  }`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab: Family */}
        {activeTab === 'family' && (
          <div>
            <div className="flex items-center justify-end mb-3">
              {!showAddFamily && !editingFamilyId && (
                <button
                  onClick={() => setShowAddFamily(true)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-xs font-semibold active:bg-primary-100 transition-colors"
                >
                  <Plus size={14} />
                  {t.family.addMember}
                </button>
              )}
            </div>

            {showAddFamily && (
              <div className="mb-3">
                <FamilyMemberForm
                  onSave={handleAddFamily}
                  onCancel={() => setShowAddFamily(false)}
                />
              </div>
            )}

            {editingFamilyMember && (
              <div className="mb-3">
                <FamilyMemberForm
                  existing={editingFamilyMember}
                  onSave={handleEditFamily}
                  onCancel={() => setEditingFamilyId(null)}
                />
              </div>
            )}

            {(!familyMembers || familyMembers.length === 0) && !showAddFamily ? (
              <div className="text-center py-8 text-sm text-slate-400">{t.family.noMembers}</div>
            ) : (
              <div className="space-y-2">
                {familyMembers?.filter(fm => fm.id !== editingFamilyId).map(fm => (
                  <div
                    key={fm.id}
                    className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100"
                  >
                    <span className="text-xl flex-shrink-0">{RELATION_ICONS[fm.relation as keyof typeof RELATION_ICONS]}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-800">{fm.name}</div>
                      <div className="text-xs text-slate-400">
                        {t.relation[fm.relation as keyof typeof t.relation]}
                        {isStudio && fm.addedBy && (
                          <span className="ml-1.5">· {t.studio.addedBy.replace('{name}', fm.addedBy.name)}{fm.addedByRole === 'KARIGAR' ? ` (${t.studio.karigar})` : ''}</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setEditingFamilyId(fm.id!)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 active:bg-slate-200 transition-colors"
                      title={t.common.edit}
                    >
                      <Pencil size={14} className="text-slate-400" />
                    </button>
                    <button
                      onClick={() => setDeletingFamilyId(fm.id!)}
                      className="p-1.5 rounded-lg hover:bg-rose-50 active:bg-rose-100 transition-colors"
                      title={t.common.delete}
                    >
                      <Trash2 size={14} className="text-rose-400" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Measurements */}
        {activeTab === 'measurements' && (() => {
          const filtered = measurements?.filter(m => {
            if (measureFilter === 'all') return true;
            return m.familyMemberId === measureFilter;
          }) ?? [];
          const visible = filtered.slice(0, measureLimit);
          const hasMore = filtered.length > measureLimit;

          return (
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <ScrollPills
                  options={[
                    { key: 'all' as const, label: t.measurement.all },
                    ...(familyMembers?.map(fm => ({ key: fm.id as number, label: fm.name })) ?? []),
                  ]}
                  value={measureFilter}
                  onChange={k => { setMeasureFilter(k); setMeasureLimit(10); }}
                />
                <button
                  onClick={() => navigate(`/customers/${id}/measurements/new`)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-xs font-semibold active:bg-primary-100 transition-colors shrink-0"
                >
                  <Plus size={14} />
                  {t.common.add}
                </button>
              </div>

              {visible.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-400">{t.measurement.noMeasurements}</div>
              ) : (
                <div className="space-y-2">
                  {visible.map(m => {
                    const garment = resolveGarment(m.garmentType, apiGarments);
                    const personLabel = getMeasurementPersonLabel(m);
                    return (
                      <button
                        key={m.id}
                        onClick={() => navigate(`/customers/${id}/measurements/${m.id}`)}
                        className="w-full flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100 active:bg-slate-50 transition-colors text-left"
                      >
                        <span className="flex-shrink-0"><GarmentIcon garment={garment} /></span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-slate-800">
                            {garmentDisplayName(m.garmentType, apiGarments, t)}
                            {personLabel && (
                              <span className="text-xs font-normal text-primary-600 ml-1.5">— {personLabel}</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">
                            {m.createdBy && (
                              <span>{t.measureEntry.addedBy} {m.createdBy.name} ({isStudio && m.createdByRole === 'KARIGAR' ? `👷 ${t.studio.karigar}` : m.createdBy.role === 'TAILOR' ? `✂️ ${isStudio ? t.studio.owner : t.common.tailor}` : `👤 ${t.common.customer}`})</span>
                            )}
                            {m.updatedBy && m.updatedAt !== m.createdAt && (
                              <span>{m.createdBy ? ' · ' : ''}{t.measureEntry.updatedBy} {m.updatedBy.name} ({isStudio && m.updatedByRole === 'KARIGAR' ? `👷 ${t.studio.karigar}` : m.updatedBy.role === 'TAILOR' ? `✂️ ${isStudio ? t.studio.owner : t.common.tailor}` : `👤 ${t.common.customer}`})</span>
                            )}
                            {!m.createdBy && !m.updatedBy && (
                              <span>{t.common.updated} {formatDate(m.updatedAt)}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {hasMore && (
                <button
                  onClick={() => setMeasureLimit(prev => prev + 10)}
                  className="w-full mt-3 py-2.5 text-sm font-semibold text-primary-600 bg-primary-50 rounded-xl active:bg-primary-100 transition-colors"
                >
                  {t.measurement.showMore}
                </button>
              )}
            </div>
          );
        })()}

        {/* Tab: Orders */}
        {activeTab === 'orders' && (() => {
          const filtered = orders?.filter(o => {
            if (orderFilter === 'all') return true;
            return o.familyMemberId === orderFilter;
          }) ?? [];
          const visible = filtered.slice(0, orderLimit);
          const hasMore = filtered.length > orderLimit;

          return (
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <ScrollPills
                  options={[
                    { key: 'all' as const, label: t.order.all },
                    ...(familyMembers?.map(fm => ({ key: fm.id as number, label: fm.name })) ?? []),
                  ]}
                  value={orderFilter}
                  onChange={k => { setOrderFilter(k); setOrderLimit(10); }}
                />
                <button
                  onClick={() => navigate(`/orders/new?customer=${id}`)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-xs font-semibold active:bg-primary-100 transition-colors shrink-0"
                >
                  <Plus size={14} />
                  {t.order.newOrder}
                </button>
              </div>

              {visible.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-400">{t.order.noOrders}</div>
              ) : (
                <div className="space-y-2">
                  {visible.map(order => {
                    const garment = resolveGarment(order.garmentType, apiGarments);
                    const pending = order.totalAmount - order.paidAmount;
                    const personLabel = getOrderPersonLabel(order);
                    return (
                      <button
                        key={order.id}
                        onClick={() => navigate(`/orders/${order.id}`)}
                        className="w-full flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100 active:bg-slate-50 transition-colors text-left"
                      >
                        <span className="flex-shrink-0"><GarmentIcon garment={garment} /></span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-slate-800">
                            {garmentDisplayName(order.garmentType, apiGarments, t)}
                            {personLabel && (
                              <span className="text-xs font-normal text-primary-600 ml-1.5">— {personLabel}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <StatusBadge status={order.status} />
                            {pending > 0 && (
                              <span className="text-xs text-rose-500 font-medium">₹{pending.toLocaleString('en-IN')} {t.common.due}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {hasMore && (
                <button
                  onClick={() => setOrderLimit(prev => prev + 10)}
                  className="w-full mt-3 py-2.5 text-sm font-semibold text-primary-600 bg-primary-50 rounded-xl active:bg-primary-100 transition-colors"
                >
                  {t.order.showMore}
                </button>
              )}
            </div>
          );
        })()}
      </div>

      <ConfirmDialog
        open={showDelete}
        title={t.customer.deleteTitle}
        message={t.customer.deleteMessage}
        confirmLabel={t.common.delete}
        danger
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />

      <ConfirmDialog
        open={!!deletingFamilyId}
        title={t.family.deleteTitle}
        message={t.family.deleteMessage}
        confirmLabel={t.common.remove}
        danger
        onConfirm={handleDeleteFamily}
        onCancel={() => setDeletingFamilyId(null)}
      />

      {/* Floating bottom action — mobile */}
      <div className="md:hidden fixed bottom-20 left-0 right-0 px-5 z-30">
        <button
          onClick={() => navigate(`/orders/new?customer=${id}`)}
          className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary-600 text-white rounded-xl active:bg-primary-700 transition-colors font-semibold text-sm shadow-lg shadow-primary-600/25"
        >
          <Plus size={18} />
          New order for {customer.name.split(' ')[0]}
        </button>
      </div>
    </div>
  );
}
