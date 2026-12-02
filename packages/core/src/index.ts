import type { Capabilities, VitalsSnapshot } from '@quicktrace/protocol'
import { detectCapabilities } from './capabilities'
import { collectAssets } from './collectors/assets'
import { collectFrames } from './collectors/frames'
import type { RenderSource } from './collectors/context'
import { collectLayoutShifts, collectLCP } from './collectors/layout'
import { collectReflows, type ReflowCapture } from './collectors/reflow'
import { createSampler } from './profiler'
import { routes as routeTracker, type RouteTracker } from './routes'
import { collectVitals } from './collectors/vitals'
import { IssueStore } from './store'
import { drawOnTrack } from './track'
import { watchElement, type ElementWatch } from './element'
import { resolveThresholds, type Thresholds } from './thresholds'

export { IssueStore, type Evidence, type IssueInput, type StoreEvent } from './store'
export { DEFAULT_THRESHOLDS, rate, resolveThresholds, type Thresholds } from './thresholds'
export { EXPLAIN, type Explanation } from './explain'
export { DOCS, METRIC_DOCS, docsFor, type DocLink, type MetricDoc } from './docs'
export { diagnose, type Finding } from './diagnose'
export { describeConditions } from './conditions'
export { insightFor } from './insights'
export { formatIssueForAI, formatSource, formatValue, primaryLocation } from './format'
export { buildFixes, type Fix } from './fixes'
export { COMPONENT_ATTR, HOST_TAG, SOURCE_ATTR, componentOf, elementRef, isOwnNode, selectorFor, sourceOf } from './dom'
export { resolvePosition, resolveLineColumn, withElementSnippet } from './sourcemap'
export { captureStack, firstAppFrame, parseStack, resolveFrames } from './stack'
export type { RenderSource, RenderWatch } from './collectors/context'
export type { ElementReport, ElementWatch } from './element'
export { inpOf, routeKey, type RouteStats, type RouteTracker } from './routes'
export type * from '@quicktrace/protocol'

export interface StartOptions {
  thresholds?: Partial<Thresholds>
  /** How forced reflows are captured; see ReflowCapture. Default 'auto'. */
  reflowCapture?: ReflowCapture
  maxIssues?: number
}

export interface Quicktrace {
  store: IssueStore
  thresholds: Thresholds
  vitals: () => VitalsSnapshot
  onVitals: (listener: (snapshot: VitalsSnapshot) => void) => () => void
  /** Framework adapters register here to attach render data to issues. */
  addRenderSource: (source: RenderSource) => void
  /** Client-side routes visited, with per-route metrics. */
  routes: RouteTracker
  /** Measurement conditions: build, browser support, sampling, framework details. */
  capabilities: () => Capabilities
  /** Framework adapters report what they detect (e.g. React build type). */
  setCapabilities: (patch: Partial<Capabilities>) => void
  onCapabilities: (listener: (c: Capabilities) => void) => () => void
  /** Measure one element live: its interactions, renders inside it, shifts and issues. */
  watchElement: (el: Element) => ElementWatch
  /** Whether CPU sampling (JS Self-Profiling) is active. */
  profiling: boolean
  stop: () => void
}

declare global {
  interface Window {
    __QUICKTRACE__?: Quicktrace
  }
}

/**
 * Starts all collectors. Call as early as possible: layout-shift, LCP and
 * resource entries are read from the buffer, but forced-reflow and interaction
 * attribution only work from the moment observers are attached.
 *
 * Idempotent: a second call (e.g. after HMR) returns the running instance.
 */
export function start(options: StartOptions = {}): Quicktrace {
  if (typeof window === 'undefined') throw new Error('quicktrace: start() must run in the browser')
  if (window.__QUICKTRACE__) return window.__QUICKTRACE__

  const thresholds = resolveThresholds(options.thresholds)
  const store = new IssueStore({ maxIssues: options.maxIssues, onOccurrence: drawOnTrack })
  const tracker = routeTracker()
  const sampler = createSampler()
  const renderSources: RenderSource[] = []
  const ctx = { store, thresholds, sampler, renderSources, reflowWindows: [] as Array<[number, number]> }

  let vitals: VitalsSnapshot = {}
  const vitalListeners = new Set<(s: VitalsSnapshot) => void>()
  collectVitals((snapshot) => {
    vitals = { ...snapshot }
    vitalListeners.forEach((l) => l(vitals))
  })

  let caps = detectCapabilities(sampler)
  const capListeners = new Set<(c: Capabilities) => void>()

  const stops = [
    collectReflows(ctx, options.reflowCapture),
    collectFrames(ctx),
    collectLayoutShifts(ctx),
    collectLCP(ctx),
    collectAssets(ctx),
    () => sampler?.stop(),
    () => tracker.stop(),
  ]

  const instance: Quicktrace = {
    store,
    thresholds,
    vitals: () => vitals,
    onVitals(listener) {
      vitalListeners.add(listener)
      return () => vitalListeners.delete(listener)
    },
    addRenderSource(source) {
      renderSources.push(source)
    },
    watchElement: (el) => watchElement(el, { store, thresholds, renderSources }),
    profiling: !!sampler,
    capabilities: () => caps,
    setCapabilities(patch) {
      caps = { ...caps, ...patch }
      capListeners.forEach((l) => l(caps))
    },
    onCapabilities(listener) {
      capListeners.add(listener)
      return () => capListeners.delete(listener)
    },
    routes: tracker,
    stop() {
      stops.forEach((s) => s())
      delete window.__QUICKTRACE__
    },
  }
  window.__QUICKTRACE__ = instance

  // Without the bundler plugin the build mode is unknown. Frameworks that expose
  // dev-only globals tell us after they boot: Angular's `ng` debugging API.
  if (caps.build === 'unknown') {
    const check = () => {
      if ((globalThis as { ng?: unknown }).ng) instance.setCapabilities({ build: 'development' })
    }
    if (document.readyState === 'complete') setTimeout(check, 500)
    else addEventListener('load', () => setTimeout(check, 500), { once: true })
  }
  return instance
}
