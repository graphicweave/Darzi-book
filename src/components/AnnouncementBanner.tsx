import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Megaphone, AlertTriangle, Sparkles } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

interface Announcement {
  id: number;
  title: string;
  message: string;
  type: string;
  startsAt: string;
  expiresAt: string | null;
}

const TYPE_STYLES: Record<string, { bg: string; text: string; icon: typeof Megaphone }> = {
  info: { bg: 'bg-blue-600', text: 'text-white', icon: Megaphone },
  warning: { bg: 'bg-amber-500', text: 'text-white', icon: AlertTriangle },
  promo: { bg: 'bg-gradient-to-r from-purple-600 to-pink-500', text: 'text-white', icon: Sparkles },
};

function getDismissed(): Set<number> {
  try {
    const raw = localStorage.getItem('darzibook-dismissed-announcements');
    if (raw) return new Set(JSON.parse(raw));
  } catch { /* empty */ }
  return new Set();
}

function saveDismissed(ids: Set<number>) {
  try {
    localStorage.setItem('darzibook-dismissed-announcements', JSON.stringify([...ids]));
  } catch { /* empty */ }
}

export default function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<Set<number>>(getDismissed);
  const [activeIndex, setActiveIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    fetch(`${API_URL}/api/public/announcements`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.announcements?.length) setAnnouncements(data.announcements);
      })
      .catch(() => {});
  }, []);

  const visible = announcements.filter(a => !dismissed.has(a.id));

  const rotateNext = useCallback(() => {
    setActiveIndex(prev => (prev + 1) % Math.max(visible.length, 1));
  }, [visible.length]);

  useEffect(() => {
    if (visible.length <= 1) return;
    timerRef.current = setInterval(rotateNext, 5000);
    return () => clearInterval(timerRef.current);
  }, [visible.length, rotateNext]);

  if (!visible.length) return null;

  const idx = activeIndex % visible.length;
  const current = visible[idx];
  const style = TYPE_STYLES[current.type] || TYPE_STYLES.info;
  const Icon = style.icon;

  function handleDismiss(id: number) {
    const next = new Set(dismissed);
    next.add(id);
    setDismissed(next);
    saveDismissed(next);
    setActiveIndex(0);
  }

  return (
    <div className={`${style.bg} ${style.text} px-4 py-2.5`}>
      <div className="max-w-4xl mx-auto flex items-center gap-3">
        <Icon size={16} className="flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="text-sm font-semibold">{current.title}</span>
          {current.message && (
            <span className="text-sm opacity-90 ml-1.5">{current.message}</span>
          )}
        </div>
        {visible.length > 1 && (
          <span className="text-xs opacity-70 flex-shrink-0">
            {idx + 1}/{visible.length}
          </span>
        )}
        <button
          onClick={() => handleDismiss(current.id)}
          className="flex-shrink-0 p-1 rounded-full hover:bg-white/20 transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
