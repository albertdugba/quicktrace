/** Small hand-rolled SVG charts. No chart library, so the costs we measure are the app's own. */

export function LineChart({
  series,
  height = 180,
  labels,
}: {
  series: Array<{ name: string; values: number[]; color: string }>
  height?: number
  labels?: string[]
}) {
  const width = 600
  const pad = { top: 12, right: 8, bottom: 22, left: 36 }
  const all = series.flatMap((s) => s.values)
  const max = Math.max(...all) * 1.1 || 1
  const n = series[0]?.values.length ?? 0
  const x = (i: number) => pad.left + (i / Math.max(1, n - 1)) * (width - pad.left - pad.right)
  const y = (v: number) => pad.top + (1 - v / max) * (height - pad.top - pad.bottom)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Line chart"
    >
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="grid" />
          <text x={pad.left - 6} y={y(t) + 3} className="axis" textAnchor="end">
            {t >= 1000 ? `${Math.round(t / 1000)}k` : Math.round(t)}
          </text>
        </g>
      ))}
      {labels?.map((l, i) =>
        i % Math.ceil(labels.length / 8) === 0 ? (
          <text key={l + i} x={x(i)} y={height - 6} className="axis" textAnchor="middle">
            {l}
          </text>
        ) : null,
      )}
      {series.map((s) => {
        const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
        return (
          <g key={s.name}>
            <path d={`${d} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={s.color} opacity="0.08" />
            <path d={d} fill="none" stroke={s.color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
        )
      })}
    </svg>
  )
}

export function BarChart({
  data,
  height = 180,
}: {
  data: Array<{ label: string; value: number; color?: string }>
  height?: number
}) {
  const max = Math.max(...data.map((d) => d.value)) || 1
  return (
    <div className="bars" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="bar">
          <div
            className="bar-fill"
            style={{ height: `${(d.value / max) * 100}%`, background: d.color }}
            title={`${d.label}: ${d.value}`}
          />
          <span>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export function Donut({
  parts,
  size = 140,
}: {
  parts: Array<{ label: string; value: number; color: string }>
  size?: number
}) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  const r = 52
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Donut chart">
      <circle cx="70" cy="70" r={r} fill="none" className="donut-track" strokeWidth="16" />
      {parts.map((p) => {
        const len = (p.value / total) * c
        const el = (
          <circle
            key={p.label}
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke={p.color}
            strokeWidth="16"
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-offset}
            transform="rotate(-90 70 70)"
          />
        )
        offset += len
        return el
      })}
    </svg>
  )
}

export function Sparkline({ values, color = 'currentColor' }: { values: number[]; color?: string }) {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const d = values
    .map((v, i) => `${i ? 'L' : 'M'}${(i / (values.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 28}`)
    .join(' ')
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
