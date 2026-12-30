import type { FixCheck } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { progressOf, progressText } from './session-progress'

const aCheck = (overrides: Partial<FixCheck>): FixCheck => ({
  id: 'qt_x',
  fingerprint: 'f',
  kind: 'slow-interaction',
  title: 'Slow click',
  page: '/',
  unit: 'ms',
  threshold: { needsImprovement: 200, poor: 500 },
  before: 900,
  status: 'fixed',
  trigger: { type: 'load' },
  measuredAt: 0,
  errorsSince: 0,
  startedAt: 0,
  ...overrides,
})

describe('progressOf', () => {
  it('adds up the time fixes took off, down to the budget when there is no new measurement', () => {
    const progress = progressOf(
      [
        aCheck({ id: 'a', before: 900, after: 100 }),
        aCheck({ id: 'b', before: 600 }),
        aCheck({ id: 'c', status: 'waiting' }),
      ],
      '/',
    )
    expect(progress).toEqual({ fixed: 2, checking: 1, savedMs: 1200 })
    expect(progressText(progress)).toBe('2 fixed · −1.20s · 1 checking')
  })

  it('leaves out other pages and fixes that were not measured in time', () => {
    const progress = progressOf(
      [aCheck({ page: '/other' }), aCheck({ id: 'shift', unit: 'score', before: 0.2, after: 0 })],
      '/',
    )
    expect(progress).toEqual({ fixed: 1, checking: 0, savedMs: undefined })
    expect(progressText(progress)).toBe('1 fixed')
  })

  it('says nothing before any fix is checked', () => {
    expect(progressText(progressOf([], 'all'))).toBeUndefined()
  })
})
