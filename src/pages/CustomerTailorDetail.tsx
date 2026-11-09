import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Scissors, Users, Ruler, Package, IndianRupee, Phone, MapPin, Plus, Pencil, X, CreditCard, Copy, Check, ArrowLeft, Receipt, Camera } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { DetailLoader } from '../components/PageLoader';
import { useApi } from '../auth/context';
import { apiFetch, imageUrl } from '../api/client';
import { useI18n } from '../i18n/context';
import type { ApiGarment } from '../hooks/useDB';
import { resolveGarment, garmentDisplayName, GarmentIcon, FreeMeasurementFields } from './MeasurementForm';
import PageHeader from '../components/PageHeader';
import OrderReceipt from '../components/OrderReceipt';
import ScrollPills from '../components/ScrollPills';

interface Tailor { id: number; name: string; shopName: string | null; phone: string; address: string | null; upiId: string | null; }
interface FamilyMember { id: number; name: string; relation: string; phone: string; }
interface Payment { id: number; amount: number; date: string; note: string; }
interface Order {
  id: number; garmentType: string; status: string; dueDate: string;
  totalAmount: number; paidAmount: number; createdAt: string;
  fabricPhotoUrl: string | null;
  finishedPhotoUrl: string | null;
  familyMember: { name: string; relation: string } | null;
  payments: Payment[];
}
interface AuthorInfo { name: string; role: string; }
interface Measurement {
  id: number; garmentType: string; values: Record<string, number>; notes: string;
  createdAt: string; updatedAt: string;
  familyMember: { name: string; relation: string } | null;
  createdBy: AuthorInfo | null;
  updatedBy: AuthorInfo | null;
}
interface CustomerRecord {
  id: number; name: string; phone: string; address: string;
  familyMembers: FamilyMember[];
  measurements: Measurement[];
  orders: Order[];
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  cutting: 'bg-blue-100 text-blue-700',
  stitching: 'bg-violet-100 text-violet-700',
  ready: 'bg-emerald-100 text-emerald-700',
  delivered: 'bg-slate-100 text-slate-500',
};

function relationLabel(relation: string, t: Record<string, any>): string {
  return t.relation[relation] ?? relation;
}

function authorLabel(author: AuthorInfo | null, t: Record<string, any>): string {
  if (!author) return '';
  const role = author.role === 'TAILOR' ? `✂️ ${t.common.tailor}` : `👤 ${t.common.customer}`;
  return `${author.name} (${role})`;
}

export default function CustomerTailorDetail() {
  const { tailorId } = useParams();
  const navigate = useNavigate();
  const api = useApi();
  const { t } = useI18n();

  const [tailor, setTailor] = useState<Tailor | null>(null);
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [garments, setGarments] = useState<ApiGarment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'family' | 'measurements' | 'orders'>('orders');
  const [showMeasurementForm, setShowMeasurementForm] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState<Measurement | null>(null);
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [editingFamily, setEditingFamily] = useState<FamilyMember | null>(null);
  const [measureFilter, setMeasureFilter] = useState<'all' | string>('all');
  const [measureLimit, setMeasureLimit] = useState(10);
  const [orderFilter, setOrderFilter] = useState<'all' | string>('all');
  const [orderLimit, setOrderLimit] = useState(10);

  async function load() {
    try {
      const data = await api(`/api/customer/tailors/${tailorId}/detail`);
      setTailor(data.tailor);
      setCustomer(data.customer);
      setGarments(data.garments ?? []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [tailorId]);

  function handleMeasurementSaved() {
    setShowMeasurementForm(false);
    setEditingMeasurement(null);
    load();
  }

  function handleFamilySaved() {
    setShowFamilyForm(false);
    setEditingFamily(null);
    load();
  }

  if (loading) {
    return (
      <>
        <PageHeader title="..." back />
        <DetailLoader />
      </>
    );
  }

  if (!tailor || !customer) {
    return (
      <>
        <PageHeader title={t.common.back} back />
        <div className="px-4 py-10 text-center text-sm text-slate-400">{t.common.noData}</div>
      </>
    );
  }

  const totalPending = customer.orders.reduce((sum, o) => sum + (o.totalAmount - o.paidAmount), 0);

  return (
    <>
      <div>
        <div className="flex items-center px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl active:bg-slate-200 transition-colors">
            <ArrowLeft size={22} className="text-slate-700" />
          </button>
          <h1 className="text-lg font-bold text-slate-900 truncate ml-1">{tailor.name}</h1>
        </div>
      </div>

      <div className="px-4 md:px-0 pt-4 pb-4">
        {/* Tailor info card */}
        <div className="bg-primary-50 rounded-2xl p-4 flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-primary-200 rounded-xl flex items-center justify-center flex-shrink-0">
            <Scissors size={22} className="text-primary-700" />
          </div>
          <div>
            <div className="text-base font-bold text-primary-900">{tailor.name}</div>
            {tailor.shopName && <div className="text-xs text-primary-600">{tailor.shopName}</div>}
            <div className="flex items-center gap-3 mt-1">
              {tailor.phone && (
                <a href={`tel:${tailor.phone}`} className="flex items-center gap-1 text-xs text-primary-600 active:underline">
                  <Phone size={11} /> {tailor.phone}
                </a>
              )}
              {tailor.address && (
                <span className="flex items-center gap-1 text-xs text-primary-500">
                  <MapPin size={11} /> {tailor.address}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-blue-50 rounded-2xl p-3 text-center">
            <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-1">
              <Package size={14} className="text-blue-600" />
            </div>
            <div className="text-xl font-bold text-blue-700">{customer.orders.length}</div>
            <div className="text-[10px] text-blue-500 font-medium">{t.order.title}</div>
          </div>
          <div className="bg-violet-50 rounded-2xl p-3 text-center">
            <div className="w-7 h-7 bg-violet-100 rounded-lg flex items-center justify-center mx-auto mb-1">
              <Ruler size={14} className="text-violet-600" />
            </div>
            <div className="text-xl font-bold text-violet-700">{customer.measurements.length}</div>
            <div className="text-[10px] text-violet-500 font-medium">{t.measurement.title}</div>
          </div>
          <div className="bg-rose-50 rounded-2xl p-3 text-center">
            <div className="w-7 h-7 bg-rose-100 rounded-lg flex items-center justify-center mx-auto mb-1">
              <IndianRupee size={14} className="text-rose-500" />
            </div>
            <div className="text-xl font-bold text-rose-600">₹{totalPending}</div>
            <div className="text-[10px] text-rose-400 font-medium">{t.payment.pending}</div>
          </div>
        </div>

        {/* UPI Payment */}
        {tailor.upiId && (
          <UpiPaymentCard upiId={tailor.upiId} tailorName={tailor.name} />
        )}

        {/* Tabs */}
        <div className="flex bg-slate-100 rounded-xl p-1 gap-1 mb-4">
          {(['orders', 'family', 'measurements'] as const).map(tab => {
            const count = tab === 'family' ? customer.familyMembers.length : tab === 'measurements' ? customer.measurements.length : customer.orders.length;
            const icon = tab === 'family' ? <Users size={14} /> : tab === 'measurements' ? <Ruler size={14} /> : <Package size={14} />;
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
              <button
                onClick={() => { setEditingFamily(null); setShowFamilyForm(true); }}
                className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-semibold active:bg-primary-100 transition-colors"
              >
                <Plus size={13} /> {t.common.add}
              </button>
            </div>

            {showFamilyForm && !editingFamily && (
              <div className="mb-3">
                <CustomerFamilyForm
                  tailorId={Number(tailorId)}
                  onSaved={handleFamilySaved}
                  onCancel={() => setShowFamilyForm(false)}
                  t={t}
                />
              </div>
            )}

            {editingFamily && (
              <div className="mb-3">
                <CustomerFamilyForm
                  tailorId={Number(tailorId)}
                  existing={editingFamily}
                  onSaved={handleFamilySaved}
                  onCancel={() => setEditingFamily(null)}
                  t={t}
                />
              </div>
            )}

            <div className="space-y-2">
              {customer.familyMembers.map(fm => (
                <div key={fm.id} className="flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                  <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center text-xs font-bold text-primary-700">
                    {fm.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-slate-800">{fm.name}</div>
                    <div className="text-xs text-slate-400">{relationLabel(fm.relation, t)}{fm.phone ? ` · ${fm.phone}` : ''}</div>
                  </div>
                  <button
                    onClick={() => { setShowFamilyForm(false); setEditingFamily(fm); }}
                    className="p-1.5 rounded-lg hover:bg-slate-200 active:bg-slate-300 transition-colors"
                    title={t.common.edit}
                  >
                    <Pencil size={14} className="text-slate-400" />
                  </button>
                </div>
              ))}
              {customer.familyMembers.length === 0 && !showFamilyForm && (
                <div className="text-center py-8 text-xs text-slate-400">{t.family.noMembers}</div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Measurements */}
        {activeTab === 'measurements' && (() => {
          const filtered = customer.measurements.filter(m => {
            if (measureFilter === 'all') return true;
            return m.familyMember?.name === measureFilter;
          });
          const visible = filtered.slice(0, measureLimit);
          const hasMore = filtered.length > measureLimit;

          return (
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <ScrollPills
                  options={[
                    { key: 'all' as const, label: t.measurement.all },
                    ...customer.familyMembers.map(fm => ({ key: fm.name, label: fm.name })),
                  ]}
                  value={measureFilter}
                  onChange={k => { setMeasureFilter(k); setMeasureLimit(10); }}
                  activeClass="bg-violet-600 text-white"
                />
                <button
                  onClick={() => { setEditingMeasurement(null); setShowMeasurementForm(true); }}
                  className="flex items-center gap-1 px-2.5 py-1 bg-violet-50 text-violet-700 rounded-lg text-xs font-semibold active:bg-violet-100 transition-colors shrink-0"
                >
                  <Plus size={13} /> {t.common.add}
                </button>
              </div>

              {showMeasurementForm && !editingMeasurement && (
                <div className="mb-3">
                  <CustomerMeasurementForm
                    tailorId={Number(tailorId)}
                    familyMembers={customer.familyMembers}
                    customerName={customer.name}
                    garments={garments}
                    onSaved={handleMeasurementSaved}
                    onCancel={() => setShowMeasurementForm(false)}
                    t={t}
                  />
                </div>
              )}

              {editingMeasurement && (
                <div className="mb-3">
                  <CustomerMeasurementForm
                    tailorId={Number(tailorId)}
                    familyMembers={customer.familyMembers}
                    customerName={customer.name}
                    garments={garments}
                    existing={editingMeasurement}
                    onSaved={handleMeasurementSaved}
                    onCancel={() => setEditingMeasurement(null)}
                    t={t}
                  />
                </div>
              )}

              {visible.length === 0 && !showMeasurementForm && !editingMeasurement ? (
                <div className="text-center py-8 text-xs text-slate-400">{t.measurement.noMeasurements}</div>
              ) : (
                <div className="space-y-2">
                  {visible.map(m => (
                    <MeasurementCard
                      key={m.id}
                      measurement={m}
                      garments={garments}
                      onEdit={() => { setShowMeasurementForm(false); setEditingMeasurement(m); }}
                      t={t}
                    />
                  ))}
                </div>
              )}

              {hasMore && (
                <button
                  onClick={() => setMeasureLimit(prev => prev + 10)}
                  className="w-full mt-3 py-2.5 text-sm font-semibold text-violet-600 bg-violet-50 rounded-xl active:bg-violet-100 transition-colors"
                >
                  {t.measurement.showMore}
                </button>
              )}
            </div>
          );
        })()}

        {/* Tab: Orders */}
        {activeTab === 'orders' && (() => {
          const filteredOrders = customer.orders.filter(o => {
            if (orderFilter === 'all') return true;
            return o.familyMember?.name === orderFilter;
          });
          const visibleOrders = filteredOrders.slice(0, orderLimit);
          const hasMoreOrders = filteredOrders.length > orderLimit;
          const visibleActive = visibleOrders.filter(o => o.status !== 'delivered');
          const visiblePast = visibleOrders.filter(o => o.status === 'delivered');

          return (
            <div>
              <div className="mb-4">
                <ScrollPills
                  options={[
                    { key: 'all' as const, label: t.order.all },
                    ...customer.familyMembers.map(fm => ({ key: fm.name, label: fm.name })),
                  ]}
                  value={orderFilter}
                  onChange={k => { setOrderFilter(k); setOrderLimit(10); }}
                  activeClass="bg-blue-600 text-white"
                />
              </div>

              {visibleOrders.length === 0 ? (
                <div className="bg-slate-50 rounded-2xl p-6 text-center">
                  <Package size={32} className="text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-600">{t.customerDash.noOrders}</p>
                  <p className="text-xs text-slate-400 mt-1">{t.customerDash.noOrdersDesc}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleActive.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">{t.customerDash.activeOrders}</h4>
                      <div className="space-y-2">
                        {visibleActive.map(order => <OrderCard key={order.id} order={order} garments={garments} customerName={customer.name} customerPhone={customer.phone} tailor={tailor} t={t} />)}
                      </div>
                    </div>
                  )}
                  {visiblePast.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">{t.customerDash.pastOrders}</h4>
                      <div className="space-y-2">
                        {visiblePast.map(order => <OrderCard key={order.id} order={order} garments={garments} customerName={customer.name} customerPhone={customer.phone} tailor={tailor} t={t} />)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {hasMoreOrders && (
                <button
                  onClick={() => setOrderLimit(prev => prev + 10)}
                  className="w-full mt-3 py-2.5 text-sm font-semibold text-blue-600 bg-blue-50 rounded-xl active:bg-blue-100 transition-colors"
                >
                  {t.order.showMore}
                </button>
              )}
            </div>
          );
        })()}
      </div>
    </>
  );
}

// --- UPI Payment Card ---
function UpiPaymentCard({ upiId, tailorName }: { upiId: string; tailorName: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(tailorName)}`;

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = upiId;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="bg-emerald-50 rounded-2xl p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <CreditCard size={16} className="text-emerald-600" />
        <span className="text-sm font-bold text-emerald-800">{t.upi.payViaUpi}</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="bg-white p-2 rounded-xl flex-shrink-0">
          <QRCodeSVG value={upiUri} size={100} level="M" />
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <p className="text-xs text-emerald-600">{t.upi.scanQr}</p>
          <div className="bg-white rounded-xl px-3 py-2 flex items-center gap-2 border border-emerald-200">
            <span className="text-sm font-mono font-semibold text-slate-800 truncate flex-1">{upiId}</span>
            <button
              onClick={copyToClipboard}
              className="flex items-center gap-1 px-2 py-1 bg-emerald-100 rounded-lg text-xs font-semibold text-emerald-700 active:bg-emerald-200 transition-colors flex-shrink-0"
            >
              {copied ? <><Check size={12} /> {t.upi.copied}</> : <><Copy size={12} /> {t.upi.copyUpi}</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Family Member Form (customer side) ---
const RELATIONS = ['wife', 'husband', 'son', 'daughter', 'father', 'mother', 'brother', 'sister', 'other'] as const;

function CustomerFamilyForm({ tailorId, existing, onSaved, onCancel, t }: {
  tailorId: number;
  existing?: FamilyMember;
  onSaved: () => void;
  onCancel: () => void;
  t: Record<string, any>;
}) {
  const [name, setName] = useState(existing?.name ?? '');
  const [relation, setRelation] = useState(existing?.relation ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !relation) return;
    setSaving(true);

    try {
      if (existing) {
        await apiFetch(`/api/customer/tailors/${tailorId}/family/${existing.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name: name.trim(), relation, phone: phone.trim() }),
        });
      } else {
        await apiFetch(`/api/customer/tailors/${tailorId}/family`, {
          method: 'POST',
          body: JSON.stringify({ name: name.trim(), relation, phone: phone.trim() }),
        });
      }
      onSaved();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-primary-50 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-primary-800">
          {existing ? t.common.edit : t.family.addMember}
        </h4>
        <button type="button" onClick={onCancel} className="p-1 text-slate-400 active:text-slate-600" title={t.common.cancel}>
          <X size={18} />
        </button>
      </div>

      <input
        type="text"
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder={t.family.memberNamePlaceholder}
        className="w-full px-3 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      />

      <div className="flex flex-wrap gap-2">
        {RELATIONS.map(r => (
          <button
            key={r}
            type="button"
            onClick={() => setRelation(r)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              relation === r ? 'bg-primary-600 text-white' : 'bg-white text-slate-600'
            }`}
          >
            {t.relation[r]}
          </button>
        ))}
      </div>

      <input
        type="tel"
        value={phone}
        onChange={e => setPhone(e.target.value)}
        placeholder={t.family.phonePlaceholder}
        className="w-full px-3 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      />

      <button
        type="submit"
        disabled={saving || !name.trim() || !relation}
        className="w-full py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors disabled:opacity-50"
      >
        {saving ? '...' : existing ? t.common.saveChanges : t.common.save}
      </button>
    </form>
  );
}

// --- Measurement Form (customer side) ---
function CustomerMeasurementForm({ tailorId, familyMembers, customerName, garments, existing, onSaved, onCancel, t }: {
  tailorId: number;
  familyMembers: FamilyMember[];
  customerName: string;
  garments: ApiGarment[];
  existing?: Measurement;
  onSaved: () => void;
  onCancel: () => void;
  t: Record<string, any>;
}) {
  const [garmentType, setGarmentType] = useState(existing?.garmentType ?? '');
  const [familyMemberId, setFamilyMemberId] = useState<number | null>(existing?.familyMember ? familyMembers.find(f => f.name === existing.familyMember!.name)?.id ?? null : null);
  const [values, setValues] = useState<Record<string, string>>(() => {
    if (!existing) return {};
    const v: Record<string, string> = {};
    for (const [k, val] of Object.entries(existing.values)) v[k] = String(val);
    return v;
  });
  const [saving, setSaving] = useState(false);

  const resolved = garmentType ? resolveGarment(garmentType, garments) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!garmentType) return;
    setSaving(true);

    const numValues: Record<string, number> = {};
    for (const [k, v] of Object.entries(values)) {
      const n = parseFloat(v);
      if (!isNaN(n) && n > 0) numValues[k] = n;
    }

    try {
      if (existing) {
        await apiFetch(`/api/customer/tailors/${tailorId}/measurements/${existing.id}`, {
          method: 'PUT',
          body: JSON.stringify({ garmentType, familyMemberId, values: numValues, notes: '' }),
        });
      } else {
        await apiFetch(`/api/customer/tailors/${tailorId}/measurements`, {
          method: 'POST',
          body: JSON.stringify({ garmentType, familyMemberId, values: numValues, notes: '' }),
        });
      }
      onSaved();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-blue-50 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-blue-800">
          {existing ? t.measurement.editMeasurement : t.measurement.newMeasurement}
        </h4>
        <button type="button" onClick={onCancel} className="p-1 text-slate-400 active:text-slate-600" title={t.common.cancel}>
          <X size={18} />
        </button>
      </div>

      {/* Person picker */}
      {familyMembers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFamilyMemberId(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${!familyMemberId ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}
          >
            {customerName} (Self)
          </button>
          {familyMembers.map(fm => (
            <button
              key={fm.id}
              type="button"
              onClick={() => setFamilyMemberId(fm.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${familyMemberId === fm.id ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}
            >
              {fm.name} ({relationLabel(fm.relation, t)})
            </button>
          ))}
        </div>
      )}

      {/* Garment picker */}
      {!existing && (
        garments.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {garments.map(g => {
              const gType = `custom_${g.id}`;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => { setGarmentType(gType); setValues({}); }}
                  className={`flex flex-col items-center gap-0.5 p-2 rounded-xl border-2 transition-colors text-center ${
                    garmentType === gType ? 'border-blue-500 bg-white' : 'border-transparent bg-white/60'
                  }`}
                >
                  <GarmentIcon garment={resolveGarment(gType, garments)} size="text-lg" />
                  <span className="text-[10px] font-medium text-slate-700 leading-tight">{g.name}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-4 text-xs text-slate-400">{t.measurement.noGarments ?? 'No garments added by tailor yet'}</div>
        )
      )}

      {/* Measurement fields */}
      {resolved && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <GarmentIcon garment={resolved} size="text-base" />
            <span className="text-xs font-bold text-slate-700">{resolved.name}</span>
            <span className="text-[10px] text-slate-400">{t.measurement.inInches}</span>
          </div>
          <FreeMeasurementFields values={values} onChange={setValues} />
        </div>
      )}

      {garmentType && (
        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 bg-violet-600 text-white rounded-xl font-semibold text-sm active:bg-violet-700 transition-colors disabled:opacity-50"
        >
          {saving ? '...' : existing ? t.common.saveChanges : t.measurement.saveMeasurement}
        </button>
      )}
    </form>
  );
}

// --- Measurement Card ---
function MeasurementCard({ measurement, garments, onEdit, t }: { measurement: Measurement; garments: ApiGarment[]; onEdit: () => void; t: Record<string, any> }) {
  const resolved = resolveGarment(measurement.garmentType, garments);
  const garment = garmentDisplayName(measurement.garmentType, garments);
  const forLabel = measurement.familyMember
    ? `${measurement.familyMember.name} (${relationLabel(measurement.familyMember.relation, t)})`
    : null;
  const entries = Object.entries(measurement.values).filter(([, v]) => v > 0);

  const addedBy = measurement.createdBy ? authorLabel(measurement.createdBy, t) : null;
  const updatedBy = measurement.updatedBy && measurement.updatedAt !== measurement.createdAt ? authorLabel(measurement.updatedBy, t) : null;

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-100">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <GarmentIcon garment={resolved} />
          <div>
            <div className="text-sm font-semibold text-slate-800">{garment}</div>
            {forLabel && <div className="text-xs text-slate-400">{forLabel}</div>}
          </div>
        </div>
        <button
          onClick={onEdit}
          className="p-1.5 rounded-lg hover:bg-slate-100 active:bg-slate-200 transition-colors"
          title={t.common.edit}
        >
          <Pencil size={14} className="text-slate-400" />
        </button>
      </div>

      {entries.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {entries.map(([key, val]) => (
            <span key={key} className="text-[10px] bg-slate-50 px-2 py-1 rounded-lg text-slate-600 border border-slate-100">
              {key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}: <b>{val}"</b>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-400">
        {addedBy && <span>{t.measureEntry.addedBy} {addedBy}</span>}
        {updatedBy && <span>{t.measureEntry.updatedBy} {updatedBy}</span>}
        {!addedBy && !updatedBy && (
          <span>{new Date(measurement.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        )}
      </div>
    </div>
  );
}

// --- Order Card ---
function OrderCard({ order, garments, customerName, customerPhone, tailor, t }: { order: Order; garments: ApiGarment[]; customerName: string; customerPhone: string; tailor: Tailor; t: Record<string, any> }) {
  const [expanded, setExpanded] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const resolved = resolveGarment(order.garmentType, garments);
  const garment = garmentDisplayName(order.garmentType, garments);
  const statusColor = STATUS_COLORS[order.status] || 'bg-slate-100 text-slate-500';
  const statusLabel = t.status[order.status] || order.status;
  const pending = order.totalAmount - order.paidAmount;
  const dueDate = new Date(order.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const forLabel = order.familyMember ? `${order.familyMember.name} (${relationLabel(order.familyMember.relation, t)})` : null;

  return (
    <button onClick={() => setExpanded(!expanded)} className="w-full bg-white rounded-2xl p-4 border border-slate-100 text-left active:bg-slate-50 transition-colors">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <GarmentIcon garment={resolved} />
          <div>
            <div className="text-sm font-semibold text-slate-800">{garment}</div>
            {forLabel && <div className="text-xs text-slate-400">{forLabel}</div>}
          </div>
        </div>
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusColor}`}>{statusLabel}</span>
      </div>
      <div className="flex items-center gap-4 text-xs text-slate-500">
        <span>{t.order.expectedReady}: {dueDate}</span>
        <span className="font-semibold">₹{order.totalAmount}</span>
        {pending > 0 && <span className="text-rose-500 font-semibold">{t.payment.pending}: ₹{pending}</span>}
        {pending <= 0 && <span className="text-emerald-600 font-semibold">{t.payment.paid}</span>}
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          {order.payments.length > 0 && (
            <div className="mb-3">
              <div className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                <IndianRupee size={12} /> {t.payment.history}
              </div>
              <div className="space-y-1.5">
                {order.payments.map(p => (
                  <div key={p.id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {new Date(p.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      {p.note && ` — ${p.note}`}
                    </span>
                    <span className="font-semibold text-emerald-600">₹{p.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {order.fabricPhotoUrl && (
            <div className="mb-3">
              <div className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                <Camera size={12} /> {t.order.fabricPhoto}
              </div>
              <img
                src={imageUrl(order.fabricPhotoUrl)!}
                alt={t.order.fabricPhoto}
                className="w-full rounded-xl object-cover max-h-48"
                onClick={e => e.stopPropagation()}
              />
            </div>
          )}
          {order.finishedPhotoUrl && (
            <div className="mb-3">
              <div className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                <Camera size={12} /> {t.order.finishedPhoto}
              </div>
              <img
                src={imageUrl(order.finishedPhotoUrl)!}
                alt={t.order.finishedPhoto}
                className="w-full rounded-xl object-cover max-h-48"
                onClick={e => e.stopPropagation()}
              />
            </div>
          )}
          <div
            role="button"
            onClick={e => { e.stopPropagation(); setShowReceipt(true); }}
            className="flex items-center justify-center gap-1.5 py-2 bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 active:bg-slate-200 transition-colors"
          >
            <Receipt size={14} />
            {t.order.receipt}
          </div>
        </div>
      )}

      {showReceipt && (
        <div onClick={e => e.stopPropagation()}>
          <OrderReceipt
            order={{ ...order, garmentName: garment }}
            customer={{ name: customerName, phone: customerPhone }}
            tailor={{ name: tailor.name, shopName: tailor.shopName }}
            familyMember={order.familyMember}
            onClose={() => setShowReceipt(false)}
          />
        </div>
      )}
    </button>
  );
}
