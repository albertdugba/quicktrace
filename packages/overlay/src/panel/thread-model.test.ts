import type { ThreadFrame } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { buildStrip, centreOf, holds, issuesIn } from './thread-model'

function aFrame(overrides: Partial<ThreadFrame> = {}): ThreadFrame {
  return { start: 1000, duration: 100, blocking: 50, page: '/', slices: [], causes: [], ...overrides }
}

describe('issuesIn', () => {
  it('ties a frame to the issue that happened during it', () => {
    const issue = anIssue({ at: { start: 1020, end: 1080 } })

    expect(issuesIn(aFrame(), [issue])).toEqual([issue])
  })

  it('ties a frame to an earlier occurrence core tagged it with', () => {
    const issue = anIssue({ fingerprint: '/|reflow', at: { start: 9000, end: 9100 } })

    expect(issuesIn(aFrame({ causes: ['/|reflow'] }), [issue])).toEqual([issue])
  })

  it('ignores issues from another page', () => {
    const issue = anIssue({ page: '/other', at: { start: 1020, end: 1080 } })

    expect(issuesIn(aFrame(), [issue])).toEqual([])
  })

  it('puts the poor issue first when two overlap the frame', () => {
    const mild = anIssue({ value: 900, at: { start: 1000, end: 1100 } })
    const poor = anIssue({ severity: 'poor', value: 300, at: { start: 1000, end: 1100 } })

    expect(issuesIn(aFrame(), [mild, poor])).toEqual([poor, mild])
  })
})

describe('buildStrip', () => {
  it('shows only the frames on the chosen route', () => {
    const frames = [aFrame({ page: '/a' }), aFrame({ page: '/b', start: 2000 })]

    expect(buildStrip(frames, [], '/b').blocks.map((block) => block.frame.page)).toEqual(['/b'])
  })

  it('places script and forced-layout spans as fractions of the frame', () => {
    const slice = { label: 'arrange()', kind: 'script' as const, offset: 10, duration: 80, forcedLayout: 60 }

    const [block] = buildStrip([aFrame({ slices: [slice] })], [], 'all').blocks

    expect(block?.work[0]).toMatchObject({ left: 0.1, width: 0.8 })
    expect(block?.forced[0]).toMatchObject({ left: 0.1, width: 0.8, share: 0.75 })
  })

  it('places frames on a time axis, squeezing long idle gaps', () => {
    const frames = [aFrame({ start: 1000 }), aFrame({ start: 1150 }), aFrame({ start: 9000 })]

    const { blocks } = buildStrip(frames, [], 'all')

    // 100 + 50 idle + 100 + 80 squeezed + 100 = 430
    expect(blocks.map((right) => Math.round(right.left * 430))).toEqual([0, 150, 330])
    expect(blocks.map((right) => right.afterBreak)).toEqual([false, false, true])
  })

  it('leaves room for idle time while there are only a few frames', () => {
    expect(buildStrip([aFrame()], [], 'all').fill).toBeLessThan(1)
  })
})

describe('holds', () => {
  it('matches a selected issue that is not the worst one in its frame', () => {
    const reflow = anIssue({ value: 900, at: { start: 1000, end: 1100 } })
    const click = anIssue({ severity: 'poor', at: { start: 1000, end: 1100 } })

    const [block] = buildStrip([aFrame()], [reflow, click], 'all').blocks

    expect(block && holds(block, reflow)).toBe(true)
  })
})

describe('centreOf', () => {
  it('finds the middle of a block along the track', () => {
    const { blocks } = buildStrip([aFrame({ duration: 100 }), aFrame({ start: 1100, duration: 100 })], [], 'all')

    expect(centreOf(blocks, 1)).toBeCloseTo(0.75)
  })
})
