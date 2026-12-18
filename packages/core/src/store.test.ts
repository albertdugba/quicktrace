import { describe, expect, it } from 'vitest'
import { formatIssueForAI } from './format'
import { routeKey } from './routes'
import { type IssueInput, IssueStore, type Measurement } from './store'
import { DEFAULT_THRESHOLDS } from './thresholds'

function input(overrides: Partial<IssueInput> = {}): IssueInput {
  return {
    fingerprint: 'slow-interaction|click|button#save',
    kind: 'slow-interaction',
    title: 'Slow click on button "Save"',
    value: 320,
    unit: 'ms',
    threshold: DEFAULT_THRESHOLDS['slow-interaction'],
    page: '/settings',
    element: { selector: 'button#save', tagName: 'button', label: 'button "Save"' },
    details: { inputDelay: 4, processing: 290, presentationDelay: 26 },
    ...overrides,
  }
}

describe('IssueStore', () => {
  it('gives the same problem the same id in a fresh store, as after a reload', () => {
    const before = new IssueStore().report(input())
    const after = new IssueStore().report(input())
    expect(after?.id).toBe(before?.id)
  })

  it('dates occurrences by when they happened, not when they were reported', () => {
    const store = new IssueStore({ now: () => 9000, timeOf: (raw) => raw.at?.end ?? 0 })
    store.report(input({ at: { start: 900, end: 1000 } }))
    const issue = store.report(input({ at: { start: 1900, end: 2000 } }))
    expect(issue).toMatchObject({ firstSeen: 1000, lastSeen: 2000, count: 2 })
  })

  it('tells measurement listeners about values within budget too', () => {
    const store = new IssueStore()
    const measured: Pick<Measurement, 'value' | 'isOverBudget'>[] = []
    store.onMeasurement(({ value, isOverBudget }) => measured.push({ value, isOverBudget }))
    store.report(input({ value: 40 }))
    expect(measured).toEqual([{ value: 40, isOverBudget: false }])
  })

  it('ignores observations within budget', () => {
    const store = new IssueStore()
    expect(store.report(input({ value: 120 }))).toBeNull()
    expect(store.list()).toHaveLength(0)
  })

  it('rates severity against the threshold', () => {
    const store = new IssueStore()
    expect(store.report(input({ value: 320 }))?.severity).toBe('needs-improvement')
    expect(store.report(input({ fingerprint: 'other', value: 640 }))?.severity).toBe('poor')
  })

  it('dedupes by fingerprint and keeps the worst value', () => {
    const store = new IssueStore()
    store.report(input({ value: 300 }))
    store.report(input({ value: 700 }))
    const [issue, ...rest] = store.list()
    store.report(input({ value: 250 }))
    expect(rest).toHaveLength(0)
    expect(store.get(issue!.id)).toMatchObject({ value: 700, severity: 'poor', count: 3 })
  })

  it('suppresses future repeats of an ignored issue', () => {
    const store = new IssueStore()
    const issue = store.report(input())!
    store.ignore(issue.id)
    expect(store.report(input({ value: 900 }))).toBeNull()
    expect(store.list()).toHaveLength(0)
  })

  it('evicts the least recently seen issue when full', () => {
    let time = 0
    const store = new IssueStore({ maxIssues: 2, now: () => ++time })
    store.report(input({ fingerprint: 'a' }))
    store.report(input({ fingerprint: 'b' }))
    store.report(input({ fingerprint: 'c' }))
    expect(store.list().map((issue) => issue.fingerprint.split('|').pop())).toEqual(['b', 'c'])
  })

  it('keeps the same problem on different routes apart, but not heavy files', () => {
    const store = new IssueStore()
    store.report(input({ page: '/people' }))
    store.report(input({ page: '/settings' }))
    const heavy = {
      kind: 'heavy-resource' as const,
      unit: 'bytes' as const,
      value: 2_000_000,
      fingerprint: 'heavy|/app.js',
      threshold: DEFAULT_THRESHOLDS['heavy-resource'],
    }
    store.report(input({ ...heavy, page: '/people' }))
    store.report(input({ ...heavy, page: '/settings' }))
    expect(store.list().map((issue) => `${issue.kind}:${issue.page}:${issue.count}`)).toEqual([
      'slow-interaction:/people:1',
      'slow-interaction:/settings:1',
      'heavy-resource:/people:2',
    ])
  })

  it('notifies subscribers', () => {
    const store = new IssueStore()
    const events: string[] = []
    store.subscribe((event) => events.push(event.type))
    const issue = store.report(input())!
    store.report(input())
    store.remove(issue.id)
    expect(events).toEqual(['added', 'updated', 'removed'])
  })
})

describe('formatIssueForAI', () => {
  it('includes the measurement, element and a task for the agent', () => {
    const store = new IssueStore()
    const markdown = formatIssueForAI(store.report(input({ value: 640 }))!)
    expect(markdown).toContain('640ms — poor (budget 200ms')
    expect(markdown).toContain('`button#save`')
    expect(markdown).toContain('### Task')
    expect(markdown).toContain('### References')
    expect(markdown).toContain('### What we found')
    expect(markdown).toContain('**Processing is')
    expect(markdown).toContain('https://web.dev/articles/optimize-inp')
  })
})

describe('routeKey', () => {
  it('collapses ids so one page is one route', () => {
    expect(routeKey('/people/42')).toBe('/people/:id')
    expect(routeKey('/people/42/edit')).toBe('/people/:id/edit')
    expect(routeKey('/o/3f2a9c1e-1b2c-4d5e-8f90-aabbccddeeff')).toBe('/o/:id')
    expect(routeKey('/settings/')).toBe('/settings')
    expect(routeKey('/')).toBe('/')
    expect(routeKey('/blog/hello-world')).toBe('/blog/hello-world')
  })
})
