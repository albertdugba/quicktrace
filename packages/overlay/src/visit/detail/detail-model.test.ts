import { describe, expect, it } from 'vitest'
import { anIssue } from '../../test-factories'
import { costScale, overrunOf, payoffText, tipsFor } from './detail-model'

const budgeted = (value: number, unit: 'ms' | 'bytes' | 'score' | 'ratio', budget: number) =>
  anIssue({ value, unit, threshold: { needsImprovement: budget, poor: budget * 2 } })

describe('costScale', () => {
  it('ends an over-budget value short of the line, with the budget to scale', () => {
    const { budgetAt, valueAt } = costScale(653, 100)
    expect(valueAt).toBeCloseTo(0.86)
    expect(budgetAt).toBeCloseTo(0.86 * (100 / 653))
  })

  it('keeps the budget well inside the line when the value is small', () => {
    const { budgetAt, valueAt } = costScale(20, 100)
    expect(budgetAt).toBeCloseTo(0.6)
    expect(valueAt).toBeLessThan(budgetAt)
  })
})

describe('overrunOf', () => {
  it('states a time overrun as the extra time', () => {
    expect(overrunOf(budgeted(653, 'ms', 100))).toEqual({ over: '553ms over', rest: 'the 100ms budget' })
  })

  it('states a score overrun as a multiple', () => {
    expect(overrunOf(budgeted(0.3, 'score', 0.1)).over).toBe('3× over')
  })

  it('states a ratio as itself against its budget, not as a multiple of a multiple', () => {
    expect(overrunOf(budgeted(9.5, 'ratio', 2))).toEqual({ over: 'over', rest: 'a 2× budget' })
  })

  it('says within when the value is under budget', () => {
    expect(overrunOf(budgeted(40, 'ms', 100)).over).toBe('within')
  })
})

describe('payoffText', () => {
  it('marks an estimate and adds what it is per', () => {
    expect(payoffText({ payoff: { value: '−313ms', per: 'per update', estimate: true } })).toBe('≈−313ms per update')
  })
})

describe('tipsFor', () => {
  it('drops script and third-party advice for a stylesheet on your own server', () => {
    const tips = tipsFor({ kind: 'render-blocking', resourceURL: '/fonts/storefront.css' })
    expect(tips).toEqual(['Inline critical CSS and load the rest asynchronously.'])
  })

  it('keeps the preconnect advice for a third-party script', () => {
    const tips = tipsFor({ kind: 'render-blocking', resourceURL: 'https://cdn.example.com/widget.js' })
    expect(tips.some((tip) => tip.includes('third-party'))).toBe(true)
    expect(tips.some((tip) => tip.includes('critical CSS'))).toBe(false)
  })

  it('leaves other kinds of issue alone', () => {
    expect(tipsFor({ kind: 'slow-render' }).length).toBeGreaterThan(1)
  })
})

describe('tipsFor a slow render', () => {
  it('leaves out advice about re-rendering when it was the first render', () => {
    const [first] = tipsFor({ kind: 'slow-render', details: { cause: 'initial' } })
    expect(first).toMatch(/^Virtualise/)
  })
})
