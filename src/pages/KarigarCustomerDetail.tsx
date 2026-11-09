import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Phone, Users, Plus, Ruler, Edit3, Loader2, X, ChevronDown, ChevronUp, User,
} from 'lucide-react';
import {
  useKarigarCustomerDetail, useKarigarGarments,
  karigarAddFamily, karigarUpdateFamily, karigarAddMeasurement, karigarUpdateMeasurement,
} from '../hooks/useDB';
import { GARMENTS } from '../data/garments';
import { GarmentPicker, resolveGarment, GarmentIcon, FreeMeasurementFields } from './MeasurementForm';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const RELATIONS = ['self', 'wife', 'husband', 'son', 'daughter', 'father', 'mother', 'brother', 'sister', 'other'] as const;

export default function KarigarCustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { toast } = useToast();
  const { data: customer, loading } = useKarigarCustomerDetail(id ? Number(id) : undefined);
  const apiGarments = useKarigarGarments();
  const [showAddFamily, setShowAddFamily] = useState(false);
  const [editingFamily, setEditingFamily] = useState<any>(null);
  const [showAddMeasurement, setShowAddMeasurement] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState<any>(null);
  const [expandedMeasurement, setExpandedMeasurement] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary-400" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="px-4 pt-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-primary-600 font-semibold mb-4">
          <ArrowLeft size={16} /> {t.common.back}
        </button>
        <p className="text-sm text-slate-500">Customer not found</p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-8 md:px-0 md:pt-6">
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-primary-600 font-semibold mb-4">
        <ArrowLeft size={16} /> {t.common.back}
      </button>

      {/* Customer header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <User size={20} className="text-primary-600" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-800 truncate">{customer.name}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <Phone size={12} className="text-slate-400" />
              <a href={`tel:${customer.phone}`} className="text-xs text-primary-600">{customer.phone}</a>
            </div>
          </div>
        </div>
      </div>

      {/* Family members */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-slate-500" />
            <span className="text-sm font-bold text-slate-800">{t.studio.familyMembers}</span>
          </div>
          <button
            onClick={() => setShowAddFamily(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-primary-50 text-primary-600 text-xs font-semibold rounded-lg active:bg-primary-100"
          >
            <Plus size={12} /> {t.studio.addFamilyMember}
          </button>
        </div>

        {(!customer.familyMembers || customer.familyMembers.length === 0) ? (
          <p className="text-xs text-slate-400 py-4 text-center">{t.studio.noFamilyMembers}</p>
        ) : (
          <div className="space-y-2">
            {customer.familyMembers.map((fm: any) => (
              <div key={fm.id} className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-xl">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-700 truncate">{fm.name}</p>
                  <p className="text-xs text-slate-400">
                    {t.relation[fm.relation as keyof typeof t.relation] || fm.relation}
                    {fm.phone && ` · ${fm.phone}`}
                  </p>
                  {fm.addedBy && (
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {t.studio.addedBy.replace('{name}', fm.addedBy.name)} ({fm.addedByRole === 'KARIGAR' ? t.studio.karigar : t.studio.owner})
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setEditingFamily(fm)}
                  className="p-2 text-slate-400 active:text-primary-600 rounded-lg flex-shrink-0"
                >
                  <Edit3 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Measurements */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Ruler size={16} className="text-slate-500" />
            <span className="text-sm font-bold text-slate-800">{t.studio.measurements}</span>
          </div>
          <button
            onClick={() => setShowAddMeasurement(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-primary-50 text-primary-600 text-xs font-semibold rounded-lg active:bg-primary-100"
          >
            <Plus size={12} /> {t.studio.addMeasurement}
          </button>
        </div>

        {(!customer.measurements || customer.measurements.length === 0) ? (
          <p className="text-xs text-slate-400 py-4 text-center">{t.studio.noMeasurementsYet}</p>
        ) : (
          <div className="space-y-2">
            {customer.measurements.map((m: any) => {
              const expanded = expandedMeasurement === m.id;
              return (
                <div key={m.id} className="bg-slate-50 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpandedMeasurement(expanded ? null : m.id)}
                    className="w-full flex items-center justify-between py-3 px-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-700">
                        {GARMENTS[m.garmentType as keyof typeof GARMENTS]?.icon || '📏'} {m.garmentType}
                      </p>
                      <p className="text-xs text-slate-400">
                        {m.familyMember ? `${m.familyMember.name} (${m.familyMember.relation})` : t.measurement.self}
                        {' · '}{formatDate(m.updatedAt)}
                      </p>
                      {m.createdBy && (
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {m.updatedBy
                            ? t.studio.updatedBy.replace('{name}', m.updatedBy.name) + ` (${m.updatedByRole === 'KARIGAR' ? t.studio.karigar : t.studio.owner})`
                            : t.studio.addedBy.replace('{name}', m.createdBy.name) + ` (${m.createdByRole === 'KARIGAR' ? t.studio.karigar : t.studio.owner})`
                          }
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); setEditingMeasurement(m); }}
                        className="p-1.5 text-slate-400 active:text-primary-600"
                      >
                        <Edit3 size={14} />
                      </button>
                      {expanded ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
                    </div>
                  </button>
                  {expanded && (
                    <div className="px-3 pb-3">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                        {Object.entries(m.values as Record<string, number>).map(([k, v]) => (
                          <div key={k} className="flex justify-between py-1 border-b border-white">
                            <span className="text-xs text-slate-500 capitalize">{k.replace(/_/g, ' ')}</span>
                            <span className="text-xs font-semibold text-slate-700">{v}"</span>
                          </div>
                        ))}
                      </div>
                      {m.notes && <p className="text-xs text-slate-400 mt-2 italic">{m.notes}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Family Modal */}
      {(showAddFamily || editingFamily) && (
        <FamilyModal
          t={t}
          toast={toast}
          customerId={customer.id}
          existing={editingFamily}
          onClose={() => { setShowAddFamily(false); setEditingFamily(null); }}
        />
      )}

      {/* Add/Edit Measurement Modal */}
      {(showAddMeasurement || editingMeasurement) && (
        <MeasurementModal
          t={t}
          toast={toast}
          customerId={customer.id}
          familyMembers={customer.familyMembers ?? []}
          apiGarments={apiGarments}
          existing={editingMeasurement}
          onClose={() => { setShowAddMeasurement(false); setEditingMeasurement(null); }}
        />
      )}
    </div>
  );
}

function FamilyModal({ t, toast, customerId, existing, onClose }: {
  t: any; toast: (m: string) => void; customerId: number; existing: any; onClose: () => void;
}) {
  const isEdit = !!existing;
  const [name, setName] = useState(existing?.name ?? '');
  const [relation, setRelation] = useState(existing?.relation ?? 'self');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      if (isEdit) {
        await karigarUpdateFamily(existing.id, { name: name.trim(), relation, phone });
        toast(t.studio.familyUpdated);
      } else {
        await karigarAddFamily(customerId, { name: name.trim(), relation, phone });
        toast(t.studio.familyAdded);
      }
      onClose();
    } catch { /* */ }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-5 pb-8" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-slate-800">
            {isEdit ? t.studio.editFamilyMember : t.studio.addFamilyMember}
          </h3>
          <button onClick={onClose} className="p-1 text-slate-400 active:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.family.memberName}</label>
            <input
              type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder={t.family.memberNamePlaceholder}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.family.relation}</label>
            <select
              value={relation} onChange={e => setRelation(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {RELATIONS.map(r => (
                <option key={r} value={r}>{t.relation[r]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.family.phone}</label>
            <input
              type="tel" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={t.family.phonePlaceholder}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              inputMode="numeric"
            />
          </div>
          <button
            type="submit" disabled={!name.trim() || saving}
            className="w-full py-3 bg-primary-600 text-white text-sm font-bold rounded-xl disabled:opacity-50 active:bg-primary-700 transition-colors flex items-center justify-center gap-2"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {isEdit ? t.common.save : t.studio.addFamilyMember}
          </button>
        </form>
      </div>
    </div>
  );
}

function MeasurementModal({ t, toast, customerId, familyMembers, apiGarments, existing, onClose }: {
  t: any; toast: (m: string) => void; customerId: number; familyMembers: any[]; apiGarments: any[]; existing: any; onClose: () => void;
}) {
  const isEdit = !!existing;
  const [garmentType, setGarmentType] = useState(existing?.garmentType ?? '');
  const [familyMemberId, setFamilyMemberId] = useState<number | null>(existing?.familyMemberId ?? (familyMembers.length > 0 ? familyMembers[0].id : null));
  const [values, setValues] = useState<Record<string, string>>(() => {
    if (!existing?.values) return {};
    const strVals: Record<string, string> = {};
    for (const [k, v] of Object.entries(existing.values)) strVals[k] = String(v);
    return strVals;
  });
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const selectedGarment = garmentType ? resolveGarment(garmentType, apiGarments) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!garmentType || saving) return;
    setSaving(true);
    const numValues: Record<string, number> = {};
    for (const [k, v] of Object.entries(values)) {
      const n = parseFloat(v);
      if (!isNaN(n) && n > 0) numValues[k] = n;
    }
    try {
      if (isEdit) {
        await karigarUpdateMeasurement(existing.id, {
          garmentType, familyMemberId, values: numValues, notes,
        });
      } else {
        await karigarAddMeasurement({
          customerId, familyMemberId, garmentType, values: numValues, notes,
        });
      }
      toast(t.studio.measurementSaved);
      onClose();
    } catch { /* */ }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-5 pb-8 max-h-[85vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-slate-800">
            {isEdit ? t.studio.editMeasurement : t.studio.addMeasurement}
          </h3>
          <button onClick={onClose} className="p-1 text-slate-400 active:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Garment type picker */}
          {!isEdit ? (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">{t.measurement.selectGarment}</label>
              <GarmentPicker
                garments={apiGarments}
                selected={garmentType}
                onSelect={(type) => { setGarmentType(type); setValues({}); }}
                t={t}
              />
            </div>
          ) : selectedGarment && (
            <div className="flex items-center gap-2">
              <GarmentIcon garment={selectedGarment} size="text-xl" />
              <span className="text-sm font-bold text-slate-800">{selectedGarment.name}</span>
            </div>
          )}

          {/* Family member */}
          {familyMembers.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t.family.whoIsThisFor}</label>
              <select
                value={familyMemberId ?? ''} onChange={e => setFamilyMemberId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {familyMembers.map((fm: any) => (
                  <option key={fm.id} value={fm.id}>{fm.name} ({t.relation[fm.relation as keyof typeof t.relation] || fm.relation})</option>
                ))}
              </select>
            </div>
          )}

          {/* Measurement fields with voice input */}
          {selectedGarment && garmentType && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <GarmentIcon garment={selectedGarment} size="text-xl" />
                <h3 className="text-sm font-bold text-slate-800">{selectedGarment.name} {t.measurement.title}</h3>
                <span className="text-xs text-slate-400">{t.measurement.inInches}</span>
              </div>
              <FreeMeasurementFields values={values} onChange={setValues} />
            </div>
          )}

          {/* Notes */}
          {garmentType && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t.measurement.measurementNotes}</label>
              <textarea
                value={notes} onChange={e => setNotes(e.target.value)}
                placeholder={t.measurement.notesPlaceholder}
                rows={2}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              />
            </div>
          )}

          <button
            type="submit" disabled={!garmentType || saving}
            className="w-full py-3 bg-primary-600 text-white text-sm font-bold rounded-xl disabled:opacity-50 active:bg-primary-700 transition-colors flex items-center justify-center gap-2"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {t.measurement.saveMeasurement}
          </button>
        </form>
      </div>
    </div>
  );
}
