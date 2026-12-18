import { describe, expect, it } from 'vitest'
import { fingerprintOf, shapeOf, titleOf } from './commit-shape'
import type { Aggregate, Commit } from './model'

const aggregate = (component: string, overrides: Partial<Aggregate> = {}): Aggregate => ({
  component,
  app: true,
  count: 1,
  selfMs: 1,
  reasons: new Set(['parent']),
  isTrigger: false,
  compiled: false,
  ...overrides,
})

const commit = (aggregates: Aggregate[], overrides: Partial<Commit> = {}): Commit => ({
  at: 1000,
  aggregates,
  ...overrides,
})

describe('shapeOf', () => {
  it('blames the component whose state changed and names the wide child', () => {
    const search = aggregate('Search', { isTrigger: true, reasons: new Set(['state']) })
    const row = aggregate('Row', { count: 10_000, selfMs: 110 })
    const shape = shapeOf(commit([search, row], { cause: 'Search', causeKind: 'state' }), 111)
    expect(titleOf(shape)).toBe('<Search> update rendered 10,000 × <Row>')
    expect(fingerprintOf(shape)).toBe('slow-render|update|Search|Row')
  })

  it('names one expensive child when it did most of the work', () => {
    const dashboard = aggregate('Dashboard', { isTrigger: true, reasons: new Set(['state']) })
    const chart = aggregate('Chart', { selfMs: 180 })
    const shape = shapeOf(commit([dashboard, chart], { cause: 'Dashboard', causeKind: 'state' }), 190)
    expect(shape.dominant).toBe(chart)
    expect(titleOf(shape)).toBe('<Chart> took 180ms to re-render (update in <Dashboard>)')
  })

  it('treats a commit where everything mounted as a mount', () => {
    const page = aggregate('Page', { reasons: new Set(['mount']) })
    const shape = shapeOf(commit([page]), 120)
    expect(shape.phase).toBe('mount')
    expect(titleOf(shape)).toBe('<Page> took 120ms to mount')
  })

  it("doesn't headline unnamed library components", () => {
    const list = aggregate('List', { isTrigger: true })
    const icon = aggregate('Anonymous', { app: false, count: 500, selfMs: 50 })
    const shape = shapeOf(commit([list, icon], { cause: 'List' }), 60)
    expect(shape.isMany).toBe(false)
    expect(fingerprintOf(shape)).toBe('slow-render|update|List|*')
  })

  it('counts renders that happened only because a parent rendered', () => {
    const shape = shapeOf(commit([aggregate('A', { count: 3 }), aggregate('B', { reasons: new Set(['state']) })]), 50)
    expect(shape.parentOnlyCount).toBe(3)
  })
})
