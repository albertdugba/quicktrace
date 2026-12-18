import type { FixCheck, TimelineSnapshot } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { groupIssues, visibleIssues } from './issue-groups'
import { interactionDuring, interactionPhrase, momentOf, sinceVisitStart } from './moment'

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

const aCheck = (overrides: Partial<FixCheck>): FixCheck => ({
  id: 'qt_x',
  fingerprint: 'f',
  kind: 'slow-interaction',
  title: 'Slow click',
  page: '/',
  unit: 'ms',
  threshold: { needsImprovement: 200, poor: 500 },
  before: 376,
  status: 'fixed',
  trigger: { type: 'load' },
  startedAt: 0,
  ...overrides,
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
    expect(interactionPhrase(click)).toBe('right after you clicked “Resize boxes”')
  })

  it('finds nothing when the issue came on its own', () => {
    expect(interactionDuring({ start: 5000, end: 5100 }, [aClick(1000, 60)])).toBeUndefined()
  })
})

describe('groupIssues', () => {
  it('nests a slow click under the layout thrashing in its handler', () => {
    const source = { file: '/src/main.ts', line: 41, column: 1 }
    const where = { ...source, functionName: 'resizeBoxes', source }
    const reflow = anIssue({
      kind: 'forced-reflow',
      callSite: where,
      value: 212,
      threshold: { needsImprovement: 10, poor: 50 },
    })
    const click = anIssue({ kind: 'slow-interaction', callSite: where, value: 248 })
    const [respond] = groupIssues([click, reflow], [], '/')
    expect(respond!.rows).toEqual([{ type: 'issue', issue: reflow, symptoms: [click], repeats: [] }])
    expect(visibleIssues([respond!])).toEqual([reflow, click])
  })

  it('folds rows that read the same into one, led by the worst', () => {
    const source = { file: '/src/Reports.tsx', line: 12, column: 1 }
    const where = { functionName: 'Reports', source, ...source }
    const mount = anIssue({
      kind: 'slow-render',
      component: 'Reports',
      callSite: where,
      value: 31,
      details: { cause: 'mount' },
    })
    const update = anIssue({
      kind: 'slow-render',
      component: 'Reports',
      callSite: where,
      value: 44,
      details: { cause: 'state' },
    })
    const [respond] = groupIssues([mount, update], [], '/')
    expect(respond!.rows).toHaveLength(1)
    expect(respond!.rows[0]).toMatchObject({ issue: update, repeats: [mount] })
  })

  it('puts downloads under slow to load and shifts under page moved', () => {
    const groups = groupIssues(
      [anIssue({ kind: 'layout-shift', unit: 'score' }), anIssue({ kind: 'render-blocking', resourceURL: '/a.css' })],
      [],
      '/',
    )
    expect(groups.map((group) => group.label)).toEqual(['Slow to load', 'Page moved'])
  })

  it('puts the newest issue first, and its group above the others', () => {
    const blocking = anIssue({ kind: 'render-blocking', resourceURL: '/a.css', firstSeen: 100 })
    const image = anIssue({ kind: 'oversized-image', resourceURL: '/b.png', unit: 'ratio', firstSeen: 300 })
    const click = anIssue({ kind: 'slow-interaction', firstSeen: 200 })
    const groups = groupIssues([blocking, click, image], [], '/')
    expect(groups.map((group) => group.label)).toEqual(['Slow to load', 'Slow to respond'])
    expect(visibleIssues(groups)).toEqual([image, blocking, click])
  })

  it('brings a cause back to the top when a new symptom joins it', () => {
    const source = { file: '/src/main.ts', line: 41, column: 1 }
    const where = { ...source, functionName: 'resizeBoxes', source }
    const reflow = anIssue({ kind: 'forced-reflow', callSite: where, firstSeen: 100 })
    const render = anIssue({ kind: 'slow-render', firstSeen: 200 })
    const click = anIssue({ kind: 'slow-interaction', callSite: where, firstSeen: 300 })
    const [respond] = groupIssues([reflow, render, click], [], '/')
    expect(visibleIssues([respond!])).toEqual([reflow, click, render])
  })

  it('keeps an issue proved fixed in view after it leaves the store', () => {
    const [group] = groupIssues([], [aCheck({ status: 'fixed' }), aCheck({ id: 'qt_y', status: 'waiting' })], '/')
    expect(group!.rows).toEqual([{ type: 'fixed', check: expect.objectContaining({ id: 'qt_x' }) }])
  })
})
