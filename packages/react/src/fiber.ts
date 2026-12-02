import { isHostFiber, traverseFiber, type Fiber } from 'bippy'

/**
 * Small fiber readers Quicktrace owns instead of depending on bippy helpers
 * that come and go between versions (0.7 removed getTimings, traverseProps,
 * traverseState, traverseContexts and getNearestHostFiber). They read the same
 * fields React DevTools reads.
 */

interface Hook {
  memoizedState: unknown
  queue: unknown
  next: Hook | null
}

interface ContextDependency {
  memoizedValue: unknown
  next: ContextDependency | null
}

type Timed = Fiber & {
  actualDuration?: number
  treeBaseDuration?: number
  mode?: number
  tag: number
  memoizedProps: Record<string, unknown> | null
  memoizedState: unknown
  dependencies?: { firstContext?: ContextDependency | null } | null
  alternate: Timed | null
  child: Timed | null
  sibling: Timed | null
}

const ClassComponent = 1
/** React's StrictLegacyMode bit on fiber.mode. */
const StrictLegacyMode = 0b001000

/**
 * Component timings exist only when React is built with its profiler timer
 * (development and react-dom/profiling builds). In production every
 * actualDuration is 0 and treeBaseDuration is not an own property.
 */
export function hasTimings(fiber: Fiber): boolean {
  const f = fiber as Timed
  return typeof f.actualDuration === 'number' && Object.prototype.hasOwnProperty.call(f, 'treeBaseDuration')
}

/** Time spent in this component itself: its duration minus its children's (as React DevTools computes it). */
export function selfTime(fiber: Fiber): number {
  const f = fiber as Timed
  let ms = f.actualDuration ?? 0
  for (let child = f.child; child; child = child.sibling) ms -= child.actualDuration ?? 0
  return Math.max(0, ms)
}

export function isStrictMode(fiber: Fiber): boolean {
  return (((fiber as Timed).mode ?? 0) & StrictLegacyMode) !== 0
}

/** Names of props whose value changed since the previous render. */
export function changedProps(fiber: Fiber): string[] {
  const f = fiber as Timed
  const next = f.memoizedProps ?? {}
  const prev = f.alternate?.memoizedProps ?? {}
  const names: string[] = []
  for (const key of new Set([...Object.keys(next), ...Object.keys(prev)])) {
    if (!Object.is(next[key], prev[key])) names.push(key)
  }
  return names
}

/**
 * Whether state changed. For function components only real state hooks count
 * (useState/useReducer have an update queue); effects, refs and memos store a
 * fresh object every render and would always look changed.
 */
export function stateChanged(fiber: Fiber): boolean {
  const f = fiber as Timed
  const prev = f.alternate
  if (!prev) return false
  if (f.tag === ClassComponent) return !Object.is(f.memoizedState, prev.memoizedState)
  let a = f.memoizedState as Hook | null
  let b = prev.memoizedState as Hook | null
  while (a && b && typeof a === 'object' && 'next' in a) {
    if (a.queue != null && !Object.is(a.memoizedState, b.memoizedState)) return true
    a = a.next
    b = b.next
  }
  return false
}

export function contextChanged(fiber: Fiber): boolean {
  const f = fiber as Timed
  let a = f.dependencies?.firstContext ?? null
  let b = f.alternate?.dependencies?.firstContext ?? null
  while (a && b) {
    if (!Object.is(a.memoizedValue, b.memoizedValue)) return true
    a = a.next
    b = b.next
  }
  return false
}

/** The first DOM element this component renders. */
export function hostElement(fiber: Fiber): Element | undefined {
  const host = traverseFiber(fiber, (node) => isHostFiber(node))
  const node = (host as { stateNode?: unknown } | null)?.stateNode
  return node instanceof Element ? node : undefined
}
