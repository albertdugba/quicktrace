import { describe, expect, it } from 'vitest'
import type { Aggregate } from './model'
import { merge, rank } from './summary'

const aggregate = (component: string, overrides: Partial<Aggregate> = {}): Aggregate => ({
  component,
  app: true,
  count: 1,
  selfMs: 1,
  reasons: new Set(),
  isTrigger: false,
  compiled: false,
  ...overrides,
})

describe('rank', () => {
  it('puts the trigger first, then app components by cost', () => {
    const ranked = rank([
      aggregate('Cheap', { selfMs: 1 }),
      aggregate('Costly', { selfMs: 40 }),
      aggregate('Trigger', { isTrigger: true, selfMs: 0 }),
    ])
    expect(ranked.map((left) => left.component)).toEqual(['Trigger', 'Costly', 'Cheap'])
  })

  it('drops library components that cost almost nothing', () => {
    const ranked = rank([
      aggregate('Link', { app: false, selfMs: 0.3 }),
      aggregate('Router', { app: false, selfMs: 5 }),
    ])
    expect(ranked.map((left) => left.component)).toEqual(['Router'])
  })
})

describe('merge', () => {
  it('adds up renders of the same component across commits', () => {
    const merged = merge([
      aggregate('Row', { count: 10, selfMs: 4, reasons: new Set(['props.items']) }),
      aggregate('Row', { count: 5, selfMs: 2, reasons: new Set(['parent']), isTrigger: true }),
    ])
    expect(merged).toHaveLength(1)
    expect(merged[0]).toMatchObject({ count: 15, selfMs: 6, isTrigger: true })
    expect([...merged[0]!.reasons]).toEqual(['props.items', 'parent'])
  })

  it("doesn't change the aggregates it merges", () => {
    const first = aggregate('Row', { reasons: new Set(['a']) })
    merge([first, aggregate('Row', { reasons: new Set(['b']) })])
    expect([...first.reasons]).toEqual(['a'])
  })
})
