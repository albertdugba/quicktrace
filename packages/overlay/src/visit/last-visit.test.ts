import type { RouteStats } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { changeSince, pageVitalsOf } from './last-visit'

const aRoute = (overrides: Partial<RouteStats>): RouteStats =>
  ({ route: '/', inp: 0, cls: 0, ...overrides }) as RouteStats

describe('changeSince', () => {
  it('reads a drop as better and says what it was', () => {
    expect(changeSince('inp', 1000, 1300)).toEqual({ text: '↓ 300ms', isBetter: true, was: '1.30s on your last visit' })
  })

  it('reads a rise in layout shift as worse', () => {
    expect(changeSince('cls', 0.2, 0.05)).toMatchObject({ text: '↑ 0.15', isBetter: false })
  })

  it('stays quiet for noise and for a page with no last visit', () => {
    expect(changeSince('lcp', 1500, 1450)).toBeUndefined()
    expect(changeSince('inp', 200, undefined)).toBeUndefined()
  })
})

describe('pageVitalsOf', () => {
  it('keeps only what each page measured', () => {
    const vitals = pageVitalsOf([aRoute({ route: '/shop', inp: 120, lcp: 1400 }), aRoute({ route: '/empty' })])
    expect(vitals).toEqual({ '/shop': { inp: 120, lcp: 1400 } })
  })
})
