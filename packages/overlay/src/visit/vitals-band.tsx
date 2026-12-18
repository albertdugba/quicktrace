/** @jsxImportSource preact */
import { type Capabilities, METRIC_DOCS, type RouteStats, type VitalsSnapshot } from '@quicktrace/core'
import { changeSince, type LastVisit, type VitalChange } from './last-visit'
import { type FriendlyVital, friendlyVitals, ratingWord } from './vitals-model'

interface Props {
  route: string
  routes: RouteStats[]
  vitals: VitalsSnapshot
  capabilities: Capabilities
  lastVisit?: LastVisit
}

/**
 * The page's three Core Web Vitals in one strip: each one's value, how it moved since your last visit to this page,
 * and where it sits against the budgets; what it means is in its tip.
 */
export function VitalsBand(props: Props) {
  // All pages together have no single last visit to compare with.
  const previous = props.route === 'all' ? undefined : props.lastVisit?.[props.route]
  return (
    <section class="qt-vband" aria-label="Core Web Vitals">
      {friendlyVitals(props.route, props.routes, props.vitals, props.capabilities).map((vital) => (
        <VitalCard key={vital.key} vital={vital} change={changeSince(vital.key, vital.value, previous?.[vital.key])} />
      ))}
    </section>
  )
}

function VitalCard({ vital, change }: { vital: FriendlyVital; change: VitalChange | undefined }) {
  const doc = METRIC_DOCS[vital.key]
  const rating = vital.rating ? ratingWord(vital.rating) : undefined
  return (
    <div
      class={`qt-vcard ${vital.rating ?? 'none'}`}
      data-tip={`${vital.meaning}. ${doc.full}: ${doc.description}${rating ? ` Rated ${rating.toLowerCase()}.` : ''}`}
    >
      <i class="dot" aria-hidden="true" />
      <span class="name">{vital.name}</span>
      {vital.meter ? <b>{vital.text}</b> : <span class="pending">{vital.text}</span>}
      <span class="metric">{vital.metric}</span>
      {change && (
        <span class={`change ${change.isBetter ? 'better' : 'worse'}`} data-tip={change.was}>
          {change.text}
          <span class="qt-sr"> since your last visit</span>
        </span>
      )}
      {rating && <span class="qt-sr">{rating}</span>}
      {vital.meter && <Meter meter={vital.meter} rating={vital.rating!} />}
    </div>
  )
}

interface MeterProps {
  meter: NonNullable<FriendlyVital['meter']>
  rating: string
}

function Meter({ meter, rating }: MeterProps) {
  const percent = (fraction: number) => `${fraction * 100}%`
  return (
    <div class="meter" aria-hidden="true">
      <span class="zone" style={{ width: percent(meter.needsImprovement) }} />
      <span class="zone" style={{ width: percent(meter.poor - meter.needsImprovement) }} />
      <span class="zone" style={{ flex: 1 }} />
      <i class={rating} style={{ left: percent(meter.at) }} />
    </div>
  )
}
