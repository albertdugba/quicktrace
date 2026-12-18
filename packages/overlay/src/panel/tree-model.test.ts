import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { countLabel, gaugeFill, group, nextSelection, severityCounts } from './tree-model'

describe('group', () => {
  it('folds repeats of the same problem at the same place into one row, showing the worst', () => {
    const resource = { kind: 'heavy-resource' as const, resourceURL: 'hero.png', unit: 'bytes' as const }
    const mild = anIssue({ ...resource, value: 1_000_000 })
    const worst = anIssue({ ...resource, value: 3_000_000, severity: 'poor' })
    expect(group([mild, worst])).toEqual([{ issue: worst, more: 1 }])
  })

  it('keeps the same problem on different pages apart', () => {
    const rows = group([anIssue({ page: '/a', resourceURL: 'x' }), anIssue({ page: '/b', resourceURL: 'x' })])
    expect(rows).toHaveLength(2)
  })
})

describe('nextSelection', () => {
  const list = [anIssue(), anIssue(), anIssue()]

  it('moves down and up the list', () => {
    expect(nextSelection(list, list[0]!.id, 'ArrowDown')).toBe(list[1])
    expect(nextSelection(list, list[1]!.id, 'ArrowUp')).toBe(list[0])
  })

  it('stays at the ends', () => {
    expect(nextSelection(list, list[2]!.id, 'ArrowDown')).toBe(list[2])
    expect(nextSelection(list, list[0]!.id, 'ArrowUp')).toBe(list[0])
  })

  it('starts at the top when nothing is selected', () => {
    expect(nextSelection(list, undefined, 'ArrowDown')).toBe(list[0])
  })
})

describe('countLabel', () => {
  it('shows fixes and issues in the fixes view, issues alone otherwise', () => {
    expect(countLabel('fixes', 1, 3)).toBe('1 fix · 3 issues')
    expect(countLabel('kind', 1, 1)).toBe('1 issue')
  })
})

describe('severityCounts', () => {
  it('counts repeats as well as rows', () => {
    const rows = [
      { issue: anIssue({ severity: 'poor' }), more: 2 },
      { issue: anIssue({ severity: 'needs-improvement' }), more: 0 },
    ]
    expect(severityCounts(rows)).toEqual({ poor: 3, warn: 1 })
  })
})

describe('gaugeFill', () => {
  it('puts the budget at 40% of the gauge', () => {
    expect(gaugeFill(200, 200)).toEqual({ fill: 0.4, over: false })
  })

  it('fills and flags the gauge at 2.5× the budget', () => {
    expect(gaugeFill(600, 200)).toEqual({ fill: 1, over: true })
  })
})
