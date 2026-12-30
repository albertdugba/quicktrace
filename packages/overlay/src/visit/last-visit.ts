import { formatValue, type RouteStats } from '@quicktrace/core'

export type VitalKey = 'inp' | 'cls' | 'lcp'

export type PageVitals = Partial<Record<VitalKey, number>>

export type LastVisit = Record<string, PageVitals>

export interface VitalChange {
  text: string
  isBetter: boolean
  was: string
}

const NOISE: Record<VitalKey, number> = { inp: 16, cls: 0.01, lcp: 100 }

/** What each route measured, for saving when the page goes away. */
export function pageVitalsOf(routes: RouteStats[]): LastVisit {
  const entries = routes
    .map((stats): [string, PageVitals] => [
      stats.route,
      {
        ...(stats.inp > 0 && { inp: stats.inp }),
        ...(stats.cls > 0 && { cls: stats.cls }),
        ...(stats.lcp !== undefined && { lcp: stats.lcp }),
      },
    ])
    .filter(([, vitals]) => Object.keys(vitals).length > 0)
  return Object.fromEntries(entries)
}

/** How a vital moved since the last visit to this page. */
export function changeSince(key: VitalKey, now: number | undefined, was: number | undefined): VitalChange | undefined {
  if (now === undefined || was === undefined) return undefined
  const delta = now - was
  if (Math.abs(delta) < NOISE[key]) return undefined

  const amount = key === 'cls' ? Math.abs(delta).toFixed(2) : formatValue(Math.abs(delta), 'ms')
  const previous = key === 'cls' ? was.toFixed(2) : formatValue(was, 'ms')
  return { text: `${delta < 0 ? '↓' : '↑'} ${amount}`, isBetter: delta < 0, was: `${previous} on your last visit` }
}
