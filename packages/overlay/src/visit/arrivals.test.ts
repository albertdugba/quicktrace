import type { Issue } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { diffArrivals, type Seen } from './arrivals'

const NOW = 1_000_000

const issueAt = (overrides: Partial<Issue>) => anIssue({ firstSeen: NOW - 60_000, value: 300, count: 1, ...overrides })
const seenAs = (id: string, seen: Seen) => new Map([[id, seen]])

describe('diffArrivals', () => {
  it('marks an issue first seen moments ago as new', () => {
    const { changes } = diffArrivals(new Map(), [issueAt({ id: 'a', firstSeen: NOW - 500 })], NOW)
    expect(changes.get('a')).toBe('new')
  })

  it('does not flash old issues that only came into view', () => {
    const { changes } = diffArrivals(new Map(), [issueAt({ id: 'a' })], NOW)
    expect(changes.size).toBe(0)
  })

  it('marks an issue whose value went up as worse', () => {
    const { changes } = diffArrivals(seenAs('a', { value: 300, count: 1 }), [issueAt({ id: 'a', value: 420 })], NOW)
    expect(changes.get('a')).toBe('worse')
  })

  it('marks a repeat at the same value as happening again', () => {
    const { changes } = diffArrivals(seenAs('a', { value: 300, count: 1 }), [issueAt({ id: 'a', count: 2 })], NOW)
    expect(changes.get('a')).toBe('again')
  })

  it('leaves an unchanged issue alone and remembers it for next time', () => {
    const { changes, seen } = diffArrivals(seenAs('a', { value: 300, count: 1 }), [issueAt({ id: 'a' })], NOW)
    expect(changes.size).toBe(0)
    expect(seen.get('a')).toEqual({ value: 300, count: 1 })
  })
})
