import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Mail,
  MessageSquare,
  Phone,
  StickyNote,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BarChart, LineChart, Sparkline } from '../components/charts'
import { Avatar, Badge, Card, PageHeader } from '../components/ui'
import { type Activity, activity, deals, money, relativeDate, STAGES } from '../lib/data'
import { useApp } from '../lib/state'

interface Kpi {
  label: string
  value: string
  delta: number
  trend: number[]
}

const ACTIVITY_ICON = { call: Phone, email: Mail, meeting: Calendar, deal: TrendingUp, note: StickyNote }

/** Weekly revenue for the chart. Recomputed on every render (no memo), which is every second. */
function weeklyRevenue() {
  const weeks = 26
  const a: number[] = []
  const b: number[] = []
  for (let w = 0; w < weeks; w++) {
    let won = 0
    let pipeline = 0
    for (const d of deals) {
      const seed = (d.id * 31 + w * 17) % 97
      if (seed < 9) won += d.value / 6
      if (seed < 22) pipeline += d.value / 9
    }
    a.push(Math.round(won))
    b.push(Math.round(pipeline))
  }
  return { a, b, labels: Array.from({ length: weeks }, (_, i) => `W${i + 23 > 52 ? i - 29 : i + 23}`) }
}

export function Dashboard() {
  const { user, now } = useApp()
  const [kpis, setKpis] = useState<Kpi[] | null>(null)
  const [feed, setFeed] = useState<Activity[] | null>(null)

  useEffect(() => {
    fetch('/api/kpis')
      .then((r) => r.json())
      .then(setKpis)
    fetch('/api/activity')
      .then((r) => r.json())
      .then(() => setFeed(activity.slice(0, 8)))
  }, [])

  const revenue = weeklyRevenue()
  const byStage = STAGES.map((s) => ({
    label: s,
    value: deals.filter((d) => d.stage === s).reduce((sum, d) => sum + d.value, 0),
  }))
  const topDeals = [...deals]
    .filter((d) => d.stage !== 'Won')
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)
  const hour = now.getHours()
  const greeting = greetingFor(hour)

  return (
    <div className="page">
      <PageHeader
        title={`${greeting}, ${user.name.split(' ')[0]}`}
        description="Here’s what’s happening across your pipeline today."
      />

      {/* KPIs arrive late and push everything below down: no reserved space. */}
      {kpis && (
        <div className="kpis">
          {kpis.map((k) => (
            <div key={k.label} className="kpi">
              <span className="kpi-label">{k.label}</span>
              <strong>{k.value}</strong>
              <span className={`delta ${k.delta >= 0 ? 'up' : 'down'}`}>
                {k.delta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {Math.abs(k.delta)}% vs last month
              </span>
              <Sparkline values={k.trend} />
            </div>
          ))}
        </div>
      )}

      <div className="grid-2">
        <Card title="Revenue" action={<Badge tone="green">+12.4%</Badge>}>
          <LineChart
            labels={revenue.labels}
            series={[
              { name: 'Won', values: revenue.a, color: 'var(--accent)' },
              { name: 'Pipeline', values: revenue.b, color: 'var(--chart-2)' },
            ]}
          />
        </Card>
        <Card title="Pipeline by stage">
          <BarChart data={byStage.map((s) => ({ ...s, value: Math.round(s.value / 1000) }))} />
        </Card>
      </div>

      <Card className="team" title="Your team">
        {/* A 1800×700 photo shown at a fraction of that size. */}
        <img className="team-photo" src="/img/team-1800x700.png" alt="The Relay sales team at the offsite" />
        <p className="muted">Q4 offsite, Lisbon. Five reps, one shared goal: $4M in new ARR.</p>
      </Card>

      <div className="grid-2">
        <Card title="Top open deals" action={<Link to="/deals">View board</Link>}>
          <table className="table compact">
            <tbody>
              {topDeals.map((d) => (
                <tr key={d.id}>
                  <td>
                    <strong>{d.company}</strong>
                    <span className="muted"> · {d.title}</span>
                  </td>
                  <td>
                    <Badge tone="blue">{d.stage}</Badge>
                  </td>
                  <td className="num">{money(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Recent activity">
          {!feed ? (
            <p className="muted">Loading…</p>
          ) : (
            <ul className="feed">
              {feed.map((a) => {
                const Icon = ACTIVITY_ICON[a.kind] ?? MessageSquare
                return (
                  <li key={a.id}>
                    <span className="feed-icon">
                      <Icon size={14} strokeWidth={1.8} />
                    </span>
                    <div>
                      <p>{a.text}</p>
                      <span className="muted">
                        {a.who} · {relativeDate(a.at)}
                      </span>
                    </div>
                    <Avatar name={a.who} size={24} />
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function greetingFor(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}
