import type { Capabilities } from '@quicktrace/protocol'
import { describe, expect, it } from 'vitest'
import { describeConditions } from './conditions'
import { inpOf } from './routes'

describe('inpOf', () => {
  it('is the worst interaction when there are fewer than 50', () => {
    expect(inpOf([300, 120, 40], 3)).toBe(300)
  })
  it('skips one worst interaction per 50 (≈ p98)', () => {
    const longest = [900, 500, 400, 300, 250, 200, 180, 160, 150, 140]
    expect(inpOf(longest, 49)).toBe(900)
    expect(inpOf(longest, 50)).toBe(500)
    expect(inpOf(longest, 120)).toBe(400)
    expect(inpOf(longest, 10_000)).toBe(140) // capped at the 10th longest
  })
  it('is 0 with no interactions', () => {
    expect(inpOf([], 0)).toBe(0)
  })
})

describe('describeConditions', () => {
  const base: Capabilities = {
    build: 'development',
    browser: {
      name: 'Chrome',
      eventTiming: true,
      layoutShift: true,
      longAnimationFrames: true,
      softNavigations: false,
    },
    profiler: { active: true, sampleIntervalMs: 10 },
  }
  it('warns about React dev builds and StrictMode', () => {
    const lines = describeConditions({
      ...base,
      react: { version: '19.3.1', build: 'development', timings: true, strictMode: true, compiler: false },
    })
    expect(lines[0]).toContain('React 19.3.1 development build')
    expect(lines.join(' ')).toContain('StrictMode')
    expect(lines.join(' ')).toContain('every 10ms')
  })
  it('says what a browser cannot measure', () => {
    const lines = describeConditions({
      ...base,
      browser: { ...base.browser, name: 'Safari', layoutShift: false, longAnimationFrames: false },
    })
    expect(lines.join(' ')).toContain("Safari: layout shifts (CLS), long frames can't be measured")
  })
  it('explains missing render times in production', () => {
    const lines = describeConditions({
      ...base,
      react: { build: 'production', timings: false, strictMode: false, compiler: false },
    })
    expect(lines[0]).toContain('only render counts')
  })
})

describe('formatValue', () => {
  it('switches to seconds past one second', async () => {
    const { formatValue } = await import('./format-value')
    expect(formatValue(412, 'ms')).toBe('412ms')
    expect(formatValue(2412, 'ms')).toBe('2.41s')
    expect(formatValue(23764, 'ms')).toBe('23.8s')
  })
})
