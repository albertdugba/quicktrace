import {
  type Fiber,
  type FiberRoot,
  getDisplayName,
  hasMemoCache,
  isCompositeFiber,
  traverseRenderedFibers,
} from 'bippy'
import { reasonsFor } from './cause'
import { hasTimings, hostElement, isStrictMode, selfTime } from './fiber'
import type { Aggregate, Watch } from './model'
import { appInfo, isApp } from './registry'

/** What one commit rendered, grouped by component, with what cause resolution needs. */
export interface CommitScan {
  isTimed: boolean
  isStrict: boolean
  isCompiled: boolean
  byName: Map<string, Aggregate>
  changed: Set<Fiber>
  mounted: Set<Fiber>
  /** One fiber per component, to walk up from. */
  samples: Map<Aggregate, Fiber>
  /** For each component, how many of its instances each app component renders. */
  owners: Map<Aggregate, Map<string, number>>
}

interface Render {
  selfMs: number
  reasons: string[]
  trigger: boolean
}

export function scanCommit(root: FiberRoot, watches: Set<Watch>): CommitScan {
  // Without React's profiler timer (normal production builds) every duration is 0:
  // keep counting renders, but don't pretend to know their cost.
  const scan = emptyScan(hasTimings(root.current))
  const touched = new Set<Watch>()

  traverseRenderedFibers(root, (fiber, phase) => {
    if (!isCompositeFiber(fiber)) return

    const component = getDisplayName(fiber.type) ?? 'Anonymous'
    const { reasons, trigger } = reasonsFor(fiber, phase)
    const render = { selfMs: scan.isTimed ? selfTime(fiber) : 0, reasons, trigger }

    if (trigger) scan.changed.add(fiber)
    if (phase === 'mount') scan.mounted.add(fiber)
    scan.isStrict ||= isStrictMode(fiber)
    scan.isCompiled ||= hasMemoCache(fiber)

    const aggregate = aggregateFor(scan.byName, component, fiber)

    addRender(aggregate, render)
    if (!scan.samples.has(aggregate)) scan.samples.set(aggregate, fiber)
    countOwner(scan.owners, aggregate, ownerOf(fiber, component))
    aggregate.host ??= hostRef(fiber)
    if (watches.size) recordInWatches({ watches, touched, fiber, aggregate, render })
  })

  for (const watch of touched) watch.commits++

  return scan
}

function emptyScan(isTimed: boolean): CommitScan {
  return {
    isTimed,
    isStrict: false,
    isCompiled: false,
    byName: new Map(),
    changed: new Set(),
    mounted: new Set(),
    samples: new Map(),
    owners: new Map(),
  }
}

function aggregateFor(byName: Map<string, Aggregate>, component: string, fiber: Fiber): Aggregate {
  const existing = byName.get(component)
  if (existing) return existing

  const aggregate: Aggregate = {
    component,
    app: isApp(fiber),
    definition: appInfo(fiber),
    count: 0,
    selfMs: 0,
    reasons: new Set(),
    isTrigger: false,
    compiled: hasMemoCache(fiber),
  }

  byName.set(component, aggregate)

  return aggregate
}

function addRender(aggregate: Aggregate, render: Render) {
  aggregate.count++
  aggregate.selfMs += render.selfMs
  for (const reason of render.reasons) aggregate.reasons.add(reason)
  aggregate.isTrigger ||= render.trigger && aggregate.app
}

/** The nearest app component above this one with a different name. */
function ownerOf(fiber: Fiber, component: string): string | undefined {
  for (let ancestor = fiber.return; ancestor; ancestor = ancestor.return) {
    if (!isCompositeFiber(ancestor) || !isApp(ancestor)) continue
    const owner = getDisplayName(ancestor.type)
    if (owner && owner !== component) return owner
  }
  return undefined
}

function countOwner(owners: CommitScan['owners'], aggregate: Aggregate, owner: string | undefined) {
  if (!owner) return

  const counts = owners.get(aggregate) ?? new Map<string, number>()

  counts.set(owner, (counts.get(owner) ?? 0) + 1)
  owners.set(aggregate, counts)
}

function hostRef(fiber: Fiber): WeakRef<Element> | undefined {
  const element = hostElement(fiber)
  return element ? new WeakRef(element) : undefined
}

interface RecordInWatchesOptions {
  watches: Set<Watch>
  touched: Set<Watch>
  fiber: Fiber
  aggregate: Aggregate
  render: Render
}

/** Adds this render to every watched element that contains it. */
function recordInWatches({ watches, touched, fiber, aggregate, render }: RecordInWatchesOptions) {
  const host = hostElement(fiber)
  if (!host) return

  for (const watch of watches) {
    if (watch.element !== host && !watch.element.contains(host)) continue
    addRender(watchAggregateFor(watch, aggregate, host), render)
    touched.add(watch)
  }
}

function watchAggregateFor(watch: Watch, aggregate: Aggregate, host: Element): Aggregate {
  const existing = watch.byName.get(aggregate.component)
  if (existing) return existing

  const fresh = {
    ...aggregate,
    count: 0,
    selfMs: 0,
    reasons: new Set<string>(),
    isTrigger: false,
    host: new WeakRef(host),
  }

  watch.byName.set(aggregate.component, fresh)

  return fresh
}
