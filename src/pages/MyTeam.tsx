import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Phone, Trash2, ClipboardList, Loader2, Users, X, Eye, EyeOff, Lock, ChevronRight } from 'lucide-react';
import { useStudioMembers, addKarigar, removeKarigar, type StudioMember } from '../hooks/useDB';
import { useI18n } from '../i18n/context';
import MeasuringTape from '../components/MeasuringTape';

export default function MyTeam() {
  const navigate = useNavigate();
  const { data: members, loading } = useStudioMembers();
  const { t } = useI18n();
  const [showAdd, setShowAdd] = useState(false);
  const [removing, setRemoving] = useState<StudioMember | null>(null);

  if (loading) {
    return (
      <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 md:px-0 md:pt-8">
      <div className="relative md:hidden -mx-4 -mt-6 mb-0">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50 via-primary-50/60 to-white pointer-events-none" />
        <MeasuringTape />
      </div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{t.studio.myTeam}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{t.studio.myTeamDesc}</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 px-3 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl active:bg-primary-700 md:hover:bg-primary-700 transition-colors"
        >
          <UserPlus size={16} />
          {t.studio.addKarigar}
        </button>
      </div>

      {/* Members list */}
      {(!members || members.length === 0) ? (
        <EmptyState t={t} onAdd={() => setShowAdd(true)} />
      ) : (
        <div className="space-y-3">
          {(members ?? []).map(m => (
            <MemberCard key={m.userId} member={m} t={t} onRemove={() => setRemoving(m)} onTap={() => navigate(`/team/${m.userId}`)} />
          ))}
        </div>
      )}

      {/* Add karigar modal */}
      {showAdd && <AddKarigarModal t={t} onClose={() => setShowAdd(false)} />}

      {/* Remove confirmation */}
      {removing && (
        <RemoveConfirm
          member={removing}
          t={t}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  );
}

function EmptyState({ t, onAdd }: { t: any; onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-violet-50 rounded-2xl flex items-center justify-center mb-4">
        <Users size={32} className="text-violet-400" />
      </div>
      <p className="text-sm font-semibold text-slate-600 mb-1">{t.studio.noKarigars}</p>
      <p className="text-xs text-slate-400 mb-6 max-w-[240px]">{t.studio.noKarigarsDesc}</p>
      <button
        onClick={onAdd}
        className="flex items-center gap-1.5 px-4 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl active:bg-primary-700 transition-colors"
      >
        <UserPlus size={16} />
        {t.studio.addKarigar}
      </button>
    </div>
  );
}

function MemberCard({ member, t, onRemove, onTap }: { member: StudioMember; t: any; onRemove: () => void; onTap: () => void }) {
  const [showPin, setShowPin] = useState(false);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 active:bg-slate-50 transition-colors cursor-pointer" onClick={onTap}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-bold text-violet-600">
              {member.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{member.name}</p>
            <div className="flex items-center gap-3 mt-0.5">
              <div className="flex items-center gap-1">
                <Phone size={12} className="text-slate-400" />
                <span className="text-xs text-slate-500">{member.phone}</span>
              </div>
              {member.pin && (
                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                  <Lock size={12} className="text-slate-400" />
                  <span className="text-xs text-slate-500 font-mono">
                    {showPin ? member.pin : '••••'}
                  </span>
                  <button
                    onClick={() => setShowPin(!showPin)}
                    className="text-slate-400 active:text-slate-600 ml-0.5"
                  >
                    {showPin ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={e => { e.stopPropagation(); onRemove(); }}
            className="p-2 text-slate-400 active:text-red-500 md:hover:text-red-500 transition-colors rounded-lg"
            aria-label={t.studio.removeKarigar}
          >
            <Trash2 size={16} />
          </button>
          <ChevronRight size={16} className="text-slate-300" />
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-3 mt-3 pt-3 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <ClipboardList size={14} className="text-blue-500" />
          <span className="text-xs text-slate-500">
            {t.studio.totalOrders}: <span className="font-semibold text-slate-700">{member.totalOrders}</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <ClipboardList size={14} className="text-amber-500" />
          <span className="text-xs text-slate-500">
            {t.studio.activeOrders}: <span className="font-semibold text-slate-700">{member.activeOrders}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function AddKarigarModal({ t, onClose }: { t: any; onClose: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const valid = name.trim().length >= 2 && /^\d{10}$/.test(phone) && /^\d{4}$/.test(pin);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setError('');
    try {
      await addKarigar({ name: name.trim(), phone, pin });
      onClose();
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.includes('already in your team') || msg.includes('already a member')) {
        setError(t.studio.alreadyInTeam);
      } else if (msg.includes('another studio')) {
        setError(t.studio.alreadyInOtherStudio);
      } else {
        setError(msg || 'Failed to add karigar');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 overflow-y-auto" onClick={onClose}>
      <div className="min-h-full flex items-start md:items-center justify-center px-0 md:px-4 pt-12 md:pt-0 pb-4">
        <div
          className="bg-white w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-5 pb-8"
          onClick={e => e.stopPropagation()}
        >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-slate-800">{t.studio.addKarigar}</h3>
          <button onClick={onClose} className="p-1 text-slate-400 active:text-slate-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.studio.karigarName}</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={t.studio.karigarNamePlaceholder}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.studio.karigarPhone}</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={t.studio.karigarPhonePlaceholder}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              inputMode="numeric"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.studio.karigarPin}</label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder={t.studio.karigarPinPlaceholder}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent pr-10"
                inputMode="numeric"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{t.studio.karigarPinHint}</p>
          </div>

          {error && (
            <p className="text-xs text-red-500 font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={!valid || saving}
            className="w-full py-3 bg-primary-600 text-white text-sm font-bold rounded-xl disabled:opacity-50 active:bg-primary-700 md:hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {t.studio.addKarigar}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}

function RemoveConfirm({ member, t, onClose }: { member: StudioMember; t: any; onClose: () => void }) {
  const [removing, setRemoving] = useState(false);

  async function handleRemove() {
    setRemoving(true);
    try {
      await removeKarigar(member.userId);
      onClose();
    } catch {
      setRemoving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6" onClick={onClose}>
      <div className="bg-white rounded-2xl p-5 max-w-sm w-full" onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-bold text-slate-800 mb-2">{t.studio.removeKarigarTitle}</h3>
        <p className="text-sm text-slate-500 mb-5">
          {t.studio.removeKarigarMessage.replace('{name}', member.name)}
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 active:bg-slate-50"
          >
            {t.common.cancel}
          </button>
          <button
            onClick={handleRemove}
            disabled={removing}
            className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold active:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {removing && <Loader2 size={14} className="animate-spin" />}
            {t.studio.removeKarigarConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}
