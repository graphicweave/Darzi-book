import { useState, useEffect } from 'react';
import { RELATION_KEYS, RELATION_ICONS } from '../data/relations';
import { useI18n } from '../i18n/context';
import type { FamilyMember, Relation } from '../types';

interface Props {
  existing?: FamilyMember;
  onSave: (data: { name: string; relation: Relation; phone: string }) => void;
  onCancel: () => void;
}

export default function FamilyMemberForm({ existing, onSave, onCancel }: Props) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [relation, setRelation] = useState<Relation>('other');
  const [phone, setPhone] = useState('');
  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setRelation(existing.relation);
      setPhone(existing.phone);
    }
  }, [existing]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onSave({ name: name.trim(), relation, phone: phone.trim() });
  }

  return (
    <form onSubmit={handleSubmit} className="bg-slate-50 rounded-2xl p-4 space-y-4">
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.family.memberName} *</label>
        <input
          type="text"
          value={name}
          onChange={e => { setName(e.target.value); setNameError(false); }}
          placeholder={t.family.memberNamePlaceholder}
          autoFocus
          className={`w-full px-4 py-3 bg-white rounded-xl border text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400 ${nameError ? 'border-rose-400' : 'border-slate-200'}`}
        />
        {nameError && <p className="text-xs text-rose-600 mt-1">{t.family.nameRequired}</p>}
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">{t.family.relation}</label>
        <div className="flex flex-wrap gap-2">
          {RELATION_KEYS.map(r => (
            <button
              key={r}
              type="button"
              onClick={() => setRelation(r)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                relation === r
                  ? 'bg-primary-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 active:bg-slate-100'
              }`}
            >
              <span>{RELATION_ICONS[r]}</span>
              <span>{t.relation[r]}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.family.phone}</label>
        <input
          type="tel"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          placeholder={t.family.phonePlaceholder}
          className="w-full px-4 py-3 bg-white rounded-xl border border-slate-200 text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-slate-400"
        />
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-semibold text-sm active:bg-slate-100 transition-colors"
        >
          {t.common.cancel}
        </button>
        <button
          type="submit"
          className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors"
        >
          {existing ? t.common.save : t.common.add}
        </button>
      </div>
    </form>
  );
}
