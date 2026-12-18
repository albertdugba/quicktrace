import { type RenderSummary, sourceOf } from '@quicktrace/core'
import type { Aggregate, Commit } from './model'

const MAX_RANKED = 8
const MAX_REASONS = 4
// Library components below this self time are noise in a render list.
const LIBRARY_MIN_MS = 1

export const commitCost = (commit: Commit) => commit.aggregates.reduce((sum, left) => sum + left.selfMs, 0)

/** App components first (trigger on top), library components only when they cost something. */
export function rank(aggregates: Aggregate[]): Aggregate[] {
  return aggregates
    .filter((left) => left.app || left.selfMs >= LIBRARY_MIN_MS)
    .sort(
      (left, right) =>
        Number(right.isTrigger) - Number(left.isTrigger) ||
        Number(right.app) - Number(left.app) ||
        right.selfMs - left.selfMs,
    )
    .slice(0, MAX_RANKED)
}

/** Folds aggregates from several commits into one per component. */
export function merge(aggregates: Aggregate[]): Aggregate[] {
  const byName = new Map<string, Aggregate>()
  for (const aggregate of aggregates) {
    const merged = byName.get(aggregate.component)
    if (!merged) {
      byName.set(aggregate.component, { ...aggregate, reasons: new Set(aggregate.reasons) })
      continue
    }
    merged.count += aggregate.count
    merged.selfMs += aggregate.selfMs
    for (const reason of aggregate.reasons) merged.reasons.add(reason)
    merged.isTrigger ||= aggregate.isTrigger
    merged.host ??= aggregate.host
  }
  return [...byName.values()]
}

export function toSummary(aggregate: Aggregate): RenderSummary {
  return {
    component: aggregate.component,
    count: aggregate.count,
    selfMs: Math.round(aggregate.selfMs * 10) / 10,
    reasons: [...aggregate.reasons].slice(0, MAX_REASONS),
    isTrigger: aggregate.isTrigger || undefined,
    compiled: aggregate.compiled || undefined,
    source: sourceOfAggregate(aggregate),
  }
}

/** Where the component is defined, else where its first element is. */
function sourceOfAggregate(aggregate: Aggregate): RenderSummary['source'] {
  const { definition } = aggregate
  if (definition) return { file: definition.file, line: definition.line, column: 1 }

  const element = aggregate.host?.deref()

  return element ? sourceOf(element) : undefined
}
