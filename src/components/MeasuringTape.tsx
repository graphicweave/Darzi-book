export default function MeasuringTape({ className = '' }: { className?: string }) {
  return (
    <div className={`absolute top-0 left-0 right-0 overflow-hidden pointer-events-none select-none ${className}`} aria-hidden>
      <svg
        viewBox="0 0 400 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto opacity-[0.12]"
        preserveAspectRatio="xMidYMin slice"
      >
        <path
          d="M-20 80 Q 60 10, 140 30 T 300 20 T 440 60"
          stroke="#059669"
          strokeWidth="38"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M-20 80 Q 60 10, 140 30 T 300 20 T 440 60"
          stroke="#d1fae5"
          strokeWidth="34"
          strokeLinecap="round"
          fill="none"
        />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => {
          const t = i / 9;
          const x = -20 + t * 460;
          const y = 80 - Math.sin(t * Math.PI * 1.3) * 55 + Math.cos(t * Math.PI * 0.7) * 15;
          return (
            <g key={i}>
              <line
                x1={x}
                y1={y - 14}
                x2={x}
                y2={y + 14}
                stroke="#059669"
                strokeWidth="1.5"
                opacity="0.5"
              />
              <text
                x={x}
                y={y - 18}
                textAnchor="middle"
                fontSize="10"
                fill="#059669"
                opacity="0.5"
                fontFamily="system-ui"
              >
                {i + 1}
              </text>
              {i < 9 && [1, 2, 3].map(j => {
                const st = (i + j * 0.25) / 9;
                const sx = -20 + st * 460;
                const sy = 80 - Math.sin(st * Math.PI * 1.3) * 55 + Math.cos(st * Math.PI * 0.7) * 15;
                return (
                  <line
                    key={j}
                    x1={sx}
                    y1={sy - 7}
                    x2={sx}
                    y2={sy + 7}
                    stroke="#059669"
                    strokeWidth="0.8"
                    opacity="0.3"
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
