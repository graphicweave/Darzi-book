function safeDate(d: string | Date | null | undefined): Date | null {
  if (!d) return null;
  if (d instanceof Date) return isNaN(d.getTime()) ? null : d;
  const s = String(d);
  // Date-only strings (YYYY-MM-DD) → parse as local midnight
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(d: string | Date | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  const date = safeDate(d);
  if (!date) return '—';
  return date.toLocaleDateString('en-IN', opts ?? { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateShort(d: string | Date | null | undefined): string {
  return formatDate(d, { day: 'numeric', month: 'short' });
}

export function formatDateLong(d: string | Date | null | undefined): string {
  return formatDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}
