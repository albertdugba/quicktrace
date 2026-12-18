import type { Issue } from '@quicktrace/protocol'
import { describe, expect, it } from 'vitest'
import { diagnose, type Finding } from './diagnose'
import { aHotFrame, anIssue, location } from './test-factories'

const texts = (findings: Finding[]) => findings.map((finding) => (typeof finding === 'string' ? finding : finding.text))

describe('diagnose: slow interactions', () => {
  const click = (details: Issue['details']) =>
    anIssue({ kind: 'slow-interaction', value: 300, details: { event: 'click', ...details } })

  it('names the phase that took most of the time, with its share', () => {
    const findings = texts(diagnose(click({ inputDelay: 10, processing: 240, presentationDelay: 50 })))
    expect(findings).toContain('**Processing is 80% of it**: the event handlers themselves are the bottleneck.')
  })

  it('blames a busy main thread when input delay dominates', () => {
    const findings = texts(diagnose(click({ inputDelay: 250, processing: 20, presentationDelay: 30 })))
    expect(findings.some((finding) => finding.startsWith('**Input delay is 83% of it**'))).toBe(true)
  })

  it('lists where the time went in app code, skipping libraries', () => {
    const issue = anIssue({
      details: { processing: 200 },
      profile: [aHotFrame({ functionName: 'crunch', totalMs: 180, source: location('src/lib/data.ts', 8) })],
    })
    const hot = diagnose(issue).find(
      (finding) => typeof finding !== 'string' && finding.text.startsWith('Where the time went'),
    )
    expect(hot).toEqual({
      text: 'Where the time went in your code:',
      items: ['`crunch()` · **180ms** · `src/lib/data.ts:8`'],
    })
  })
})

describe('diagnose: forced reflow', () => {
  it('counts layout reads and calls repeated ones thrashing', () => {
    const issue = anIssue({
      kind: 'forced-reflow',
      value: 80,
      details: { layoutReads: 40, readVia: 'offsetHeight', avgReadMs: 2 },
      callSite: { functionName: 'arrange', source: location('src/Board.tsx', 13) },
    })
    const findings = texts(diagnose(issue))
    expect(findings[0]).toBe(
      '**40 layout reads** via `offsetHeight` in `arrange()` (`src/Board.tsx:13`), averaging 2ms each: **80ms** of synchronous layout in total.',
    )
    expect(findings[1]).toContain('layout thrashing')
  })

  it('writes large counts and times the way people read them', () => {
    const issue = anIssue({
      kind: 'forced-reflow',
      value: 20_096,
      details: { layoutReads: 24_300, readVia: 'offsetHeight', avgReadMs: 0.83 },
    })
    const [first] = texts(diagnose(issue))
    expect(first).toContain('**24,300 layout reads**')
    expect(first).toContain('**20.1s** of synchronous layout')
  })

  it('names the measured element by its last selector step', () => {
    const issue = anIssue({
      kind: 'forced-reflow',
      details: { layoutReads: 2, readVia: 'offsetHeight', avgReadMs: 2 },
      element: { selector: 'div.shell > main > div.tile:nth-of-type(1)', tagName: 'div', label: 'div' },
    })
    expect(texts(diagnose(issue))).toContain('The element being measured was `div.tile:nth-of-type(1)`.')
  })

  it('points at framework hooks when no app code was sampled', () => {
    const issue = anIssue({ kind: 'forced-reflow', value: 40, details: { runningInside: 'react-dom' } })
    expect(texts(diagnose(issue)).at(-1)).toContain('`useLayoutEffect`')
  })
})

describe('diagnose: slow renders', () => {
  it('describes an update by the component whose state changed', () => {
    const issue = anIssue({
      kind: 'slow-render',
      value: 120,
      details: { cause: 'state', componentsRendered: 10_001 },
      renders: [
        { component: 'Search', count: 1, selfMs: 2, reasons: ['state'], isTrigger: true },
        { component: 'Row', count: 10_000, selfMs: 110, reasons: ['context'] },
      ],
    })
    const findings = texts(diagnose(issue))
    expect(findings[0]).toBe('A state change in `<Search>` re-rendered **10,001 components** in **120ms**.')
    expect(findings[1]).toBe('The costliest part was `<Row>` ×10,000: 110ms.')
  })

  it('suggests startTransition for user-blocking updates', () => {
    const issue = anIssue({ kind: 'slow-render', details: { priority: 'user-blocking', componentsRendered: 1 } })
    expect(texts(diagnose(issue)).some((finding) => finding.includes('`startTransition`'))).toBe(true)
  })
})

describe('diagnose: loading', () => {
  it('suggests the width an oversized image should be served at', () => {
    const issue = anIssue({
      kind: 'oversized-image',
      value: 100,
      unit: 'ratio',
      details: { naturalSize: '2400×1600', displayedSize: '240×160', suggestedWidth: 480 },
    })
    expect(texts(diagnose(issue))).toContain('A **480px-wide** version would look identical here.')
  })

  it('names the cause of a layout shift when it was seen being inserted', () => {
    const issue = anIssue({
      kind: 'layout-shift',
      unit: 'score',
      details: { verticalMovePx: 120, movedElements: 1, atMs: 900 },
      element: { selector: 'article', label: 'article' } as Issue['element'],
      culprit: { selector: '.promo', component: 'Promo', source: location('src/News.tsx', 18) } as Issue['culprit'],
    })
    expect(texts(diagnose(issue))).toEqual([
      '`article` moved **120px down**, 900ms after the page started loading.',
      'The cause: `<Promo>` (`.promo`) at `src/News.tsx:18` was inserted above it just before the shift, with no space reserved for it.',
    ])
  })
})
