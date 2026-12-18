import { describe, expect, it } from 'vitest'
import { formatDetail, inlineCode, overBudgetLabel } from './text'

describe('inlineCode', () => {
  it('turns backticks into code and double stars into strong', () => {
    expect(inlineCode('Call `arrange()` **900** times')).toBe('Call <code>arrange()</code> <strong>900</strong> times')
  })

  it('escapes HTML before adding its own tags', () => {
    expect(inlineCode('`<Row>` & <img onerror=x>')).toBe('<code>&lt;Row&gt;</code> &amp; &lt;img onerror=x&gt;')
  })
})

describe('formatDetail', () => {
  it('adds the unit the key implies', () => {
    expect(formatDetail('inputDelay', 12)).toBe('12ms')
    expect(formatDetail('verticalMovePx', 40)).toBe('40px')
    expect(formatDetail('transferSize', 2_500_000)).toBe('2.5MB')
    expect(formatDetail('styleAndLayout', 20)).toBe('20ms')
  })

  it('leaves plain counts and non-numbers alone', () => {
    expect(formatDetail('layoutReads', 900)).toBe('900')
    expect(formatDetail('event', 'click')).toBe('click')
  })
})

describe('overBudgetLabel', () => {
  it('uses a percentage under double the budget', () => {
    expect(overBudgetLabel(260, 200)).toBe('30% over')
  })

  it('uses a multiple from double the budget', () => {
    expect(overBudgetLabel(832, 200)).toBe('4× over')
  })

  it('never says 0% over for a value just past the budget', () => {
    expect(overBudgetLabel(200.4, 200)).toBe('1% over')
  })
})
