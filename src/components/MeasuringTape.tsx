export default function MeasuringTape({ className = '' }: { className?: string }) {
  const tapeW = 32;
  const tapeY = 55;
  const angle = -16;
  const marks = Array.from({ length: 9 }, (_, i) => i + 1);
  const spacing = 42;
  const startX = -10;

  return (
    <div
      className={`absolute top-0 left-0 right-0 overflow-hidden pointer-events-none select-none ${className}`}
      style={{ height: 140 }}
      aria-hidden
    >
      <svg
        viewBox="0 0 400 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        preserveAspectRatio="xMinYMin slice"
      >
        <g transform={`rotate(${angle}, 0, ${tapeY + tapeW / 2})`}>
          {/* Tape body */}
          <rect
            x={startX - 20}
            y={tapeY}
            width={spacing * 10 + 40}
            height={tapeW}
            fill="#c8d49e"
            opacity="0.55"
          />
          {/* Slight inner highlight for depth */}
          <rect
            x={startX - 20}
            y={tapeY + 2}
            width={spacing * 10 + 40}
            height={tapeW - 4}
            fill="#d2dda8"
            opacity="0.35"
          />
          {/* Top edge */}
          <line
            x1={startX - 20} y1={tapeY}
            x2={startX + spacing * 10 + 20} y2={tapeY}
            stroke="#98a878" strokeWidth="0.8" opacity="0.5"
          />
          {/* Bottom edge */}
          <line
            x1={startX - 20} y1={tapeY + tapeW}
            x2={startX + spacing * 10 + 20} y2={tapeY + tapeW}
            stroke="#98a878" strokeWidth="0.8" opacity="0.5"
          />
          {/* Measurement marks */}
          {marks.map(n => {
            const x = startX + n * spacing;
            return (
              <g key={n}>
                {/* Major tick — full height */}
                <line
                  x1={x} y1={tapeY + 1}
                  x2={x} y2={tapeY + tapeW - 1}
                  stroke="#5e7845" strokeWidth="0.7" opacity="0.55"
                />
                {/* Number centered between this tick and the next */}
                <text
                  x={x + spacing / 2}
                  y={tapeY + tapeW / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="10"
                  fill="#4a6435"
                  opacity="0.5"
                  fontFamily="system-ui, sans-serif"
                  fontWeight="500"
                >
                  {n}
                </text>
                {/* Minor ticks — half height */}
                {[1, 2, 3].map(j => {
                  const sx = x + (j * spacing) / 4;
                  const h = j === 2 ? tapeW * 0.5 : tapeW * 0.3;
                  const offset = (tapeW - h) / 2;
                  return (
                    <line
                      key={j}
                      x1={sx} y1={tapeY + offset}
                      x2={sx} y2={tapeY + tapeW - offset}
                      stroke="#5e7845" strokeWidth="0.4" opacity="0.35"
                    />
                  );
                })}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
