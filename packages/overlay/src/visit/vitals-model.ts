import type { Capabilities, RouteStats, VitalsSnapshot } from '@quicktrace/core'

export type Rating = 'good' | 'needs-improvement' | 'poor'

/** One Core Web Vital, named for what it means to a visitor. */
export interface FriendlyVital {
  key: 'inp' | 'cls' | 'lcp'
  name: string
  metric: string
  /** What it measures, in a visitor's words. */
  meaning: string
  /** The value as shown, or why there is none yet. */
  text: string
  /** The measured value itself, when there is one. */
  value?: number
  rating?: Rating
  /** Where the value sits on the meter, and where its two thresholds fall, as fractions. */
  meter?: { at: number; needsImprovement: number; poor: number }
}

const RATING_WORD: Record<Rating, string> = { good: 'Good', 'needs-improvement': 'Needs work', poor: 'Poor' }

export const ratingWord = (rating: Rating) => RATING_WORD[rating]

function rate(value: number, needsImprovement: number, poor: number): Rating {
  if (value > poor) return 'poor'
  if (value > needsImprovement) return 'needs-improvement'
  return 'good'
}

const formatDuration = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1)}s` : `${Math.round(value)}ms`)

// The meter runs to half again past the poor threshold, so poor values still show how far over they are.
const METER_SPAN = 1.5

function measured(value: number, needsImprovement: number, poor: number): Pick<FriendlyVital, 'rating' | 'meter'> {
  const end = poor * METER_SPAN
  return {
    rating: rate(value, needsImprovement, poor),
    meter: { at: Math.min(1, value / end), needsImprovement: needsImprovement / end, poor: poor / end },
  }
}

// Short, so the card's name keeps its room in a narrow panel; the tip explains the metric in full.
const lcpPending = (isSettled: boolean) => (isSettled ? 'Not reported' : 'Waiting…')

/** Responsiveness, visual stability and loading for a route (or all routes), rated against web.dev's budgets. */
export function friendlyVitals(
  route: string,
  routes: RouteStats[],
  vitals: VitalsSnapshot,
  capabilities: Capabilities,
): FriendlyVital[] {
  const list = route === 'all' ? routes : routes.filter((stats) => stats.route === route)
  const inp = Math.max(0, ...list.map((stats) => stats.inp))
  const cls = Math.max(0, ...list.map((stats) => stats.cls))
  const lcp = list.find((stats) => stats.lcp !== undefined)?.lcp ?? (route === 'all' ? vitals.lcp?.value : undefined)
  // The browser stops looking for the largest paint at the first input, so after one it will never arrive.
  // It may never report one at all, for instance when the page loaded in a background tab.
  const isLcpSettled = list.some((stats) => stats.interactions > 0)

  return [
    {
      key: 'inp',
      name: 'Responsiveness',
      metric: 'INP',
      meaning: 'How fast clicks, taps and keys get a response',
      text: inp ? formatDuration(inp) : 'Interact to measure',
      value: inp || undefined,
      ...(inp ? measured(inp, 200, 500) : {}),
    },
    {
      key: 'cls',
      name: 'Visual stability',
      metric: 'CLS',
      meaning: 'How much the page jumps around',
      text: capabilities.browser.layoutShift ? cls.toFixed(2) : 'Not measured',
      value: capabilities.browser.layoutShift ? cls : undefined,
      ...(capabilities.browser.layoutShift ? measured(cls, 0.1, 0.25) : {}),
    },
    {
      key: 'lcp',
      name: 'Loading',
      metric: 'LCP',
      meaning: 'How soon the main content shows up',
      text: lcp ? formatDuration(lcp) : lcpPending(isLcpSettled),
      value: lcp,
      ...(lcp ? measured(lcp, 2500, 4000) : {}),
    },
  ]
}
