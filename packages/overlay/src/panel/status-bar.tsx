/** @jsxImportSource preact */

import {
  type Capabilities,
  describeConditions,
  METRIC_DOCS,
  type MetricDoc,
  type RouteStats,
  type VitalsSnapshot,
} from '@quicktrace/core'
import { MetricTip } from '../docs'
import { useTip } from '../tooltip'

export function StatusBar({
  route,
  routes,
  vitals,
  caps,
}: {
  route: string
  routes: RouteStats[]
  vitals: VitalsSnapshot
  caps: Capabilities
}) {
  const list = route === 'all' ? routes : routes.filter((r) => r.route === route)
  const inp = Math.max(0, ...list.map((r) => r.inp))
  const cls = Math.max(0, ...list.map((r) => r.cls))
  const lcp = list.find((r) => r.lcp !== undefined)?.lcp ?? (route === 'all' ? vitals.lcp?.value : undefined)
  const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`)
  return (
    <footer class="qt-status">
      <Vital doc={METRIC_DOCS.inp} value={inp || undefined} text={inp ? ms(inp) : '—'} ni={200} poor={500} />
      {caps.browser.layoutShift ? (
        <Vital doc={METRIC_DOCS.cls} value={cls} text={cls.toFixed(2)} ni={0.1} poor={0.25} />
      ) : (
        <Vital doc={METRIC_DOCS.cls} value={undefined} text="N/A" ni={0.1} poor={0.25} />
      )}
      <Vital doc={METRIC_DOCS.lcp} value={lcp} text={lcp ? ms(lcp) : '—'} ni={2500} poor={4000} />
      <span class="spacer" />
      <ConditionsBadge caps={caps} />
    </footer>
  )
}

/* ───────────────────────── IssueInspector ───────────────────────── */

function rating(v: number, ni: number, poor: number) {
  return v >= poor ? 'poor' : v >= ni ? 'needs-improvement' : 'good'
}

/** A quiet badge for non-production measurements; hover lists every condition. */
function ConditionsBadge({ caps }: { caps: Capabilities }) {
  const tip = useTip(
    () => (
      <>
        <div class="qt-tip-title">Measurement conditions</div>
        <ul class="qt-findings" style={{ marginTop: '8px' }}>
          {describeConditions(caps).map((l) => (
            <li>{l}</li>
          ))}
        </ul>
      </>
    ),
    { delay: 200 },
  )
  const label =
    caps.react?.build === 'production'
      ? 'Prod'
      : caps.react?.build === 'profiling'
        ? 'Profiling'
        : caps.build === 'development' || caps.react?.build === 'development'
          ? 'Dev'
          : null
  if (!label) return null
  return (
    <button
      class={`qt-badge${label === 'Dev' ? ' dev' : ''}`}
      {...tip}
      aria-label={`${label} build: measurement conditions`}
    >
      {label}
    </button>
  )
}

function Vital({
  doc,
  value,
  text,
  ni,
  poor,
}: {
  doc: MetricDoc
  value: number | undefined
  text: string
  ni: number
  poor: number
}) {
  const tip = useTip(() => <MetricTip doc={doc} />, { interactive: true, delay: 250 })
  return (
    <button class="qt-vital" {...tip} aria-label={`${doc.full}: ${text}`}>
      <span class="name">{doc.name}</span>
      <span class={`num${value === undefined ? ' muted' : ''}`}>{text}</span>
      {value !== undefined && <span class={`dot ${rating(value, ni, poor)}`} />}
    </button>
  )
}
