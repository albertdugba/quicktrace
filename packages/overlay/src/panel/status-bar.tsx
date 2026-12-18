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

interface StatusBarProps {
  route: string
  routes: RouteStats[]
  vitals: VitalsSnapshot
  capabilities: Capabilities
}

export function StatusBar({ route, routes, vitals, capabilities }: StatusBarProps) {
  const list = route === 'all' ? routes : routes.filter((stats) => stats.route === route)
  const inp = Math.max(0, ...list.map((stats) => stats.inp))
  const cls = Math.max(0, ...list.map((stats) => stats.cls))
  const lcp = list.find((stats) => stats.lcp !== undefined)?.lcp ?? (route === 'all' ? vitals.lcp?.value : undefined)
  const formatDuration = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(2)}s` : `${Math.round(value)}ms`)

  return (
    <footer class="qt-status">
      <Vital
        doc={METRIC_DOCS.inp}
        value={inp || undefined}
        text={inp ? formatDuration(inp) : '—'}
        needsImprovement={200}
        poor={500}
      />
      {capabilities.browser.layoutShift ? (
        <Vital doc={METRIC_DOCS.cls} value={cls} text={cls.toFixed(2)} needsImprovement={0.1} poor={0.25} />
      ) : (
        <Vital doc={METRIC_DOCS.cls} value={undefined} text="N/A" needsImprovement={0.1} poor={0.25} />
      )}
      <Vital
        doc={METRIC_DOCS.lcp}
        value={lcp}
        text={lcp ? formatDuration(lcp) : '—'}
        needsImprovement={2500}
        poor={4000}
      />
      <span class="spacer" />
      <ConditionsBadge capabilities={capabilities} />
    </footer>
  )
}

function rating(value: number, needsImprovement: number, poor: number) {
  if (value >= poor) return 'poor'
  if (value >= needsImprovement) return 'needs-improvement'
  return 'good'
}

/** A quiet badge for non-production measurements; hover lists every condition. */
function ConditionsBadge({ capabilities }: { capabilities: Capabilities }) {
  const tip = useTip(
    () => (
      <>
        <div class="qt-tip-title">Measurement conditions</div>
        <ul class="qt-findings" style={{ marginTop: '8px' }}>
          {describeConditions(capabilities).map((condition) => (
            <li>{condition}</li>
          ))}
        </ul>
      </>
    ),
    { delay: 200 },
  )
  const label = buildLabel(capabilities)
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

function buildLabel(capabilities: Capabilities): string | null {
  if (capabilities.react?.build === 'production') return 'Prod'
  if (capabilities.react?.build === 'profiling') return 'Profiling'
  if (capabilities.build === 'development' || capabilities.react?.build === 'development') return 'Dev'

  return null
}

interface VitalProps {
  doc: MetricDoc
  value: number | undefined
  text: string
  needsImprovement: number
  poor: number
}

function Vital({ doc, value, text, needsImprovement, poor }: VitalProps) {
  const tip = useTip(() => <MetricTip doc={doc} />, { interactive: true, delay: 250 })
  return (
    <button class="qt-vital" {...tip} aria-label={`${doc.full}: ${text}`}>
      <span class="name">{doc.name}</span>
      <span class={`num${value === undefined ? ' muted' : ''}`}>{text}</span>
      {value !== undefined && <span class={`dot ${rating(value, needsImprovement, poor)}`} />}
    </button>
  )
}
