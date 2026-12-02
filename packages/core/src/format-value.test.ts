import { describe, expect, it } from 'vitest'
import { formatValue } from './format-value'

describe('formatValue', () => {
  it('shows milliseconds under a second, rounded', () => {
    expect(formatValue(212.6, 'ms')).toBe('213ms')
  })

  it('switches to seconds past a second, with less precision past ten', () => {
    expect(formatValue(1250, 'ms')).toBe('1.25s')
    expect(formatValue(23_764, 'ms')).toBe('23.8s')
  })

  it('shows bytes as KB, and MB from a million', () => {
    expect(formatValue(48_200, 'bytes')).toBe('48KB')
    expect(formatValue(2_900_000, 'bytes')).toBe('2.9MB')
  })

  it('shows ratios and scores in their own notation', () => {
    expect(formatValue(10, 'ratio')).toBe('10×')
    expect(formatValue(0.1234, 'score')).toBe('0.123')
  })
})
