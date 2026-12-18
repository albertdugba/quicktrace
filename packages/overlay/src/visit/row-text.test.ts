import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { isFilePart, metaOf, overBudget, subjectOf } from './row-text'

describe('subjectOf', () => {
  it('leads a slow interaction with the control it happened on', () => {
    const element = { selector: '#save', tagName: 'button', label: 'button "Save settings"' }
    expect(subjectOf(anIssue({ kind: 'slow-interaction', element, details: { event: 'click' } }))).toBe(
      'Click on “Save settings”',
    )
    expect(subjectOf(anIssue({ kind: 'slow-interaction', element, details: { event: 'keydown' } }))).toBe(
      'Typing in “Save settings”',
    )
  })
})

describe('overBudget', () => {
  const budget = { needsImprovement: 250_000, poor: 1_000_000 }

  it('says how many budgets a large value is worth', () => {
    expect(overBudget(anIssue({ unit: 'bytes', value: 4_500_000, threshold: budget }))).toBe('18× budget')
    expect(overBudget(anIssue({ unit: 'ms', value: 712, threshold: { needsImprovement: 100, poor: 300 } }))).toBe(
      '7.1× budget',
    )
  })

  it('uses the same multiple below double and for layout shift scores', () => {
    expect(overBudget(anIssue({ unit: 'ms', value: 280, threshold: { needsImprovement: 200, poor: 500 } }))).toBe(
      '1.4× budget',
    )
    expect(overBudget(anIssue({ unit: 'score', value: 0.25, threshold: { needsImprovement: 0.1, poor: 0.25 } }))).toBe(
      '2.5× budget',
    )
  })

  it('shows the budget itself for ratios, where "× budget" would read oddly', () => {
    expect(overBudget(anIssue({ unit: 'ratio', value: 6.3, threshold: { needsImprovement: 2, poor: 4 } }))).toBe(
      'budget 2×',
    )
  })
})

describe('metaOf', () => {
  it('says "on load" for downloads and drops a location that repeats the subject', () => {
    const blocking = anIssue({ kind: 'render-blocking', resourceURL: '/blocking.css' })
    expect(metaOf(blocking, 27, 0)).toEqual(['Render-blocking', 'on load'])
  })

  it('does not repeat the kind when there is no code location', () => {
    expect(metaOf(anIssue({ kind: 'long-frame' }), 8900, 0)).toEqual(['Long frame', 'at 8.9s'])
  })

  it('dates later problems in seconds', () => {
    expect(metaOf(anIssue({ kind: 'forced-reflow' }), 8900, 0)[1]).toBe('at 8.9s')
  })

  it('gives the time of a download that arrived after the page loaded', () => {
    expect(metaOf(anIssue({ kind: 'oversized-image' }), 18100, 0)[1]).toBe('at 18.1s')
  })
})

describe('isFilePart', () => {
  it('reads a file with a line number as a file', () => {
    expect(isFilePart('main.tsx:24')).toBe(true)
  })

  it('reads a stylesheet name as a file', () => {
    expect(isFilePart('storefront.css')).toBe(true)
  })

  it('does not read a time or a kind as a file', () => {
    expect(isFilePart('at 1.2s')).toBe(false)
    expect(isFilePart('Forced reflow')).toBe(false)
  })
})
