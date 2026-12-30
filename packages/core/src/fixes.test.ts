import type { Issue } from '@quicktrace/protocol'
import { describe, expect, it } from 'vitest'
import { buildFixes } from './fixes'

let seq = 0
const issue = (over: Partial<Issue>): Issue =>
  ({
    id: `i${++seq}`,
    fingerprint: `f${seq}`,
    kind: 'slow-interaction',
    title: 'x',
    value: 100,
    unit: 'ms',
    threshold: { needsImprovement: 200, poor: 500 },
    severity: 'poor',
    page: '/board',
    details: {},
    firstSeen: 0,
    lastSeen: 0,
    count: 1,
    ...over,
  }) as Issue

const location = (file: string, line: number) => ({ file, line, column: 1 })

describe('buildFixes', () => {
  it('merges a slow click with the reflow inside its handler, cause first', () => {
    const click = issue({
      kind: 'slow-interaction',
      value: 832,
      details: { event: 'click' },
      element: { selector: 'button', label: 'button "Arrange tiles"' } as Issue['element'],
      profile: [
        { functionName: 'arrange', samples: 70, totalMs: 700, selfMs: 700, source: location('src/Board.vue', 9) },
      ],
    })
    const reflow = issue({
      kind: 'forced-reflow',
      value: 787,
      threshold: { needsImprovement: 10, poor: 30 },
      details: { layoutReads: 900 },
      callSite: { functionName: 'Board.arrange', source: location('src/Board.vue', 13) },
    })
    const [fix, ...rest] = buildFixes([click, reflow])
    expect(rest).toHaveLength(0)
    expect(fix!.primary).toBe(reflow)
    expect(fix!.issues).toEqual([reflow, click])
    expect(fix!.action).toBe('Batch the layout reads in `arrange()`')
    expect(fix!.why).toBe('makes the click on button "Arrange tiles" take 832ms')
    expect(fix!.payoff).toEqual({ value: '−787ms', per: 'per click' })
  })

  it('merges oversized images drawn by one line of code', () => {
    const element = { selector: 'img', label: 'img', source: location('src/ProductCard.tsx', 15) } as Issue['element']
    const image = (name: string) =>
      issue({ kind: 'oversized-image', unit: 'ratio', value: 7, resourceURL: name, element })
    const fixes = buildFixes([image('/a.png'), image('/b.png'), image('/c.png')])
    expect(fixes.map((fix) => fix.action)).toEqual(['Serve 3 images at their display size'])
  })

  it('merges a heavy image with it being oversized and estimates the bytes saved', () => {
    const url = 'http://localhost/harbor-hero.png'
    const heavy = issue({
      kind: 'heavy-resource',
      value: 3_400_000,
      unit: 'bytes',
      resourceURL: url,
      details: { type: 'image' },
      threshold: { needsImprovement: 250_000, poor: 1_000_000 },
    })
    const over = issue({
      kind: 'oversized-image',
      value: 15,
      unit: 'ratio',
      severity: 'poor',
      resourceURL: url,
      details: { displayedSize: '420×210', devicePixelRatio: 1 },
      threshold: { needsImprovement: 2, poor: 4 },
    })
    const [fix] = buildFixes([over, heavy])
    expect(fix!.primary).toBe(heavy)
    expect(fix!.issues).toHaveLength(2)
    expect(fix!.action).toBe('Resize and compress `harbor-hero.png`')
    expect(fix!.why).toBe('3.4MB, shown 15× smaller')
    expect(fix!.payoff.value).toBe('−3.4MB')
    expect(fix!.payoff.per).toMatch(/s on slow 4G$/)
  })

  it('orders poor fixes before needs-improvement ones', () => {
    const minor = issue({
      kind: 'layout-shift',
      value: 0.06,
      unit: 'score',
      severity: 'needs-improvement',
      threshold: { needsImprovement: 0.05, poor: 0.1 },
      details: { verticalMovePx: 40 },
    })
    const major = issue({
      kind: 'long-frame',
      value: 160,
      threshold: { needsImprovement: 50, poor: 150 },
      details: { frameDuration: 210 },
    })
    expect(buildFixes([minor, major]).map((fix) => fix.primary)).toEqual([major, minor])
  })
})

describe('buildFixes across pages', () => {
  it('groups the same function on two pages into one fix', () => {
    const at = (page: string) =>
      issue({
        kind: 'long-frame',
        page,
        value: 150,
        threshold: { needsImprovement: 50, poor: 150 },
        details: { frameDuration: 200 },
        callSite: { functionName: 'crunch', source: location('src/Analytics.vue', 8) },
      })
    const fixes = buildFixes([at('/analytics'), at('/')])
    expect(fixes).toHaveLength(1)
    expect(fixes[0]!.issues).toHaveLength(2)
  })
})
