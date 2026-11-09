const shimmer = 'animate-pulse bg-slate-200 rounded-lg';

function Bar({ className = '' }: { className?: string }) {
  return <div className={`${shimmer} ${className}`} />;
}

export function ListLoader({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
          <div className={`${shimmer} w-11 h-11 rounded-full !rounded-full`} />
          <div className="flex-1 space-y-2">
            <Bar className="h-3.5 w-2/3" />
            <Bar className="h-2.5 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatsLoader({ count = 4 }: { count?: number }) {
  return (
    <div className={`grid grid-cols-2 md:grid-cols-${count} gap-3 md:gap-4`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-slate-50 rounded-2xl p-4 space-y-2">
          <div className={`${shimmer} w-8 h-8 !rounded-lg`} />
          <Bar className="h-6 w-1/2" />
          <Bar className="h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function DetailLoader() {
  return (
    <div className="px-4 md:px-0 py-4 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-4">
        <div className={`${shimmer} w-14 h-14 !rounded-full`} />
        <div className="flex-1 space-y-2">
          <Bar className="h-4 w-1/2" />
          <Bar className="h-3 w-1/3" />
        </div>
      </div>
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
            <div className={`${shimmer} w-10 h-10 !rounded-xl`} />
            <div className="flex-1 space-y-2">
              <Bar className="h-3.5 w-3/5" />
              <Bar className="h-2.5 w-2/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardLoader({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
          <div className={`${shimmer} w-10 h-10 !rounded-xl`} />
          <div className="flex-1 space-y-2">
            <Bar className="h-3.5 w-3/4" />
            <Bar className="h-2.5 w-1/2" />
          </div>
          <Bar className="h-8 w-16 !rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default function PageLoader() {
  return (
    <div className="px-4 md:px-0 py-6 space-y-4">
      <StatsLoader count={2} />
      <ListLoader count={3} />
    </div>
  );
}
