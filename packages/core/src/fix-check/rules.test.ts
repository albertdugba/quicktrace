import type { FixCheck } from '@quicktrace/protocol'
import { describe, expect, it } from 'vitest'
import type { Measurement } from '../store'
import { anIssue } from '../test-factories'
import { describeFixCheck } from './describe'
import {
  applyMeasurement,
  measures,
  type PageSignals,
  SETTLE_AFTER_INTERACTION_MS,
  SETTLE_AFTER_LOAD_MS,
  settleByAbsence,
  startCheck,
  triggerFor,
} from './rules'

const button = { selector: '#arrange', tagName: 'BUTTON', label: 'button "Arrange"' }

const signals = (overrides: Partial<PageSignals> = {}): PageSignals => ({
  now: 10_000,
  page: '/',
  loadedAt: 0,
  visibleSince: 0,
  interactions: [],
  ...overrides,
})

const aCheck = (overrides: Partial<FixCheck> = {}): FixCheck => ({
  ...startCheck(anIssue({ value: 800 }), 1000),
  ...overrides,
})

describe('triggerFor', () => {
  it('waits for a reload for load-time problems', () => {
    expect(triggerFor(anIssue({ kind: 'slow-lcp' }))).toEqual({ type: 'load' })
  })

  it('waits for the same gesture on the same element for a slow interaction', () => {
    const issue = anIssue({ kind: 'slow-interaction', element: button, details: { event: 'click' } })
    expect(triggerFor(issue)).toEqual({
      type: 'interaction',
      selector: '#arrange',
      label: 'button "Arrange"',
      gesture: 'click',
    })
  })

  it('estimates how often a repeating problem recurs', () => {
    const issue = anIssue({ kind: 'long-frame', count: 5, firstSeen: 0, lastSeen: 4000 })
    expect(triggerFor(issue)).toEqual({ type: 'recurring', everyMs: 1000 })
  })

  it('waits for the gesture that was running when the problem happened, even if it repeated', () => {
    const issue = anIssue({ kind: 'forced-reflow', count: 3, firstSeen: 0, lastSeen: 1400 })
    const during = { selector: '#arrange', label: 'button "Arrange"', gesture: 'click' }
    expect(triggerFor(issue, during)).toEqual({ type: 'interaction', ...during })
  })

  it('waits for a reload for a one-off that happened while the page loaded', () => {
    const issue = anIssue({ kind: 'long-frame', at: { start: 1200, end: 1400 } })
    expect(triggerFor(issue)).toEqual({ type: 'load' })
  })

  it('treats a one-off outside any interaction as one the developer has to repeat', () => {
    const issue = anIssue({ kind: 'forced-reflow', element: button })
    expect(triggerFor(issue)).toEqual({ type: 'repeat', label: 'button "Arrange"' })
  })
})

describe('applyMeasurement', () => {
  it('fixes a waiting check when the problem is measured within budget', () => {
    const check = applyMeasurement(aCheck(), 40, 2000)
    expect(check).toMatchObject({ status: 'fixed', evidence: 'measured', after: 40 })
  })

  it('marks the check still slow when the problem is measured over budget', () => {
    expect(applyMeasurement(aCheck(), 600, 2000)).toMatchObject({ status: 'still-slow', after: 600 })
  })

  it('ignores measurements from before the check started', () => {
    expect(applyMeasurement(aCheck(), 40, 500).status).toBe('waiting')
  })

  it('counts a related report over budget against the fix', () => {
    expect(applyMeasurement(aCheck(), 600, 2000, 'related')).toMatchObject({ status: 'still-slow', after: 600 })
  })

  it('does not count a related report within budget as the fix', () => {
    expect(applyMeasurement(aCheck(), 40, 2000, 'related').status).toBe('waiting')
  })

  it('reopens a fixed check when the problem comes back', () => {
    const fixed = applyMeasurement(aCheck(), 40, 2000)
    expect(applyMeasurement(fixed, 700, 3000)).toMatchObject({ status: 'still-slow', after: 700 })
  })

  it('keeps an unverified check unverified when it measures within budget again', () => {
    expect(applyMeasurement(aCheck({ status: 'unverified' }), 40, 2000).status).toBe('unverified')
  })
})

describe('measures', () => {
  const measurement = (overrides: Partial<Measurement> = {}): Measurement => ({
    fingerprint: 'other',
    kind: 'forced-reflow',
    page: '/',
    file: 'src/Board.tsx',
    value: 30,
    isOverBudget: true,
    ...overrides,
  })
  const reflowCheck = () => aCheck({ kind: 'forced-reflow', fingerprint: 'exact', file: 'src/Board.tsx' })

  it('matches the same fingerprint exactly', () => {
    expect(measures(reflowCheck(), measurement({ fingerprint: 'exact' }))).toBe('exact')
  })

  it('relates the same kind of problem in the same file on the same page', () => {
    expect(measures(reflowCheck(), measurement())).toBe('related')
  })

  it('does not relate problems in other files', () => {
    expect(measures(reflowCheck(), measurement({ file: 'src/Other.tsx' }))).toBeUndefined()
  })
})

describe('settleByAbsence', () => {
  it('fixes a load-time check once a later load has settled without the problem', () => {
    const check = aCheck({ trigger: { type: 'load' } })
    const loadedAt = 2000
    expect(settleByAbsence(check, signals({ loadedAt, now: loadedAt + SETTLE_AFTER_LOAD_MS })).status).toBe('fixed')
    expect(settleByAbsence(check, signals({ loadedAt, now: loadedAt + 100 })).status).toBe('waiting')
  })

  it('keeps a load-time check waiting until the page is reloaded', () => {
    const check = aCheck({ trigger: { type: 'load' } })
    expect(settleByAbsence(check, signals({ loadedAt: 0, now: 60_000 })).status).toBe('waiting')
  })

  it('fixes an interaction check after the same element is used again without the problem', () => {
    const check = aCheck({ trigger: { type: 'interaction', selector: '#arrange', label: 'x', gesture: 'click' } })
    const interactions = [{ at: 2000, page: '/', matchedSelectors: ['#arrange'] }]
    const now = 2000 + SETTLE_AFTER_INTERACTION_MS
    expect(settleByAbsence(check, signals({ now, interactions }))).toMatchObject({
      status: 'fixed',
      evidence: 'not-repeated',
    })
  })

  it('does not count interactions with other elements', () => {
    const check = aCheck({ trigger: { type: 'interaction', selector: '#arrange', label: 'x', gesture: 'click' } })
    const interactions = [{ at: 2000, page: '/', matchedSelectors: [] }]
    expect(settleByAbsence(check, signals({ now: 60_000, interactions })).status).toBe('waiting')
  })

  it('fixes a recurring check after three of its intervals pass quietly', () => {
    const check = aCheck({ trigger: { type: 'recurring', everyMs: 1000 } })
    expect(settleByAbsence(check, signals({ now: 1000 + 2999 })).status).toBe('waiting')
    expect(settleByAbsence(check, signals({ now: 1000 + 3000 })).status).toBe('fixed')
  })

  it('restarts the quiet period when the page was hidden', () => {
    const check = aCheck({ trigger: { type: 'recurring', everyMs: 1000 } })
    expect(settleByAbsence(check, signals({ now: 6000, visibleSince: 5000 })).status).toBe('waiting')
  })

  it('waits while the developer is on another page', () => {
    const check = aCheck({ trigger: { type: 'recurring', everyMs: 1000 } })
    expect(settleByAbsence(check, signals({ page: '/other', now: 60_000 })).status).toBe('waiting')
  })
})

describe('describeFixCheck', () => {
  it('states before and after for a measured fix', () => {
    const check = applyMeasurement(aCheck(), 41, 2000)
    expect(describeFixCheck(check)).toBe('Fixed: 800ms → 41ms, within the 200ms budget.')
  })

  it('tells the developer how to make it happen again while waiting', () => {
    const check = aCheck({ trigger: { type: 'load' }, page: '/home' })
    expect(describeFixCheck(check)).toBe('Waiting to measure again: Reload /home.')
  })

  it('says why a fix cannot be confirmed, with what was measured', () => {
    const check = aCheck({ status: 'unverified', after: 16, reason: 'the page has a new error, “x is not defined”' })
    expect(describeFixCheck(check)).toBe(
      "Can't confirm the fix: the page has a new error, “x is not defined”. It measured 800ms → 16ms. " +
        'Make sure the page works, reload it, then check again.',
    )
  })
})
