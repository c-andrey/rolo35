// Gráficos em SVG puro (sem dependência): radar do DNA, barras e histograma.

export function Radar({
  axes,
  series,
  size = 260,
}: {
  axes: string[];
  series: { values: (number | null)[]; color: string; label: string; dashed?: boolean }[];
  size?: number;
}) {
  const c = size / 2;
  const r = size / 2 - 34;
  const n = axes.length;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v] as const;
  };
  return (
    <figure>
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size }} role="img" aria-label="Gráfico radar">
        {[0.2, 0.4, 0.6, 0.8, 1].map((lv) => (
          <polygon key={lv} points={axes.map((_, i) => pt(i, lv).join(",")).join(" ")} fill="none" stroke="var(--color-line)" strokeWidth={1} />
        ))}
        {axes.map((a, i) => {
          const [x, y] = pt(i, 1);
          const [lx, ly] = pt(i, 1.2);
          return (
            <g key={a}>
              <line x1={c} y1={c} x2={x} y2={y} stroke="var(--color-line)" />
              <text x={lx} y={ly} fill="var(--color-mute)" fontSize={11} textAnchor="middle" dominantBaseline="middle">
                {a}
              </text>
            </g>
          );
        })}
        {series.map((s) => (
          <polygon
            key={s.label}
            points={s.values.map((v, i) => pt(i, Math.max(0, Math.min(1, (v ?? 0) / 5))).join(",")).join(" ")}
            fill={s.dashed ? "none" : s.color}
            fillOpacity={s.dashed ? 0 : 0.22}
            stroke={s.color}
            strokeWidth={2}
            strokeDasharray={s.dashed ? "4 4" : undefined}
          />
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-mute">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4" style={{ background: s.color }} /> {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

export function Bars({ data, color = "var(--color-amber)", height = 120, format }: { data: { label: string; value: number }[]; color?: string; height?: number; format?: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${format ? format(d.value) : d.value}`}>
          <div className="w-full rounded-t-sm transition-opacity group-hover:opacity-80" style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 3 : 0, background: color }} />
          <span className="truncate text-[9px] text-dim">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Barras horizontais com rótulo (gêneros, diretores…). */
export function HBars({ data, color = "var(--color-amber)" }: { data: { label: string; value: number; extra?: string }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-mute">{d.label}</span>
          <span className="h-2 rounded-full bg-ink-3">
            <span className="block h-full rounded-full" style={{ width: `${(d.value / max) * 100}%`, background: color }} />
          </span>
          <span className="tabular-nums text-xs text-mute">{d.extra ?? d.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** Linha simples para séries temporais do admin. */
export function Line({ series, height = 160 }: { series: { label: string; color: string; values: number[] }[]; height?: number }) {
  const w = 600;
  const n = Math.max(...series.map((s) => s.values.length));
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const x = (i: number) => (n <= 1 ? 0 : (i / (n - 1)) * w);
  const y = (v: number) => height - 8 - (v / max) * (height - 16);
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} width="100%" preserveAspectRatio="none" style={{ height }}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={0} x2={w} y1={height * g} y2={height * g} stroke="var(--color-line)" strokeDasharray="2 4" />
        ))}
        {series.map((s) => (
          <polyline key={s.label} fill="none" stroke={s.color} strokeWidth={2} vectorEffect="non-scaling-stroke" points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-mute">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.label}
            <b className="text-cream">{s.values.reduce((a, b) => a + b, 0)}</b>
          </span>
        ))}
        <span className="ml-auto">pico {max}</span>
      </div>
    </div>
  );
}
