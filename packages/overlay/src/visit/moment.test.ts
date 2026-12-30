import type { TimelineSnapshot } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { interactionDuring, momentOf, sinceVisitStart } from './moment'

const aTimeline = (overrides: Partial<TimelineSnapshot> = {}): TimelineSnapshot => ({
  interactions: [],
  shifts: [],
  loads: [],
  ...overrides,
})

const aClick = (start: number, duration: number) => ({
  start,
  duration,
  gesture: 'click',
  label: 'button "Resize boxes"',
})

describe('momentOf', () => {
  it('dates a download issue by when its file started loading', () => {
    const timeline = aTimeline({
      loads: [
        {
          url: '/hero.png',
          name: 'hero.png',
          type: 'image',
          start: 120,
          end: 900,
          bytes: 4e6,
          isRenderBlocking: false,
        },
      ],
    })
    expect(momentOf(anIssue({ kind: 'heavy-resource', resourceURL: '/hero.png?v=1' }), timeline)).toBe(120)
  })

  it('prefers the time the collector recorded', () => {
    expect(momentOf(anIssue({ at: { start: 8900, end: 9100 } }), aTimeline())).toBe(8900)
  })
})

describe('sinceVisitStart', () => {
  it('counts seconds from the start of the visit', () => {
    expect(sinceVisitStart(8900, 0)).toBe('8.9s')
    expect(sinceVisitStart(3000, 1000)).toBe('2.0s')
  })

  it('says nothing about moments before the visit', () => {
    expect(sinceVisitStart(500, 1000)).toBeUndefined()
  })
})

describe('interactionDuring', () => {
  it('finds the click an issue happened inside', () => {
    const click = aClick(8880, 250)
    expect(interactionDuring({ start: 8900, end: 9100 }, [aClick(1000, 60), click])).toBe(click)
  })

  it('finds nothing when the issue came on its own', () => {
    expect(interactionDuring({ start: 5000, end: 5100 }, [aClick(1000, 60)])).toBeUndefined()
  })
})
