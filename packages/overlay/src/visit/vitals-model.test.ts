import type { Capabilities, RouteStats } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { friendlyVitals } from './vitals-model'

const capabilities = { browser: { layoutShift: true } } as Capabilities
const aRoute = (overrides: Partial<RouteStats>) =>
  ({ route: '/', inp: 0, cls: 0, interactions: 0, ...overrides }) as RouteStats
const loading = (routes: RouteStats[]) =>
  friendlyVitals('/', routes, {}, capabilities).find((vital) => vital.key === 'lcp')

describe('friendlyVitals', () => {
  it('waits for the largest paint until the visitor interacts', () => {
    expect(loading([aRoute({})])?.text).toBe('Waiting…')
  })

  it('stops waiting once an interaction has ended the search for it', () => {
    expect(loading([aRoute({ interactions: 1 })])?.text).toBe('Not reported')
  })
})
