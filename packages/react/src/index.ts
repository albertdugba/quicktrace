import {
  elementRef,
  sourceOf,
  withElementSnippet,
  type Quicktrace,
  type RenderSummary,
} from '@quicktrace/core'
import {
  detectReactBuildType,
  getDisplayName,
  getRenderer,
  hasMemoCache,
  instrument,
  isCompositeFiber,
  traverseRenderedFibers,
  type Fiber,
  type FiberRoot,
} from 'bippy'
import { changedProps, contextChanged, hasTimings, hostElement, isStrictMode, selfTime, stateChanged } from './fiber'

/**
 * React adapter. Must load before react-dom (the bundler plugin injects it
 * first). Hooks into the React DevTools global hook to see every commit:
 * which components rendered, how long each took, and why.
 */

interface ComponentInfo {
  name: string
  file: string
  line: number
}

declare global {
  // Filled in by the bundler plugin: every component defined in app code.
  var __QT_COMPONENTS__: WeakMap<object, ComponentInfo> | undefined
}

/** Where an app component is defined; undefined for library components. */
function appInfo(fiber: Fiber): ComponentInfo | undefined {
  const registry = globalThis.__QT_COMPONENTS__
  if (!registry) return undefined
  const { elementType, type } = fiber as unknown as { elementType: object | null; type: object | null }
  return (elementType && registry.get(elementType)) || (type && registry.get(type)) || undefined
}

/** Without the registry (no bundler plugin) we can't tell, so treat everything as app code. */
const isApp = (fiber: Fiber) => !globalThis.__QT_COMPONENTS__ || !!appInfo(fiber)

interface Aggregate {
  /** Defined in app code (as opposed to a library like a router or icon set). */
  app: boolean
  definition?: ComponentInfo
  component: string
  count: number
  selfMs: number
  reasons: Set<string>
  isTrigger: boolean
  compiled: boolean
  host?: WeakRef<Element>
}

interface Commit {
  at: number
  aggregates: Aggregate[]
  /** App component whose state change (or mount) caused the costliest renders. */
  cause?: string
  causeKind?: 'state' | 'mount' | 'initial'
  /** React's scheduler priority for this update (user-blocking, normal, …). */
  priority?: string
  /** Rendered in the same task as the previous commit: a synchronous follow-up update. */
  cascading?: boolean
}

// Scheduler priorities as passed to onCommitFiberRoot (what React DevTools shows).
const PRIORITY: Record<number, string> = { 1: 'immediate', 2: 'user-blocking', 3: 'normal', 4: 'low', 5: 'idle' }

// A commit while this is set happened in the same task as the previous one.
let inSameTask = false
let lastCause: string | undefined

const MAX_COMMITS = 300

/** Elements the inspector asked us to measure: renders of instances inside them. */
interface Watch {
  el: Element
  byName: Map<string, Aggregate>
  commits: number
}
const watches = new Set<Watch>()
const commits: Commit[] = []
let registered = false

function reasonsFor(fiber: Fiber, phase: string): { reasons: string[]; trigger: boolean } {
  if (phase === 'mount') return { reasons: ['mount'], trigger: false }
  const state = stateChanged(fiber)
  const reasons = changedProps(fiber)
    .slice(0, 3)
    .map((name) => `props.${name}`)
  if (state) reasons.unshift('state')
  if (contextChanged(fiber)) reasons.push('context')
  if (!reasons.length) reasons.push('parent')
  return { reasons, trigger: state }
}

/**
 * Walks up from the costliest fiber to what caused it: the nearest app
 * component whose state changed, or, for a subtree that just mounted (a route
 * change), the top-most app component of that new subtree.
 */
function causeOf(
  fiber: Fiber,
  changed: Set<Fiber>,
  mounted: Set<Fiber>,
): { name: string; kind: 'state' | 'mount' | 'initial' } | undefined {
  const has = (set: Set<Fiber>, f: Fiber) => set.has(f) || (!!f.alternate && set.has(f.alternate))
  const own = getDisplayName(fiber.type)
  let mountRoot: string | undefined
  let nearestParent: string | undefined // closest app component above the costly one
  let leftMount = false
  for (let f: Fiber | null = fiber; f; f = f.return) {
    if (!isCompositeFiber(f)) continue
    const name = getDisplayName(f.type) ?? undefined
    if (!name) continue
    if (!nearestParent && name !== own && isApp(f)) nearestParent = name
    if (has(changed, f) && isApp(f)) return { name, kind: 'state' }
    if (has(mounted, f)) {
      if (isApp(f)) mountRoot = name
    } else if (mountRoot) {
      leftMount = true
      break // left the newly mounted subtree
    }
  }
  if (!mountRoot) return undefined
  // Everything up to the root mounted: this is the page's first render. Naming the
  // root provider would be useless, so name the component that owns the costly part.
  if (!leftMount) return { name: nearestParent ?? mountRoot, kind: 'initial' }
  return { name: mountRoot, kind: 'mount' }
}

/** Build and feature facts about the running React, reported to Quicktrace once (and when they change). */
const reactCaps = { known: false, strictMode: false, compiler: false }

function reportCapabilities(qt: Quicktrace, root: FiberRoot, timed: boolean, strict: boolean, compiled: boolean) {
  const changed = !reactCaps.known || (strict && !reactCaps.strictMode) || (compiled && !reactCaps.compiler)
  if (!changed) return
  reactCaps.known = true
  reactCaps.strictMode ||= strict
  reactCaps.compiler ||= compiled
  const renderer = getRenderer(root.current)
  const type = renderer ? detectReactBuildType(renderer) : 'production'
  qt.setCapabilities({
    react: {
      version: (renderer as { version?: string } | null)?.version,
      // A production renderer that still records timings is react-dom/profiling.
      build: type === 'development' ? 'development' : timed ? 'profiling' : 'production',
      timings: timed,
      strictMode: reactCaps.strictMode,
      compiler: reactCaps.compiler,
    },
  })
}

/**
 * Components that scheduled this update, from React's own updater tracking
 * (root.memoizedUpdaters, present in development and profiling builds). More
 * reliable than inferring the cause from state diffs.
 */
function updaterNames(root: FiberRoot): string[] {
  const set = (root as unknown as { memoizedUpdaters?: Set<Fiber> }).memoizedUpdaters
  if (!set?.size) return []
  return [...set].filter((f) => isCompositeFiber(f) && isApp(f)).map((f) => getDisplayName(f.type) ?? '').filter(Boolean)
}

function onCommit(root: FiberRoot, priority?: number) {
  // Without React's profiler timer (normal production builds) every duration is 0:
  // keep counting renders, but don't pretend to know their cost.
  const timed = hasTimings(root.current)
  let strict = false
  let compiled = false
  const byName = new Map<string, Aggregate>()
  const changed = new Set<Fiber>()
  const mounted = new Set<Fiber>()
  const samples = new Map<Aggregate, Fiber>()
  // For each component, which app component renders most of its instances.
  const owners = new Map<Aggregate, Map<string, number>>()
  const touched = new Set<Watch>()
  traverseRenderedFibers(root, (fiber, phase) => {
    if (!isCompositeFiber(fiber)) return
    const component = getDisplayName(fiber.type) ?? 'Anonymous'
    const { reasons, trigger } = reasonsFor(fiber, phase)
    if (trigger) changed.add(fiber)
    if (phase === 'mount') mounted.add(fiber)
    let agg = byName.get(component)
    if (!agg) {
      const definition = appInfo(fiber)
      agg = { component, app: isApp(fiber), definition, count: 0, selfMs: 0, reasons: new Set(), isTrigger: false, compiled: hasMemoCache(fiber) }
      byName.set(component, agg)
    }
    agg.count++
    agg.selfMs += timed ? selfTime(fiber) : 0
    if (!strict && isStrictMode(fiber)) strict = true
    if (!compiled && hasMemoCache(fiber)) compiled = true
    reasons.forEach((r) => agg!.reasons.add(r))
    agg.isTrigger ||= trigger && agg.app
    if (!samples.has(agg)) samples.set(agg, fiber)
    for (let f = fiber.return; f; f = f.return) {
      if (!isCompositeFiber(f) || !isApp(f)) continue
      const owner = getDisplayName(f.type)
      if (owner && owner !== component) {
        const counts = owners.get(agg) ?? new Map<string, number>()
        counts.set(owner, (counts.get(owner) ?? 0) + 1)
        owners.set(agg, counts)
        break
      }
    }
    if (!agg.host) {
      const el = hostElement(fiber)
      if (el) agg.host = new WeakRef(el)
    }
    // Only while an element is being watched: is this instance inside it?
    if (watches.size) {
      const host = hostElement(fiber)
      if (host) {
        for (const w of watches) {
          if (w.el !== host && !w.el.contains(host)) continue
          let wa = w.byName.get(component)
          if (!wa) {
            wa = { ...agg, count: 0, selfMs: 0, reasons: new Set(), isTrigger: false, host: new WeakRef(host) }
            w.byName.set(component, wa)
          }
          wa.count++
          wa.selfMs += timed ? selfTime(fiber) : 0
          reasons.forEach((r) => wa!.reasons.add(r))
          wa.isTrigger ||= trigger && wa.app
          touched.add(w)
        }
      }
    }
  })
  for (const w of touched) w.commits++
  if (!byName.size) return

  const aggregates = [...byName.values()]
  const heaviest = [...aggregates].sort((a, b) => b.selfMs - a.selfMs)[0]
  const sample = heaviest && samples.get(heaviest)
  let cause = sample ? causeOf(sample, changed, mounted) : undefined
  // React knows who scheduled the update; trust it over our inference.
  const updaters = updaterNames(root)
  if (updaters.length && cause?.kind !== 'initial' && cause?.kind !== 'mount') cause = { name: updaters[0]!, kind: 'state' }
  for (const agg of byName.values()) if (updaters.includes(agg.component)) agg.isTrigger = true
  if (cause?.kind === 'initial' && heaviest) {
    // Name the component that renders most of the costly instances (e.g. the list, not the sidebar).
    const top = [...(owners.get(heaviest)?.entries() ?? [])].sort((a, b) => b[1] - a[1])[0]
    if (top) cause = { name: top[0], kind: 'initial' }
  }
  const cascading = inSameTask
  const commit: Commit = {
    at: performance.now(),
    aggregates,
    cause: cause?.name,
    causeKind: cause?.kind,
    priority: priority === undefined ? undefined : PRIORITY[priority],
    cascading,
  }
  const previousCause = lastCause
  lastCause = cause?.name
  if (!inSameTask) {
    inSameTask = true
    setTimeout(() => (inSameTask = false), 0)
  }
  if (cascading) commit.aggregates.forEach((a) => a.reasons.add(`cascading from <${previousCause ?? 'previous render'}>`))
  commits.push(commit)
  if (commits.length > MAX_COMMITS) commits.shift()

  const qt = window.__QUICKTRACE__
  if (qt) {
    register(qt)
    reportCapabilities(qt, root, timed, strict, compiled)
    if (timed) void reportSlowCommit(qt, commit)
  }
}

function toSummary(agg: Aggregate): RenderSummary {
  const el = agg.host?.deref()
  const def = agg.definition
  return {
    component: agg.component,
    count: agg.count,
    selfMs: Math.round(agg.selfMs * 10) / 10,
    reasons: [...agg.reasons].slice(0, 4),
    isTrigger: agg.isTrigger || undefined,
    compiled: agg.compiled || undefined,
    // Prefer where the component is defined; fall back to its first element.
    source: def ? { file: def.file, line: def.line, column: 1 } : el ? sourceOf(el) : undefined,
  }
}

function merge(list: Aggregate[]): Aggregate[] {
  const byName = new Map<string, Aggregate>()
  for (const a of list) {
    const m = byName.get(a.component)
    if (!m) {
      byName.set(a.component, { ...a, reasons: new Set(a.reasons) })
      continue
    }
    m.count += a.count
    m.selfMs += a.selfMs
    a.reasons.forEach((r) => m.reasons.add(r))
    m.isTrigger ||= a.isTrigger
    m.host ??= a.host
  }
  return [...byName.values()]
}

const commitCost = (c: Commit) => c.aggregates.reduce((sum, a) => sum + a.selfMs, 0)

/** App components first (trigger on top), library components only when they cost something. */
const rank = (list: Aggregate[]) =>
  list
    .filter((a) => a.app || a.selfMs >= 1)
    .sort((a, b) => Number(b.isTrigger) - Number(a.isTrigger) || Number(b.app) - Number(a.app) || b.selfMs - a.selfMs)
    .slice(0, 8)

async function reportSlowCommit(qt: Quicktrace, commit: Commit) {
  const totalMs = commit.aggregates.reduce((sum, a) => sum + a.selfMs, 0)
  if (totalMs < qt.thresholds['slow-render'].needsImprovement) return

  const byCost = [...commit.aggregates].sort((a, b) => b.selfMs - a.selfMs)
  // Aggregates are in tree order, so the first app one is the root-most app component.
  const isInitial = commit.causeKind === 'initial'
  const isMount = isInitial || commit.causeKind === 'mount' || commit.aggregates.every((a) => a.reasons.size === 1 && a.reasons.has('mount'))
  const trigger =
    commit.aggregates.find((a) => a.component === commit.cause) ??
    commit.aggregates.find((a) => a.isTrigger) ??
    commit.aggregates.find((a) => a.app) ??
    commit.aggregates[0]!
  const heaviest = byCost.find((a) => a !== trigger && a.app) ?? byCost.find((a) => a !== trigger) ?? trigger
  const componentCount = commit.aggregates.reduce((sum, a) => sum + a.count, 0)
  const wasted = commit.aggregates.filter((a) => a.reasons.size === 1 && a.reasons.has('parent'))
  const triggerEl = trigger.host?.deref()
  const element = triggerEl ? await withElementSnippet(elementRef(triggerEl)) : undefined
  // Unnamed library components (icons, wrappers) don't make a useful headline.
  const many = heaviest !== trigger && heaviest.count > 1 && (heaviest.app || heaviest.component !== 'Anonymous')
  // One component did most of the work (an expensive render, not a wide one):
  // name it and point at its code rather than the component that triggered it.
  const dominant = !isMount && !many && heaviest !== trigger && heaviest.app && heaviest.selfMs >= totalMs / 2 ? heaviest : undefined
  const blamed = dominant ?? trigger
  const definition = blamed.definition
    ? await withElementSnippet({ source: { file: blamed.definition.file, line: blamed.definition.line, column: 1 } })
    : undefined

  const title = dominant
    ? `<${dominant.component}> took ${Math.round(dominant.selfMs)}ms to re-render (update in <${trigger.component}>)`
    : isInitial
    ? many
      ? `Initial render of <${trigger.component}> mounted ${heaviest.count.toLocaleString()} × <${heaviest.component}>`
      : `Initial render of <${trigger.component}> took ${Math.round(totalMs)}ms`
    : isMount
    ? many
      ? `<${trigger.component}> mounted ${heaviest.count.toLocaleString()} × <${heaviest.component}>`
      : `<${trigger.component}> took ${Math.round(totalMs)}ms to mount`
    : many
      ? `<${trigger.component}> update rendered ${heaviest.count.toLocaleString()} × <${heaviest.component}>`
      : `<${trigger.component}> update re-rendered ${componentCount.toLocaleString()} components`

  qt.store.report(
    {
      // Same headline, same issue: only include the child when the title names it.
      fingerprint: `slow-render|${isInitial ? 'initial' : isMount ? 'mount' : 'update'}|${trigger.component}|${many || dominant ? heaviest.component : '*'}`,
      kind: 'slow-render',
      title,
      value: Math.round(totalMs),
      unit: 'ms',
      threshold: qt.thresholds['slow-render'],
      page: qt.routes.current(),
      element,
      callSite: definition?.source
        ? { functionName: blamed.component, source: definition.source }
        : element?.source
          ? { functionName: trigger.component, source: element.source }
          : undefined,
      renders: rank([...commit.aggregates]).map(toSummary),
      at: { start: commit.at - totalMs, end: commit.at },
      details: {
        componentsRendered: componentCount,
        cause: isInitial ? 'initial' : isMount ? 'mount' : 'state',
        renderMs: Math.round(totalMs),
        rerenderedOnlyBecauseParent: wasted.reduce((sum, a) => sum + a.count, 0),
        ...(commit.priority ? { priority: commit.priority } : {}),
        ...(commit.cascading ? { cascading: true } : {}),
      },
    },
    triggerEl ? { elements: [new WeakRef(triggerEl)] } : undefined,
  )
}

function register(qt: Quicktrace) {
  if (registered) return
  registered = true
  qt.addRenderSource({
    rendersBetween(start, end) {
      // Ignore trivial commits (a ticking clock elsewhere on the page) so they don't drown the signal.
      const inWindow = commits.filter((c) => c.at >= start && c.at <= end + 16 && commitCost(c) >= 1)
      return rank(merge(inWindow.flatMap((c) => c.aggregates))).map(toSummary)
    },
    watch(el) {
      const w: Watch = { el, byName: new Map(), commits: 0 }
      watches.add(w)
      return {
        report: () => ({ commits: w.commits, renders: rank([...w.byName.values()]).map(toSummary) }),
        stop: () => watches.delete(w),
      }
    },
  })
}

if (typeof window !== 'undefined') {
  instrument({
    name: 'quicktrace',
    onCommitFiberRoot(_rendererID, root, priority) {
      // Never let a Quicktrace bug break the app's commit.
      try {
        onCommit(root, typeof priority === 'number' ? priority : undefined)
      } catch (error) {
        console.debug('[quicktrace] skipped a React commit:', error)
      }
    },
  })
}
