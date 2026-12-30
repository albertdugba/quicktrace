import type { TimelineInteraction } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { aFixCheck, anIssue } from '../../test-factories'
import { placeOf, placeOfCheck, type Visit } from './place'

const SEARCH = 'input "Search"'

const anInteraction = (overrides: Partial<TimelineInteraction> = {}): TimelineInteraction => ({
  start: 9000,
  duration: 200,
  gesture: 'keypress',
  label: SEARCH,
  selector: '#search',
  ...overrides,
})

const aVisit = (interactions: TimelineInteraction[] = [], overrides: Partial<Visit> = {}): Visit => ({
  timeline: { interactions, shifts: [], loads: [] },
  page: '/',
  visitStart: 0,
  ...overrides,
})

const workAt = (start: number) => anIssue({ kind: 'long-frame', at: { start, end: start + 100 } })

describe('placeOf', () => {
  it('names the moment after the field you were typing in', () => {
    expect(placeOf(workAt(9050), aVisit([anInteraction()])).name).toBe('Typing in “Search”')
  })

  it('names the moment after the control you clicked', () => {
    const click = anInteraction({ gesture: 'click', label: 'button "Save"' })
    expect(placeOf(workAt(9050), aVisit([click])).name).toBe('Clicking “Save”')
  })

  it('does not invent a name for a target that was already gone', () => {
    const click = anInteraction({ gesture: 'click', label: 'element', selector: undefined })
    expect(placeOf(workAt(9050), aVisit([click])).name).toBe('Clicking on the page')
  })

  it('puts a slow interaction and the work inside it in one moment', () => {
    const element = { selector: '#search', tagName: 'input', label: SEARCH }
    const slow = anIssue({ element, details: { event: 'keydown' }, at: { start: 9000, end: 9200 } })
    const visit = aVisit([anInteraction()])
    expect(placeOf(slow, visit).key).toBe(placeOf(workAt(9050), visit).key)
  })

  it('keeps clicking into a field and typing in it in one moment', () => {
    const click = anInteraction({ gesture: 'click' })
    const typed = { ...workAt(9050), details: { invoker: 'INPUT#search.oninput' } }
    const visit = aVisit([click])
    expect(placeOf(typed, visit)).toMatchObject({ name: 'Typing in “Search”', key: placeOf(workAt(9050), visit).key })
  })

  it('counts an image that arrives just after an interaction as part of it', () => {
    const image = anIssue({ kind: 'oversized-image', at: { start: 9500, end: 9600 } })
    expect(placeOf(image, aVisit([anInteraction()])).type).toBe('typing')
  })

  it('puts early work under opening the page', () => {
    expect(placeOf(workAt(700), aVisit())).toMatchObject({ type: 'opening', name: 'Opening /' })
  })

  it('counts the page as opening until its main content shows', () => {
    const timeline = { interactions: [], shifts: [], loads: [], largestPaint: 9000 }
    expect(placeOf(workAt(8000), aVisit([], { timeline })).type).toBe('opening')
  })

  it('counts from the start of this visit, not the page load, after a client-side navigation', () => {
    expect(placeOf(workAt(700_500), aVisit([], { visitStart: 700_000 })).type).toBe('opening')
  })

  it('puts work after a click on a link under opening the page it led to', () => {
    const link = anInteraction({ start: 8990, gesture: 'click', label: 'a "Reports"' })
    expect(placeOf(workAt(9050), aVisit([link], { visitStart: 9000 })).type).toBe('opening')
  })

  it('leaves later work with no interaction on its own', () => {
    expect(placeOf(workAt(60_000), aVisit()).type).toBe('later')
  })

  it('keeps a render-blocking file with the load whatever you did since', () => {
    const file = anIssue({ kind: 'render-blocking', at: { start: 9050, end: 9100 } })
    expect(placeOf(file, aVisit([anInteraction()])).type).toBe('opening')
  })
})

describe('placeOfCheck', () => {
  it('files a proved fix with the moment its issue was in', () => {
    const trigger = { type: 'interaction', selector: '#search', label: SEARCH, gesture: 'keypress' } as const
    expect(placeOfCheck(aFixCheck({ trigger })).key).toBe(placeOf(workAt(9050), aVisit([anInteraction()])).key)
  })
})
