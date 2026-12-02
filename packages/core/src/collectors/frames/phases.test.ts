import { describe, expect, it } from 'vitest'
import { clip } from './phases'

describe('clip', () => {
  it('measures the overlap of a span with a window', () => {
    expect(clip(0, 100, 40, 60)).toBe(20)
    expect(clip(50, 150, 0, 100)).toBe(50)
  })

  it('is zero when they do not overlap', () => {
    expect(clip(0, 10, 20, 30)).toBe(0)
  })
})
