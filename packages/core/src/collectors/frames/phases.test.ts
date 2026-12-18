import { describe, expect, it } from 'vitest'
import { clip } from './phases'

describe('clip', () => {
  it('measures the overlap of a span with a window', () => {
    expect(clip({ start: 0, end: 100, from: 40, to: 60 })).toBe(20)
    expect(clip({ start: 50, end: 150, from: 0, to: 100 })).toBe(50)
  })

  it('is zero when they do not overlap', () => {
    expect(clip({ start: 0, end: 10, from: 20, to: 30 })).toBe(0)
  })
})
