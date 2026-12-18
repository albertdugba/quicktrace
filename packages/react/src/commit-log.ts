import { causeOf } from './cause'
import type { Aggregate, Cause, Commit } from './model'
import type { CommitScan } from './scan'

const MAX_COMMITS = 300

// Scheduler priorities as passed to onCommitFiberRoot (what React DevTools shows).
const PRIORITY: Record<number, string> = { 1: 'immediate', 2: 'user-blocking', 3: 'normal', 4: 'low', 5: 'idle' }

/** Recent commits, oldest first, for the render source to search by time. */
export const commits: Commit[] = []

// A commit while this is set happened in the same task as the previous one.
let isInSameTask = false
let lastCause: string | undefined

export const priorityName = (priority: unknown) => (typeof priority === 'number' ? PRIORITY[priority] : undefined)

/** Who caused the commit: React's own updater list beats our inference, except for mounts. */
export function resolveCause(scan: CommitScan, aggregates: Aggregate[], updaters: string[]): Cause | undefined {
  const heaviest = [...aggregates].sort((left, right) => right.selfMs - left.selfMs)[0]
  const sample = heaviest && scan.samples.get(heaviest)
  const inferred = sample ? causeOf(sample, scan.changed, scan.mounted) : undefined

  if (updaters.length > 0 && inferred?.kind !== 'initial' && inferred?.kind !== 'mount') {
    return { name: updaters[0]!, kind: 'state' }
  }
  if (inferred?.kind !== 'initial' || !heaviest) return inferred

  // Name the component that renders most of the costly instances (e.g. the list, not the sidebar).
  const owner = topOwner(scan.owners.get(heaviest))

  return owner ? { name: owner, kind: 'initial' } : inferred
}

export function markUpdaters(aggregates: Aggregate[], updaters: string[]) {
  for (const aggregate of aggregates) if (updaters.includes(aggregate.component)) aggregate.isTrigger = true
}

/** Appends the commit and flags it as cascading when it rendered in the same task as the last one. */
export function recordCommit(aggregates: Aggregate[], cause: Cause | undefined, priority?: string): Commit {
  const isCascading = isInSameTask
  const previousCause = lastCause

  lastCause = cause?.name
  markTask()

  if (isCascading) {
    const reason = `cascading from <${previousCause ?? 'previous render'}>`
    for (const aggregate of aggregates) aggregate.reasons.add(reason)
  }

  const commit: Commit = {
    at: performance.now(),
    aggregates,
    cause: cause?.name,
    causeKind: cause?.kind,
    priority,
    cascading: isCascading,
  }

  commits.push(commit)
  if (commits.length > MAX_COMMITS) commits.shift()

  return commit
}

function markTask() {
  if (isInSameTask) return
  isInSameTask = true
  setTimeout(() => {
    isInSameTask = false
  }, 0)
}

function topOwner(counts: Map<string, number> | undefined): string | undefined {
  return [...(counts?.entries() ?? [])].sort((left, right) => right[1] - left[1])[0]?.[0]
}
