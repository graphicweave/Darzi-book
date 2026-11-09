import type { FamilyMember } from '../types';
import { RELATION_ICONS } from '../data/relations';
import { useI18n } from '../i18n/context';

interface Props {
  customerName: string;
  familyMembers: FamilyMember[];
  selectedId: number | null;
  onChange: (familyMemberId: number | null) => void;
}

export default function PersonPicker({ customerName, familyMembers, selectedId, onChange }: Props) {
  const { t } = useI18n();

  if (familyMembers.length === 0) return null;

  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">{t.family.whoIsThisFor}</label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
            selectedId === null
              ? 'bg-primary-600 text-white'
              : 'bg-slate-100 text-slate-600 active:bg-slate-200'
          }`}
        >
          <span>👤</span>
          <span>{customerName} ({t.common.self})</span>
        </button>
        {familyMembers.map(fm => (
          <button
            key={fm.id}
            type="button"
            onClick={() => onChange(fm.id!)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              selectedId === fm.id
                ? 'bg-primary-600 text-white'
                : 'bg-slate-100 text-slate-600 active:bg-slate-200'
            }`}
          >
            <span>{RELATION_ICONS[fm.relation]}</span>
            <span>{fm.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
