import { inpOf } from './inp'

export interface RouteStats {
  route: string
  visits: number
  worstInteraction: number
  inp: number
  interactions: number
  longest: number[]
  cls: number
  lcp?: number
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
