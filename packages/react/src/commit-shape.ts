import type { Aggregate, Commit } from './model'

/** The facts a slow-render issue is written from. */
export interface CommitShape {
  totalMs: number
  phase: 'initial' | 'mount' | 'update'
  /** The component whose update or mount started the commit. */
  trigger: Aggregate
  /** The costliest component other than the trigger. */
  heaviest: Aggregate
  /** The heaviest is a component rendered many times (a wide render). */
  isMany: boolean
  /** One app component did most of the work (an expensive render, not a wide one). */
  dominant?: Aggregate
  componentCount: number
  /** Renders whose only reason was a parent re-render. */
  parentOnlyCount: number
}

const onlyReason = (aggregate: Aggregate, reason: string) =>
  aggregate.reasons.size === 1 && aggregate.reasons.has(reason)
const sumCounts = (aggregates: Aggregate[]) => aggregates.reduce((sum, left) => sum + left.count, 0)

export function shapeOf(commit: Commit, totalMs: number): CommitShape {
  const { aggregates } = commit
  const phase = phaseOf(commit)
  const trigger = triggerOf(commit)
  const byCost = [...aggregates].sort((left, right) => right.selfMs - left.selfMs)
  const heaviest =
    byCost.find((left) => left !== trigger && left.app) ?? byCost.find((left) => left !== trigger) ?? trigger
  // Unnamed library components (icons, wrappers) don't make a useful headline.
  const isMany = heaviest !== trigger && heaviest.count > 1 && (heaviest.app || heaviest.component !== 'Anonymous')
  const isDominant =
    phase === 'update' && !isMany && heaviest !== trigger && heaviest.app && heaviest.selfMs >= totalMs / 2

  return {
    totalMs,
    phase,
    trigger,
    heaviest,
    isMany,
    dominant: isDominant ? heaviest : undefined,
    componentCount: sumCounts(aggregates),
    parentOnlyCount: sumCounts(aggregates.filter((left) => onlyReason(left, 'parent'))),
  }
}

function phaseOf(commit: Commit): CommitShape['phase'] {
  if (commit.causeKind === 'initial') return 'initial'
  if (commit.causeKind === 'mount' || commit.aggregates.every((left) => onlyReason(left, 'mount'))) return 'mount'
  return 'update'
}

/** Aggregates are in tree order, so the first app one is the root-most app component. */
function triggerOf({ aggregates, cause }: Commit): Aggregate {
  return (
    aggregates.find((left) => left.component === cause) ??
    aggregates.find((left) => left.isTrigger) ??
    aggregates.find((left) => left.app) ??
    aggregates[0]!
  )
}

/** The component the issue points at: the dominant one if any, else the trigger. */
export const blamedOf = (shape: CommitShape) => shape.dominant ?? shape.trigger

export function titleOf({ phase, trigger, heaviest, isMany, dominant, totalMs, componentCount }: CommitShape): string {
  if (dominant) {
    return `<${dominant.component}> took ${Math.round(dominant.selfMs)}ms to re-render (update in <${trigger.component}>)`
  }

  const many = `${heaviest.count.toLocaleString()} × <${heaviest.component}>`
  const roundedMs = Math.round(totalMs)

  if (phase === 'initial') {
    return isMany
      ? `Initial render of <${trigger.component}> mounted ${many}`
      : `Initial render of <${trigger.component}> took ${roundedMs}ms`
  }
  if (phase === 'mount') {
    return isMany ? `<${trigger.component}> mounted ${many}` : `<${trigger.component}> took ${roundedMs}ms to mount`
  }

  return isMany
    ? `<${trigger.component}> update rendered ${many}`
    : `<${trigger.component}> update re-rendered ${componentCount.toLocaleString()} components`
}

/** Same headline, same issue: the child is part of the key only when the title names it. */
export function fingerprintOf({ phase, trigger, heaviest, isMany, dominant }: CommitShape): string {
  const child = isMany || dominant ? heaviest.component : '*'
  return `slow-render|${phase}|${trigger.component}|${child}`
}
