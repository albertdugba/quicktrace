import type { Issue } from '@quicktrace/core'

export type Arrival = 'new' | 'worse' | 'again'

export interface Seen {
  value: number
  count: number
}

const NEW_WITHIN_MS = 4000

/** Compares the issues now with what the list last saw. */
export function diffArrivals(previous: ReadonlyMap<string, Seen>, issues: Issue[], now: number) {
  const seen = new Map<string, Seen>()
  const changes = new Map<string, Arrival>()

  for (const issue of issues) {
    seen.set(issue.id, { value: issue.value, count: issue.count })

    const change = changeOf(previous.get(issue.id), issue, now)
    if (change) changes.set(issue.id, change)
  }

  return { seen, changes }
}

const isRecent = (issue: Issue, now: number) => now - issue.firstSeen <= NEW_WITHIN_MS

function changeOf(before: Seen | undefined, issue: Issue, now: number): Arrival | undefined {
  if (!before) return isRecent(issue, now) ? 'new' : undefined
  if (issue.value > before.value) return 'worse'
  if (issue.count > before.count) return 'again'
  return undefined
}
