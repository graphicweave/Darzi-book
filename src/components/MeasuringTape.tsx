export default function MeasuringTape({ className = '' }: { className?: string }) {
  const P = [
    { x: -10, y: 75 },
    { x: 70, y: -5 },
    { x: 190, y: 18 },
    { x: 320, y: 42 },
  ];

  function at(t: number) {
    const m = 1 - t;
    return {
      x: m * m * m * P[0].x + 3 * m * m * t * P[1].x + 3 * m * t * t * P[2].x + t * t * t * P[3].x,
      y: m * m * m * P[0].y + 3 * m * m * t * P[1].y + 3 * m * t * t * P[2].y + t * t * t * P[3].y,
    };
  }

  function norm(t: number) {
    const m = 1 - t;
    const dx = 3 * m * m * (P[1].x - P[0].x) + 6 * m * t * (P[2].x - P[1].x) + 3 * t * t * (P[3].x - P[2].x);
    const dy = 3 * m * m * (P[1].y - P[0].y) + 6 * m * t * (P[2].y - P[1].y) + 3 * t * t * (P[3].y - P[2].y);
    const len = Math.sqrt(dx * dx + dy * dy);
    return { nx: -dy / len, ny: dx / len };
  }

  const hw = 18;
  const d = `M${P[0].x} ${P[0].y} C ${P[1].x} ${P[1].y}, ${P[2].x} ${P[2].y}, ${P[3].x} ${P[3].y}`;

  const steps = 60;
  const topPts: string[] = [];
  const botPts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = at(t);
    const n = norm(t);
    topPts.push(`${p.x + n.nx * hw},${p.y + n.ny * hw}`);
    botPts.push(`${p.x - n.nx * hw},${p.y - n.ny * hw}`);
  }
  const tapeShape = `M${topPts.join(' L')} L${botPts.reverse().join(' L')} Z`;

  const marks: Array<{ key: string; el: React.ReactNode }> = [];
  for (let cm = 1; cm <= 8; cm++) {
    const t = 0.06 + (cm / 9.5) * 0.88;
    const p = at(t);
    const n = norm(t);
    marks.push({
      key: `m${cm}`,
      el: (
        <line
          x1={p.x + n.nx * (hw - 2)} y1={p.y + n.ny * (hw - 2)}
          x2={p.x - n.nx * (hw - 2)} y2={p.y - n.ny * (hw - 2)}
          stroke="#5c7a3e" strokeWidth="0.8" opacity="0.55"
        />
      ),
    });
    marks.push({
      key: `n${cm}`,
      el: (
        <text
          x={p.x + n.nx * (hw + 7)} y={p.y + n.ny * (hw + 7)}
          textAnchor="middle" dominantBaseline="central"
          fontSize="7" fill="#5c7a3e" opacity="0.5" fontFamily="system-ui"
        >{cm}</text>
      ),
    });
    if (cm < 8) {
      for (let sub = 1; sub <= 4; sub++) {
        const st = 0.06 + ((cm + sub * 0.2) / 9.5) * 0.88;
        const sp = at(st);
        const sn = norm(st);
        const h = sub === 2 ? (hw * 0.55) : (hw * 0.35);
        marks.push({
          key: `s${cm}_${sub}`,
          el: (
            <line
              x1={sp.x + sn.nx * h} y1={sp.y + sn.ny * h}
              x2={sp.x - sn.nx * h} y2={sp.y - sn.ny * h}
              stroke="#5c7a3e" strokeWidth="0.5" opacity="0.3"
            />
          ),
        });
      }
    }
  }

  return (
    <div className={`absolute top-0 left-0 right-0 overflow-hidden pointer-events-none select-none ${className}`} aria-hidden>
      <svg
        viewBox="0 0 400 130"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          <linearGradient id="tapeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c8d6a0" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#d5e0b4" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#c2d09a" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path d={tapeShape} fill="url(#tapeGrad)" />
        <path d={d} stroke="#a8b894" strokeWidth={hw * 2 + 1} fill="none" opacity="0.12" />
        <path d={d} stroke="#b8c8a2" strokeWidth="0.8" fill="none" opacity="0.3"
          strokeDasharray="none" transform={`translate(0,0)`}
        />
        {/* Top edge line */}
        <polyline points={topPts.join(' ')} stroke="#8a9e72" strokeWidth="0.6" fill="none" opacity="0.35" />
        {/* Bottom edge line */}
        <polyline points={botPts.reverse().join(' ')} stroke="#8a9e72" strokeWidth="0.6" fill="none" opacity="0.35" />
        {marks.map(m => <g key={m.key}>{m.el}</g>)}
      </svg>
    </div>
  );
}
