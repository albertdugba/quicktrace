import { type Fiber, isHostFiber, traverseFiber } from 'bippy'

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
  const timedFiber = fiber as Timed
  return typeof timedFiber.actualDuration === 'number' && Object.hasOwn(timedFiber, 'treeBaseDuration')
}

/** Time spent in this component itself: its duration minus its children's (as React DevTools computes it). */
export function selfTime(fiber: Fiber): number {
  const timedFiber = fiber as Timed
  let duration = timedFiber.actualDuration ?? 0

  for (let child = timedFiber.child; child; child = child.sibling) duration -= child.actualDuration ?? 0

  return Math.max(0, duration)
}

export function isStrictMode(fiber: Fiber): boolean {
  return (((fiber as Timed).mode ?? 0) & StrictLegacyMode) !== 0
}

/** Names of props whose value changed since the previous render. */
export function changedProps(fiber: Fiber): string[] {
  const timedFiber = fiber as Timed
  const next = timedFiber.memoizedProps ?? {}
  const previous = timedFiber.alternate?.memoizedProps ?? {}
  const names: string[] = []

  for (const key of new Set([...Object.keys(next), ...Object.keys(previous)])) {
    if (!Object.is(next[key], previous[key])) names.push(key)
  }

  return names
}

/**
 * Whether state changed. For function components only real state hooks count
 * (useState/useReducer have an update queue); effects, refs and memos store a
 * fresh object every render and would always look changed.
 */
export function stateChanged(fiber: Fiber): boolean {
  const timedFiber = fiber as Timed
  const previousFiber = timedFiber.alternate
  if (!previousFiber) return false
  if (timedFiber.tag === ClassComponent) return !Object.is(timedFiber.memoizedState, previousFiber.memoizedState)

  let currentHook = timedFiber.memoizedState as Hook | null
  let previousHook = previousFiber.memoizedState as Hook | null

  while (currentHook && previousHook && typeof currentHook === 'object' && 'next' in currentHook) {
    if (currentHook.queue != null && !Object.is(currentHook.memoizedState, previousHook.memoizedState)) return true
    currentHook = currentHook.next
    previousHook = previousHook.next
  }

  return false
}

export function contextChanged(fiber: Fiber): boolean {
  const timedFiber = fiber as Timed
  let currentDependency = timedFiber.dependencies?.firstContext ?? null
  let previousDependency = timedFiber.alternate?.dependencies?.firstContext ?? null

  while (currentDependency && previousDependency) {
    if (!Object.is(currentDependency.memoizedValue, previousDependency.memoizedValue)) return true
    currentDependency = currentDependency.next
    previousDependency = previousDependency.next
  }

  return false
}

/** The first DOM element this component renders. */
export function hostElement(fiber: Fiber): Element | undefined {
  const host = traverseFiber(fiber, (node) => isHostFiber(node))
  const node = (host as { stateNode?: unknown } | null)?.stateNode
  return node instanceof Element ? node : undefined
}
