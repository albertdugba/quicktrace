import { describe, expect, it } from 'vitest'
import { nextStop } from './use-tour'

describe('nextStop', () => {
  it('moves to the stop after the current one', () => {
    expect(nextStop(['a', 'b', 'c'], 'a')).toBe('b')
  })

  it('wraps round to the first stop after the last', () => {
    expect(nextStop(['a', 'b', 'c'], 'c')).toBe('a')
  })

  it('starts at the first stop when nothing from the tour is open', () => {
    expect(nextStop(['a', 'b'], null)).toBe('a')
    expect(nextStop(['a', 'b'], 'elsewhere')).toBe('a')
  })
})
