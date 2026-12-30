import type { FixCheck } from '@quicktrace/protocol'
import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { breakageOf, type PageHealth } from './breakage'
import type { PageError } from './page-errors'
import { startCheck } from './rules'

const MEASURED_AT = 10_000
const VERIFIED_AT = 20_000

const aCheck = (overrides: Partial<FixCheck> = {}): FixCheck => ({
  ...startCheck(anIssue({ firstSeen: MEASURED_AT, lastSeen: MEASURED_AT }), VERIFIED_AT),
  status: 'fixed',
  evidence: 'measured',
  ...overrides,
})

const anError = (firstAt: number, lastAt = firstAt): PageError => ({ message: 'total is not defined', firstAt, lastAt })

const health = (overrides: Partial<PageHealth> = {}): PageHealth => ({
  errors: [],
  loadedAt: 0,
  isRendered: () => true,
  ...overrides,
})

describe('breakageOf', () => {
  it('trusts a fix on a page without errors', () => {
    expect(breakageOf(aCheck(), health())).toBeUndefined()
  })

  it('names an error that appeared after the problem was measured', () => {
    expect(breakageOf(aCheck(), health({ errors: [anError(21_000)] }))).toContain('total is not defined')
  })

  it('ignores an error the page already had before the edit', () => {
    expect(breakageOf(aCheck(), health({ errors: [anError(9000, 21_000)] }))).toBeUndefined()
  })

  it('ignores an error raised while the measured page was still settling', () => {
    expect(breakageOf(aCheck(), health({ errors: [anError(11_000, 21_000)] }))).toBeUndefined()
  })

  it('counts an error raised right after a long-running problem was last measured', () => {
    const recurring = startCheck(anIssue({ firstSeen: 0, lastSeen: MEASURED_AT, count: 10 }), VERIFIED_AT)
    expect(breakageOf(recurring, health({ errors: [anError(10_500)] }))).toBeDefined()
  })

  it('ignores an error that a later reload no longer raises', () => {
    expect(breakageOf(aCheck(), health({ errors: [anError(15_000)], loadedAt: 18_000 }))).toBeUndefined()
  })

  it('ignores errors from before a repeated gesture is checked again', () => {
    const unverified = aCheck({ status: 'unverified' })
    const issue = anIssue({ element: { selector: '#save', tagName: 'button', label: 'button "Save"' } })
    const retry = startCheck(issue, 30_000, undefined, unverified)
    expect(breakageOf(retry, health({ errors: [anError(21_000)] }))).toBeUndefined()
  })

  it('does not trust a load problem that is gone together with the code that rendered it', () => {
    const check = aCheck({ trigger: { type: 'load' }, evidence: 'not-repeated', renderedIn: 'src/Hero.tsx' })
    expect(breakageOf(check, health({ isRendered: () => false }))).toContain('src/Hero.tsx')
  })

  it('lets an element disappear after a click', () => {
    const check = aCheck({ renderedIn: 'src/Menu.tsx' })
    expect(breakageOf(check, health({ isRendered: () => false }))).toBeUndefined()
  })
})
