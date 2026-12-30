import type { TimelineInteraction } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { aFixCheck, anIssue, aThreadFrame } from '../../test-factories'
import { buildMoments, freezeAround, leadIssues, type MomentInput } from './moments'

const typing: TimelineInteraction = {
  start: 9000,
  duration: 200,
  gesture: 'keypress',
  label: 'input "Search"',
  selector: '#search',
}

const input = (overrides: Partial<MomentInput> = {}): MomentInput => ({
  issues: [],
  frames: [],
  fixChecks: [],
  route: '/',
  page: '/',
  visitStart: 0,
  timeline: { interactions: [typing], shifts: [], loads: [] },
  ...overrides,
})

const anOpeningIssue = (firstSeen = 100) =>
  anIssue({ kind: 'long-frame', fingerprint: 'opening', at: { start: 500, end: 700 }, firstSeen })
const aTypingIssue = (firstSeen = 200) =>
  anIssue({ kind: 'forced-reflow', fingerprint: 'typing', at: { start: 9050, end: 9150 }, firstSeen })

describe('buildMoments', () => {
  it('puts the moment with the newest issue first', () => {
    const moments = buildMoments(input({ issues: [anOpeningIssue(), aTypingIssue()] }))
    expect(moments.map((moment) => moment.name)).toEqual(['Typing in “Search”', 'Opening /'])
  })

  it('does not move a moment up for an issue its fix clears somewhere else', () => {
    const element = {
      selector: 'img',
      tagName: 'img',
      label: 'img',
      source: { file: '/src/Card.tsx', line: 15, column: 1 },
    }
    const image = (firstSeen: number, start: number) =>
      anIssue({ kind: 'oversized-image', element, firstSeen, at: { start, end: start + 50 } })
    const moments = buildMoments(input({ issues: [image(100, 500), aTypingIssue(200), image(300, 9060)] }))
    expect(moments.map((moment) => moment.name)).toEqual(['Typing in “Search”', 'Opening /'])
  })

  it('says how long the page froze, leaving out time a frame only waited', () => {
    const slices = [{ label: 'work', kind: 'script' as const, offset: 0, duration: 160, forcedLayout: 0 }]
    const frame = aThreadFrame({ start: 9000, duration: 900, blocking: 100, causes: ['typing'], slices })
    const [moment] = buildMoments(input({ issues: [aTypingIssue()], frames: [frame] }))
    expect(moment?.cost).toMatchObject({ verb: 'froze', ms: 160 })
  })

  it('leads with the fixes that shorten the freeze', () => {
    const at = { start: 9100, end: 9200 }
    const image = anIssue({ kind: 'oversized-image', resourceURL: '/a.png', severity: 'poor', value: 9000, at })
    const reflow = aTypingIssue()
    const frames = [aThreadFrame({ start: 9000, causes: ['typing'] })]
    expect(leadIssues(buildMoments(input({ issues: [image, reflow], frames })))).toEqual([reflow, image])
  })

  it('shows the last go, and what it was, once a fix is proved', () => {
    const trigger = { type: 'interaction', selector: '#search', label: 'input "Search"', gesture: 'keypress' } as const
    const frames = [
      aThreadFrame({ start: 9000, duration: 230, blocking: 180, causes: ['typing'] }),
      aThreadFrame({ start: 30_000, duration: 140, blocking: 90, causes: ['typing'] }),
    ]
    const fixChecks = [aFixCheck({ trigger })]
    const [moment] = buildMoments(input({ issues: [aTypingIssue()], frames, fixChecks }))
    expect(moment?.cost).toMatchObject({ ms: 140, was: 230 })
  })

  it('keeps a proved fix in view, but not one still waiting', () => {
    const fixChecks = [aFixCheck(), aFixCheck({ id: 'other', status: 'waiting' })]
    const [moment] = buildMoments(input({ fixChecks }))
    expect(moment?.proved.map((check) => check.id)).toEqual(['checked'])
  })

  it('folds two fixes that ask for the same change on the same line', () => {
    const source = { file: '/src/Reports.tsx', line: 12, column: 1 }
    const render = { kind: 'slow-render', component: 'Reports', callSite: { functionName: 'Reports', source } } as const
    const at = { start: 500, end: 700 }
    const issues = [
      anIssue({ ...render, at, details: { cause: 'mount' } }),
      anIssue({ ...render, at, details: { cause: 'mount' } }),
    ]
    expect(leadIssues(buildMoments(input({ issues })))).toHaveLength(1)
  })
})

describe('freezeAround', () => {
  it('ignores a freeze too short to contain the issue', () => {
    const render = anIssue({ kind: 'slow-render', fingerprint: 'render', value: 543 })
    expect(freezeAround(render, [aThreadFrame({ duration: 158, blocking: 108, causes: ['render'] })])).toBeUndefined()
  })
})
