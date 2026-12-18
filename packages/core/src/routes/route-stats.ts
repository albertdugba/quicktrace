import { inpOf } from './inp'

export interface RouteStats {
  route: string
  visits: number
  /** Worst interaction latency seen on this route. */
  worstInteraction: number
  /**
   * INP for the route, computed like the metric: the worst interaction after
   * ignoring one for every 50 (≈ p98). Interactions under 16ms aren't reported
   * by the browser, so the count can be low on fast pages.
   */
  inp: number
  interactions: number
  /** The 10 longest interaction durations, longest first. */
  longest: number[]
  /** Unexpected layout shift accumulated during the worst visit. */
  cls: number
  /**
   * LCP: from the first page load, or (with soft navigations) measured from the
   * client-side navigation that opened this route.
   */
  lcp?: number
  /** True when lcp came from a soft navigation rather than the initial load. */
  lcpSoft?: boolean
  firstSeen: number
  lastVisit: number
}

const KEPT_LONGEST = 10

/** Stats for a route on its first visit. */
export function firstVisit(route: string, now: number): RouteStats {
  return {
    route,
    visits: 1,
    worstInteraction: 0,
    inp: 0,
    interactions: 0,
    longest: [],
    cls: 0,
    firstSeen: now,
    lastVisit: now,
  }
}

/** Counts one interaction and recomputes the route's INP. */
export function addInteraction(stats: RouteStats, duration: number) {
  stats.interactions++
  stats.worstInteraction = Math.max(stats.worstInteraction, duration)
  stats.longest = [...stats.longest, duration].sort((left, right) => right - left).slice(0, KEPT_LONGEST)
  stats.inp = inpOf(stats.longest, stats.interactions)
}
