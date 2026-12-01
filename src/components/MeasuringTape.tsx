export default function MeasuringTape({ className = '' }: { className?: string }) {
  return (
    <div className={`absolute top-0 left-0 right-0 overflow-hidden pointer-events-none select-none ${className}`} aria-hidden>
      <svg
        viewBox="0 0 400 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        preserveAspectRatio="xMidYMin slice"
      >
        {/* Tape body — enters from upper-left, arcs to center */}
        <path
          d="M-30 90 Q 40 -10, 160 20 Q 240 40, 300 50"
          stroke="#a3c9a8"
          strokeWidth="40"
          strokeLinecap="round"
          fill="none"
          opacity="0.35"
        />
        <path
          d="M-30 90 Q 40 -10, 160 20 Q 240 40, 300 50"
          stroke="#c8e6c0"
          strokeWidth="36"
          strokeLinecap="round"
          fill="none"
          opacity="0.5"
        />
        {/* Tick marks along the curve */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => {
          const t = i / 8;
          const x = -30 + t * 330;
          const y = 90 + (-100 * t + 40 * t * t) + Math.sin(t * Math.PI) * -30;
          return (
            <g key={i}>
              <line
                x1={x}
                y1={y - 14}
                x2={x}
                y2={y + 14}
                stroke="#5a8a5e"
                strokeWidth="1.2"
                opacity="0.4"
              />
              <text
                x={x}
                y={y - 17}
                textAnchor="middle"
                fontSize="9"
                fill="#5a8a5e"
                opacity="0.4"
                fontFamily="system-ui"
              >
                {i + 1}
              </text>
              {i < 8 && [1, 2, 3].map(j => {
                const st = (i + j * 0.25) / 8;
                const sx = -30 + st * 330;
                const sy = 90 + (-100 * st + 40 * st * st) + Math.sin(st * Math.PI) * -30;
                return (
                  <line
                    key={j}
                    x1={sx}
                    y1={sy - 7}
                    x2={sx}
                    y2={sy + 7}
                    stroke="#5a8a5e"
                    strokeWidth="0.7"
                    opacity="0.25"
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
