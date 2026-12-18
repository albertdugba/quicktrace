import type { ThreadFrame, TimelineSnapshot } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { anIssue } from '../../test-factories'
import { axisLabels } from './axis-labels'
import { buildAxis } from './track-axis'
import { buildTrack } from './track-model'

const aTimeline = (overrides: Partial<TimelineSnapshot> = {}): TimelineSnapshot => ({
  interactions: [],
  shifts: [],
  loads: [],
  ...overrides,
})

const aFrame = (overrides: Partial<ThreadFrame> = {}): ThreadFrame => ({
  start: 1000,
  duration: 120,
  blocking: 70,
  page: '/',
  slices: [],
  causes: [],
  ...overrides,
})

const aClick = (start: number, duration: number) => ({ start, duration, gesture: 'click', label: 'button "Save"' })

const input = (overrides: Partial<Parameters<typeof buildTrack>[0]> = {}) => ({
  issues: [],
  timeline: aTimeline(),
  frames: [],
  visitStart: 0,
  page: '/',
  ...overrides,
})

describe('buildTrack', () => {
  it('links a long frame to the issue it caused and takes its severity', () => {
    const issue = anIssue({ kind: 'long-frame', fingerprint: 'loop', severity: 'poor', title: 'Main thread blocked' })
    const track = buildTrack(input({ issues: [issue], frames: [aFrame({ causes: ['loop'] })] }))
    expect(track.marks).toEqual([
      expect.objectContaining({
        lane: 'thread',
        tone: 'poor',
        issueId: issue.id,
        label: 'Main thread blocked · 120ms',
      }),
    ])
  })

  it('names a click by its button and links the slow interaction inside it', () => {
    const issue = anIssue({ kind: 'slow-interaction', at: { start: 2010, end: 2400 } })
    const track = buildTrack(input({ issues: [issue], timeline: aTimeline({ interactions: [aClick(2000, 400)] }) }))
    expect(track.marks[0]).toMatchObject({ lane: 'input', label: 'Click on Save · 400ms', issueId: issue.id })
  })

  it('leaves out what happened before the visit and loads nobody needs to see', () => {
    const track = buildTrack(
      input({
        visitStart: 5000,
        frames: [aFrame({ start: 1000 })],
        timeline: aTimeline({
          loads: [
            { url: '/a.js', name: 'a.js', type: 'script', start: 6000, end: 6100, bytes: 10, isRenderBlocking: false },
          ],
        }),
      }),
    )
    expect(track.marks).toEqual([])
  })

  it('keeps frames from other pages off this visit', () => {
    const track = buildTrack(input({ frames: [aFrame({ page: '/other' })] }))
    expect(track.marks).toEqual([])
  })
})

describe('buildAxis', () => {
  it('squeezes a long idle gap so both bursts keep most of the width', () => {
    const track = buildTrack(
      input({ frames: [aFrame({ start: 100, duration: 200 }), aFrame({ start: 60_000, duration: 200 })] }),
    )
    const axis = buildAxis(track)
    expect(axis.breaks).toHaveLength(1)
    const idleShare = axis.place(59_750) - axis.place(550)
    expect(idleShare).toBeLessThan(0.25)
  })

  it('places times in order from 0 to 1', () => {
    const track = buildTrack(input({ frames: [aFrame({ start: 100 }), aFrame({ start: 9000 })] }))
    const axis = buildAxis(track)
    const places = [0, 100, 220, 5000, 9000, track.end].map(axis.place)
    expect(places).toEqual([...places].sort((left, right) => left - right))
    expect(places[0]).toBe(0)
    expect(places.at(-1)).toBe(1)
  })
})

describe('axisLabels', () => {
  it('shares one label between paints that land together', () => {
    const track = buildTrack(
      input({ frames: [aFrame({ start: 100 })], timeline: aTimeline({ firstPaint: 300, largestPaint: 320 }) }),
    )
    const texts = axisLabels(track, buildAxis(track)).map((label) => label.text)
    expect(texts).toContain('First paint · LCP')
  })

  it('drops a break time that would print over a paint', () => {
    const track = buildTrack(input({ frames: [aFrame({ start: 100 }), aFrame({ start: 9000 })] }))
    const labels = axisLabels(track, buildAxis(track))
    const places = labels.map((label) => label.at)
    for (let index = 1; index < places.length; index++) {
      expect(places[index]! - places[index - 1]!).toBeGreaterThanOrEqual(0.08)
    }
  })
})
