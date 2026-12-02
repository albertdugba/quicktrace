import type { VitalsSnapshot } from '@quicktrace/protocol'
import { onCLS, onINP, onLCP } from 'web-vitals'

/** Page-level Core Web Vitals, via Google's web-vitals library. */
export function collectVitals(onChange: (snapshot: VitalsSnapshot) => void): void {
  const snapshot: VitalsSnapshot = {}
  const opts = { reportAllChanges: true }
  onINP((m) => onChange(Object.assign(snapshot, { inp: { value: m.value, rating: m.rating } })), opts)
  onCLS((m) => onChange(Object.assign(snapshot, { cls: { value: m.value, rating: m.rating } })), opts)
  onLCP((m) => onChange(Object.assign(snapshot, { lcp: { value: m.value, rating: m.rating } })), opts)
}
