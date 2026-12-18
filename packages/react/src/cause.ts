import { type Fiber, type FiberRoot, getDisplayName, isCompositeFiber } from 'bippy'
import { changedProps, contextChanged, stateChanged } from './fiber'
import type { Cause } from './model'
import { isApp } from './registry'

const MAX_PROP_REASONS = 3

interface RenderReasons {
  reasons: string[]
  trigger: boolean
}

/** Why one fiber rendered; `trigger` when its own state changed. */
export function reasonsFor(fiber: Fiber, phase: string): RenderReasons {
  if (phase === 'mount') return { reasons: ['mount'], trigger: false }

  const isStateChange = stateChanged(fiber)
  const reasons = changedProps(fiber)
    .slice(0, MAX_PROP_REASONS)
    .map((name) => `props.${name}`)

  if (isStateChange) reasons.unshift('state')
  if (contextChanged(fiber)) reasons.push('context')
  if (reasons.length === 0) reasons.push('parent')

  return { reasons, trigger: isStateChange }
}

const isIn = (set: Set<Fiber>, fiber: Fiber) => set.has(fiber) || (!!fiber.alternate && set.has(fiber.alternate))

/**
 * Walks up from the costliest fiber to what caused it: the nearest app
 * component whose state changed, or, for a subtree that just mounted (a route
 * change), the top-most app component of that new subtree.
 */
export function causeOf(fiber: Fiber, changed: Set<Fiber>, mounted: Set<Fiber>): Cause | undefined {
  const own = getDisplayName(fiber.type)
  let mountRoot: string | undefined
  let nearestAppParent: string | undefined
  let hasLeftMount = false

  for (let ancestor: Fiber | null = fiber; ancestor; ancestor = ancestor.return) {
    if (!isCompositeFiber(ancestor)) continue
    const name = getDisplayName(ancestor.type) ?? undefined
    if (!name) continue
    if (!nearestAppParent && name !== own && isApp(ancestor)) nearestAppParent = name
    if (isIn(changed, ancestor) && isApp(ancestor)) return { name, kind: 'state' }
    if (isIn(mounted, ancestor)) {
      if (isApp(ancestor)) mountRoot = name
    } else if (mountRoot) {
      hasLeftMount = true
      break
    }
  }

  if (!mountRoot) return undefined
  // Everything up to the root mounted: this is the page's first render. Naming the
  // root provider would be useless, so name the component that owns the costly part.
  if (!hasLeftMount) return { name: nearestAppParent ?? mountRoot, kind: 'initial' }

  return { name: mountRoot, kind: 'mount' }
}

/**
 * Components that scheduled this update, from React's own updater tracking
 * (root.memoizedUpdaters, present in development and profiling builds). More
 * reliable than inferring the cause from state diffs.
 */
export function updaterNames(root: FiberRoot): string[] {
  const updaters = (root as unknown as { memoizedUpdaters?: Set<Fiber> }).memoizedUpdaters
  if (!updaters?.size) return []
  return [...updaters]
    .filter((fiber) => isCompositeFiber(fiber) && isApp(fiber))
    .map((fiber) => getDisplayName(fiber.type) ?? '')
    .filter(Boolean)
}
