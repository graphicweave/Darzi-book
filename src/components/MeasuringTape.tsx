export default function MeasuringTape({ className = '' }: { className?: string }) {
  const d = 'M-10 88 Q 80 8, 240 18';
  const hw = 15;

  function quadAt(t: number) {
    const m = 1 - t;
    const P0 = { x: -10, y: 88 };
    const P1 = { x: 80, y: 8 };
    const P2 = { x: 240, y: 18 };
    return {
      x: m * m * P0.x + 2 * m * t * P1.x + t * t * P2.x,
      y: m * m * P0.y + 2 * m * t * P1.y + t * t * P2.y,
    };
  }

  function quadNorm(t: number) {
    const m = 1 - t;
    const P0 = { x: -10, y: 88 };
    const P1 = { x: 80, y: 8 };
    const P2 = { x: 240, y: 18 };
    const dx = 2 * m * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
    const dy = 2 * m * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
    const len = Math.sqrt(dx * dx + dy * dy);
    return { nx: -dy / len, ny: dx / len };
  }

  const segments = 50;
  const topPts: string[] = [];
  const botPts: string[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = quadAt(t);
    const n = quadNorm(t);
    topPts.push(`${p.x + n.nx * hw},${p.y + n.ny * hw}`);
    botPts.push(`${p.x - n.nx * hw},${p.y - n.ny * hw}`);
  }
  const tapeShape = `M${topPts.join(' L')} L${[...botPts].reverse().join(' L')} Z`;
  const topEdge = topPts.join(' ');
  const botEdge = botPts.join(' ');

  const ticks: React.ReactNode[] = [];
  for (let i = 1; i <= 8; i++) {
    const t = 0.04 + (i / 9) * 0.92;
    const p = quadAt(t);
    const n = quadNorm(t);
    ticks.push(
      <line key={`t${i}`}
        x1={p.x + n.nx * (hw - 1)} y1={p.y + n.ny * (hw - 1)}
        x2={p.x - n.nx * (hw - 1)} y2={p.y - n.ny * (hw - 1)}
        stroke="#5a7040" strokeWidth="0.7" opacity="0.5"
      />
    );
    const nt = 0.04 + ((i + 0.5) / 9) * 0.92;
    const np = quadAt(nt);
    ticks.push(
      <text key={`n${i}`}
        x={np.x} y={np.y + 1}
        textAnchor="middle" dominantBaseline="central"
        fontSize="8" fill="#4a6035" opacity="0.5"
        fontFamily="system-ui, sans-serif" fontWeight="500"
      >{i}</text>
    );
    for (let j = 1; j <= 3; j++) {
      const st = 0.04 + ((i + j * 0.25) / 9) * 0.92;
      const sp = quadAt(st);
      const sn = quadNorm(st);
      const h = j === 2 ? hw * 0.55 : hw * 0.3;
      ticks.push(
        <line key={`s${i}_${j}`}
          x1={sp.x + sn.nx * h} y1={sp.y + sn.ny * h}
          x2={sp.x - sn.nx * h} y2={sp.y - sn.ny * h}
          stroke="#5a7040" strokeWidth="0.4" opacity="0.3"
        />
      );
    }
  }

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
        {/* Tape body — filled polygon */}
        <path d={tapeShape} fill="#c6d4a0" opacity="0.6" />
        {/* Inner lighter fill for depth */}
        <path d={d} stroke="#d0daa8" strokeWidth={hw * 2 - 4} fill="none" opacity="0.3" strokeLinecap="round" />
        {/* Top and bottom edges */}
        <polyline points={topEdge} stroke="#94a67a" strokeWidth="0.6" fill="none" opacity="0.4" />
        <polyline points={botEdge} stroke="#94a67a" strokeWidth="0.6" fill="none" opacity="0.4" />
        {/* Tick marks and numbers */}
        {ticks}
      </svg>
    </div>
  );
}
