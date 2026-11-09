import { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PillOption<K extends string | number> {
  key: K;
  label: string;
}

interface Props<K extends string | number> {
  options: PillOption<K>[];
  value: K;
  onChange: (key: K) => void;
  activeClass?: string;
}

export default function ScrollPills<K extends string | number>({ options, value, onChange, activeClass = 'bg-primary-600 text-white' }: Props<K>) {
  const ref = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const check = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 2);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', check); ro.disconnect(); };
  }, [check, options.length]);

  function scroll(dir: 'left' | 'right') {
    ref.current?.scrollBy({ left: dir === 'left' ? -120 : 120, behavior: 'smooth' });
  }

  return (
    <div className="relative flex items-center flex-1 min-w-0">
      {canLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 z-10 w-7 h-7 flex items-center justify-center bg-white/90 rounded-full shadow-sm border border-slate-200 active:bg-slate-100 transition-colors -ml-1"
        >
          <ChevronLeft size={14} className="text-slate-600" />
        </button>
      )}

      <div ref={ref} className="flex gap-1.5 overflow-x-auto no-scrollbar px-0.5">
        {options.map(o => (
          <button
            key={o.key}
            onClick={() => onChange(o.key)}
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              value === o.key ? activeClass : 'bg-slate-100 text-slate-600 active:bg-slate-200'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {canRight && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 z-10 w-7 h-7 flex items-center justify-center bg-white/90 rounded-full shadow-sm border border-slate-200 active:bg-slate-100 transition-colors -mr-1"
        >
          <ChevronRight size={14} className="text-slate-600" />
        </button>
      )}
    </div>
  );
}
