import { describe, expect, it } from 'vitest'
import { mergeHistory, type PastIssue } from './issue-history'
import { anIssue } from './test-factories'

const HOUR_MS = 60 * 60 * 1000
const measured = (id: string, lastSeen: number, value = 100): PastIssue => ({ issue: anIssue({ id, lastSeen, value }) })
const idsOf = (history: PastIssue[]) => history.map(({ issue }) => issue.id)

describe('mergeHistory', () => {
  it('keeps issues from earlier loads that this load did not measure', () => {
    expect(idsOf(mergeHistory([measured('new', 2000)], [measured('old', 1000)], 3000))).toEqual(['new', 'old'])
  })

  it('keeps the latest measurement of an issue seen in both', () => {
    const [kept, ...rest] = mergeHistory([measured('a', 2000, 300)], [measured('a', 1000, 900)], 3000)
    expect(kept?.issue.value).toBe(300)
    expect(rest).toEqual([])
  })

  it('drops issues last seen over an hour ago', () => {
    expect(mergeHistory([], [measured('old', 0)], HOUR_MS + 1)).toEqual([])
  })
})
