import { useState } from 'react'
import { BarChart, Donut, LineChart } from '../components/charts'
import { Card, PageHeader } from '../components/ui'
import { generateTransactions, money, TODAY, type Transaction } from '../lib/data'

type Range = 30 | 90 | 365
type Region = 'All' | Transaction['region']

const DAY = 86_400_000
const PRODUCT_COLORS = { Starter: 'var(--chart-3)', Growth: 'var(--chart-2)', Scale: 'var(--accent)' }

// Generated at module level the first time the page is opened (60k rows).
let cache: Transaction[] | null = null

/** Aggregates computed from scratch on every filter change, synchronously, several passes over 60k rows. */
function aggregate(range: Range, region: Region) {
  cache ??= generateTransactions()
  const since = TODAY - range * DAY
  const rows = cache.filter((t) => t.at >= since && (region === 'All' || t.region === region))
  const buckets = bucketCount(range)
  const size = (range * DAY) / buckets
  const series = { Starter: Array(buckets).fill(0), Growth: Array(buckets).fill(0), Scale: Array(buckets).fill(0) }
  for (const t of rows) {
    const b = Math.min(buckets - 1, Math.floor((t.at - since) / size))
    series[t.product][b] += t.amount
  }
  // A "median order value" computed by sorting a copy of every amount, per product.
  const medians = (['Starter', 'Growth', 'Scale'] as const).map((p) => {
    const sorted = rows
      .filter((t) => t.product === p)
      .map((t) => t.amount)
      .sort((a, b) => a - b)
    return { label: p, value: sorted[Math.floor(sorted.length / 2)] ?? 0 }
  })
  const byRegion = (['EMEA', 'Americas', 'APAC'] as const).map((r) => ({
    label: r,
    value: rows.filter((t) => t.region === r).reduce((s, t) => s + t.amount, 0),
  }))
  const total = rows.reduce((s, t) => s + t.amount, 0)
  return { series, medians, byRegion, total, orders: rows.length, buckets }
}

function bucketCount(range: Range) {
  if (range === 30) return 30
  if (range === 90) return 13
  return 12
}

export function Reports() {
  const [range, setRange] = useState<Range>(90)
  const [region, setRegion] = useState<Region>('All')
  const data = aggregate(range, region)
  const labels = Array.from({ length: data.buckets }, (_, i) =>
    range === 365
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]!
      : `${i + 1}`,
  )

  return (
    <div className="page">
      <PageHeader
        title="Reports"
        description="Revenue by product and region"
        actions={
          <div className="segmented">
            {([30, 90, 365] as const).map((r) => (
              <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>
                {r === 365 ? '12 months' : `${r} days`}
              </button>
            ))}
          </div>
        }
      />

      <div className="toolbar">
        <div className="segmented">
          {(['All', 'EMEA', 'Americas', 'APAC'] as const).map((r) => (
            <button key={r} className={region === r ? 'on' : ''} onClick={() => setRegion(r)}>
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="kpis">
        <div className="kpi">
          <span className="kpi-label">Revenue</span>
          <strong>{money(data.total)}</strong>
        </div>
        <div className="kpi">
          <span className="kpi-label">Orders</span>
          <strong>{data.orders.toLocaleString()}</strong>
        </div>
        <div className="kpi">
          <span className="kpi-label">Average order</span>
          <strong>{money(Math.round(data.total / Math.max(1, data.orders)))}</strong>
        </div>
      </div>

      <Card title="Revenue by product">
        <LineChart
          labels={labels}
          height={220}
          series={(['Scale', 'Growth', 'Starter'] as const).map((p) => ({
            name: p,
            values: data.series[p],
            color: PRODUCT_COLORS[p],
          }))}
        />
        <div className="legend">
          {(['Scale', 'Growth', 'Starter'] as const).map((p) => (
            <span key={p}>
              <i style={{ background: PRODUCT_COLORS[p] }} />
              {p}
            </span>
          ))}
        </div>
      </Card>

      <div className="grid-2">
        <Card title="By region">
          <div className="donut-row">
            <Donut
              parts={data.byRegion.map((r, i) => ({
                ...r,
                color: ['var(--accent)', 'var(--chart-2)', 'var(--chart-3)'][i]!,
              }))}
            />
            <ul className="legend vertical">
              {data.byRegion.map((r, i) => (
                <li key={r.label}>
                  <i style={{ background: ['var(--accent)', 'var(--chart-2)', 'var(--chart-3)'][i] }} />
                  {r.label} <strong className="num">{money(r.value)}</strong>
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <Card title="Median order value">
          <BarChart data={data.medians} height={160} />
        </Card>
      </div>
    </div>
  )
}
