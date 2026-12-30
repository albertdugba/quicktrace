import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { flightFrames } from './fly'
import { dockStyle, nearestCorner, panelStyle, sidesOf } from './layout'
import { byUrgency, lightOf, moodOf } from './mood'

const calm = { isInspecting: false, isCelebrating: false, isScanning: false, isAsleep: false, unseen: [] }

describe('moodOf', () => {
  it('is idle when nothing is going on', () => {
    expect(moodOf(calm)).toBe('idle')
  })

  it('puts what you are doing before what is new', () => {
    expect(moodOf({ ...calm, isInspecting: true, unseen: [anIssue({ severity: 'poor' })] })).toBe('inspecting')
  })

  it('is severe for an unseen poor issue, alert for a milder one', () => {
    expect(moodOf({ ...calm, unseen: [anIssue({ severity: 'poor' })] })).toBe('severe')
    expect(moodOf({ ...calm, unseen: [anIssue()] })).toBe('alert')
  })

  it('only sleeps when nothing else applies', () => {
    expect(moodOf({ ...calm, isAsleep: true, isScanning: true })).toBe('scanning')
    expect(moodOf({ ...calm, isAsleep: true })).toBe('sleeping')
  })
})

describe('lightOf', () => {
  it('reflects the worst issue on the page', () => {
    expect(lightOf([])).toBe('good')
    expect(lightOf([anIssue()])).toBe('warn')
    expect(lightOf([anIssue(), anIssue({ severity: 'poor' })])).toBe('poor')
  })
})

describe('byUrgency', () => {
  it('sorts poor issues first, then the most recent', () => {
    const old = anIssue({ lastSeen: 1 })
    const recent = anIssue({ lastSeen: 9 })
    const poor = anIssue({ severity: 'poor', lastSeen: 0 })
    expect([old, recent, poor].sort(byUrgency)).toEqual([poor, recent, old])
  })
})

describe('layout', () => {
  const viewport = { width: 1000, height: 800 }

  it('snaps a dropped dock to the corner its centre is nearest', () => {
    expect(nearestCorner({ x: 10, y: 10 }, viewport)).toBe('top-left')
    expect(nearestCorner({ x: 900, y: 700 }, viewport)).toBe('bottom-right')
  })

  it('pins the dock to its corner, or follows the pointer while dragged', () => {
    expect(dockStyle(sidesOf('bottom-left'), null)).toEqual({ bottom: '16px', left: '16px' })
    expect(dockStyle(sidesOf('bottom-left'), { x: 5, y: 6 })).toEqual({ left: '5px', top: '6px' })
  })

  it('keeps a top panel clear of the dock', () => {
    expect(panelStyle(sidesOf('top-right'), {}).top).toBe('80px')
    expect(panelStyle(sidesOf('bottom-right'), {}).bottom).toBe('16px')
  })

  it('applies a size the user chose', () => {
    expect(panelStyle(sidesOf('bottom-left'), { width: 500, height: 600 })).toMatchObject({
      '--qt-w': '500px',
      '--qt-h': '600px',
    })
  })
})

describe('flightFrames', () => {
  const rect = (left: number, top: number, width: number) => ({ left, top, width, height: width }) as DOMRect

  it('starts centred on the origin and lands in place, arcing up through the middle', () => {
    const frames = flightFrames(rect(100, 500, 64), rect(0, 100, 84), false)
    expect(frames[0]!.transform).toBe(`translate(90px, 390px) scale(${64 / 84})`)
    expect(frames[1]!.transform).toMatch(/^translate\(45px, 177px\)/)
    expect(frames[2]!.transform).toBe('none')
  })

  it('plays the same path backwards on the way home', () => {
    const out = flightFrames(rect(100, 500, 64), rect(0, 100, 84), false)
    const back = flightFrames(rect(100, 500, 64), rect(0, 100, 84), true)
    expect(back.map((frame) => frame.transform)).toEqual(out.map((frame) => frame.transform).reverse())
  })
})
