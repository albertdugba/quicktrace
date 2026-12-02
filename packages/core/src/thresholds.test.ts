import { describe, expect, it } from 'vitest'
import { DEFAULT_THRESHOLDS, rate, resolveThresholds } from './thresholds'

const budget = { needsImprovement: 200, poor: 500 }

describe('rate', () => {
  it('is null within budget', () => {
    expect(rate(199, budget)).toBeNull()
  })

  it('needs improvement from the first limit, inclusive', () => {
    expect(rate(200, budget)).toBe('needs-improvement')
  })

  it('is poor from the second limit, inclusive', () => {
    expect(rate(500, budget)).toBe('poor')
  })
})

describe('resolveThresholds', () => {
  it('overrides only the kinds given', () => {
    const custom = { needsImprovement: 100, poor: 300 }
    const thresholds = resolveThresholds({ 'slow-interaction': custom })
    expect(thresholds['slow-interaction']).toEqual(custom)
    expect(thresholds['long-frame']).toEqual(DEFAULT_THRESHOLDS['long-frame'])
  })
})
