import { CircleCheck } from 'lucide-react';
import { getStatusStyle } from '../data/garments';
import { useI18n } from '../i18n/context';

export default function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const style = getStatusStyle(status);
  const label = t.status[status as keyof typeof t.status] ?? status;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${style.color} ${style.bg}`}>
      {status === 'delivered' && <CircleCheck size={13} />}
      {label}
    </span>
  );
}
