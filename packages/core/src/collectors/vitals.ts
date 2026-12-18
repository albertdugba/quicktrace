import type { VitalsSnapshot } from '@quicktrace/protocol'
import { onCLS, onINP, onLCP } from 'web-vitals'

/** Page-level Core Web Vitals, via Google's web-vitals library. */
export function collectVitals(onChange: (snapshot: VitalsSnapshot) => void): void {
  const snapshot: VitalsSnapshot = {}
  const options = { reportAllChanges: true }

  onINP((metric) => onChange(Object.assign(snapshot, { inp: { value: metric.value, rating: metric.rating } })), options)
  onCLS((metric) => onChange(Object.assign(snapshot, { cls: { value: metric.value, rating: metric.rating } })), options)
  onLCP((metric) => onChange(Object.assign(snapshot, { lcp: { value: metric.value, rating: metric.rating } })), options)
}
