export default function MeasuringTape({ className = '' }: { className?: string }) {
  return (
    <div
      className={`absolute top-0 left-0 overflow-hidden pointer-events-none select-none ${className}`}
      style={{ width: '65%', maxWidth: 320 }}
      aria-hidden
    >
      <img
        src="/tape.svg"
        alt=""
        className="w-full h-auto opacity-60"
        draggable={false}
      />
    </div>
  );
}
