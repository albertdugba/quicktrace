/** @jsxImportSource preact */
import { type Capabilities, METRIC_DOCS, type RouteStats, type VitalsSnapshot } from '@quicktrace/core'
import { changeSince, type LastVisit } from './last-visit'
import { type FriendlyVital, friendlyVitals, ratingWord } from './vitals-model'

interface Props {
  route: string
  routes: RouteStats[]
  vitals: VitalsSnapshot
  capabilities: Capabilities
  lastVisit?: LastVisit
}

export function HeaderVitals(props: Props) {
  const previous = props.route === 'all' ? undefined : props.lastVisit?.[props.route]
  return (
    <section class="qt-hvitals" aria-label="Core Web Vitals">
      {friendlyVitals(props.route, props.routes, props.vitals, props.capabilities).map((vital) => (
        <Vital key={vital.key} vital={vital} previous={previous?.[vital.key]} />
      ))}
    </section>
  )
}

function Vital({ vital, previous }: { vital: FriendlyVital; previous: number | undefined }) {
  const change = changeSince(vital.key, vital.value, previous)
  return (
    <span class={`vital ${vital.rating ?? 'none'}`} data-tip={tipFor(vital, change?.was)}>
      <i class="dot" aria-hidden="true" />
      <span class="name">{vital.short}</span>
      <b>{vital.rating ? vital.text : '—'}</b>
      {change && (
        <span class={`change ${change.isBetter ? 'better' : 'worse'}`}>
          {change.text}
          <span class="qt-sr"> since your last visit</span>
        </span>
      )}
      {vital.rating && <span class="qt-sr">{ratingWord(vital.rating)}</span>}
    </span>
  )
}

function tipFor(vital: FriendlyVital, was: string | undefined): string {
  const state = vital.rating ? `Rated ${ratingWord(vital.rating).toLowerCase()}` : vital.text
  return [`${vital.meaning} (${METRIC_DOCS[vital.key].full})`, state, was].filter(Boolean).join('. ')
}
