import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { Check, X, AlertCircle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
  exiting?: boolean;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const ICONS = {
  success: Check,
  error: AlertCircle,
  info: Info,
};

const STYLES = {
  success: {
    bg: 'bg-emerald-600',
    icon: 'bg-emerald-500',
  },
  error: {
    bg: 'bg-red-600',
    icon: 'bg-red-500',
  },
  info: {
    bg: 'bg-blue-600',
    icon: 'bg-blue-500',
  },
};

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const Icon = ICONS[toast.type];
  const style = STYLES[toast.type];
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (progressRef.current) {
      requestAnimationFrame(() => {
        if (progressRef.current) progressRef.current.style.width = '0%';
      });
    }
  }, []);

  return (
    <div
      className={`${style.bg} text-white rounded-2xl shadow-lg shadow-black/15 flex items-center gap-3 px-4 py-3.5 min-w-[280px] max-w-[calc(100vw-2rem)] relative overflow-hidden ${
        toast.exiting ? 'animate-toast-out' : 'animate-toast-in'
      }`}
    >
      <div className={`${style.icon} w-8 h-8 rounded-xl flex items-center justify-center shrink-0`}>
        <Icon size={18} strokeWidth={2.5} />
      </div>
      <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 p-1.5 rounded-xl hover:bg-white/20 active:bg-white/30 transition-colors -mr-1"
      >
        <X size={16} />
      </button>
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/20">
        <div
          ref={progressRef}
          className="h-full bg-white/50 transition-[width] ease-linear"
          style={{ width: '100%', transitionDuration: '3000ms' }}
        />
      </div>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);

    setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 250);
  }, []);

  const toast = useCallback((message: string, type: ToastType = 'success') => {
    const id = nextId.current++;
    setToasts(prev => [...prev.slice(-4), { id, message, type }]);

    const timer = setTimeout(() => dismiss(id), 3000);
    timers.current.set(id, timer);
  }, [dismiss]);

  useEffect(() => {
    return () => {
      timers.current.forEach(t => clearTimeout(t));
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
