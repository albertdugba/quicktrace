import type { Issue } from '@quicktrace/core'
import { describe, expect, it } from 'vitest'
import { aFixCheck, anIssue } from '../../test-factories'
import type { Moment } from './moments'
import { resolveShown } from './shown'

const aMoment = (...issues: Issue[]): Moment => ({
  key: issues.map((issue) => issue.id).join(),
  type: 'later',
  page: '/',
  name: 'On its own',
  when: 'Earlier',
  proved: [],
  fixes: issues.map((issue) => ({
    primary: issue,
    issues: [issue],
    severity: 'poor',
    action: '',
    why: '',
    payoff: { value: '' },
    weight: 1,
  })),
})

const input = (overrides: Partial<Parameters<typeof resolveShown>[0]> = {}) => ({
  selected: null,
  hasElement: false,
  lastId: undefined,
  moments: [],
  fixChecks: [],
  isWide: true,
  ...overrides,
})

describe('resolveShown', () => {
  it('opens on the first fix when there is room for both panes', () => {
    const first = anIssue()
    expect(resolveShown(input({ moments: [aMoment(first)] }))).toMatchObject({ type: 'fix', issue: first })
  })

  it('stays on the list in a narrow panel until you pick something', () => {
    expect(resolveShown(input({ moments: [aMoment(anIssue())], isWide: false }))).toBeUndefined()
  })

  it('keeps the fix you were reading when a newer one arrives above it', () => {
    const reading = anIssue()
    const moments = [aMoment(anIssue()), aMoment(reading)]
    expect(resolveShown(input({ moments, lastId: reading.id }))).toMatchObject({ issue: reading })
  })

  it('shows the proof once the fix you were on has worked', () => {
    const shown = resolveShown(input({ moments: [aMoment(anIssue())], lastId: 'checked', fixChecks: [aFixCheck()] }))
    expect(shown).toMatchObject({ type: 'proof', check: { id: 'checked' } })
  })
})
