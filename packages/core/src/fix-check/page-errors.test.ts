import { describe, expect, it } from 'vitest'
import { type PageError, recordError } from './page-errors'

describe('recordError', () => {
  it('dates a repeat instead of adding it again, even when its numbers differ', () => {
    const errors: PageError[] = []
    expect(recordError(errors, 'Order 12 is missing', 1000)).toBe(true)
    expect(recordError(errors, 'Order 57 is missing', 2000)).toBe(false)
    expect(errors).toEqual([{ message: 'Order 12 is missing', firstAt: 1000, lastAt: 2000 }])
  })
})
