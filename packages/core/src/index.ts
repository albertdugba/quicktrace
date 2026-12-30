import type { Capabilities, VitalsSnapshot } from '@quicktrace/protocol'
import { type AgentActivity, createAgentActivity } from './agent/activity'
import { detectCapabilities } from './capabilities'
import { collectAssets } from './collectors/assets'
import type { RenderSource } from './collectors/context'
import { collectFrames } from './collectors/frames'
import { collectLayoutShifts } from './collectors/layout'
import { collectLCP } from './collectors/lcp'
import { collectReflows, type ReflowCapture } from './collectors/reflow'
import { collectVitals } from './collectors/vitals'
import { type ElementWatch, watchElement } from './element'
import { createFixChecker, type FixChecker } from './fix-check/checker'
import { createIssueHistory, type IssueHistory } from './issue-history'
import { observableValue } from './observable-value'
import { createSampler } from './profiler'
import { type RouteTracker, routes as routeTracker } from './routes'
import { IssueStore } from './store'
import { createThreadLog, type ThreadLog } from './thread'
import { resolveThresholds, type Thresholds } from './thresholds'
import { createTimeline, type Timeline } from './timeline/timeline'
import { drawOnTrack } from './track'

export type * from '@quicktrace/protocol'
export type { AgentActivity, AgentCall } from './agent/activity'
export { connectAgent, type HotChannel } from './agent/bridge'
export { runAgentTool } from './agent/tools'
export type { RenderSource, RenderWatch } from './collectors/context'
export { describeConditions } from './conditions'
export { diagnose, type Finding } from './diagnose'
export { DOCS, type DocLink, docsFor, METRIC_DOCS, type MetricDoc } from './docs'
export { COMPONENT_ATTR, componentOf, elementRef, HOST_TAG, isOwnNode, SOURCE_ATTR, selectorFor, sourceOf } from './dom'
export type { ElementReport, ElementWatch } from './element'
export { EXPLAIN, type Explanation } from './explain'
export type { FixChecker } from './fix-check/checker'
export { describeFixCheck, reproduceHint } from './fix-check/describe'
export { buildFixes, type Fix } from './fixes'
export { formatIssueForAI, formatSource, formatValue, primaryLocation } from './format'
export { insightFor } from './insights'
export { inpOf, type RouteStats, type RouteTracker, routeKey } from './routes'
export { resolveLineColumn, resolvePosition, withElementSnippet } from './sourcemap'
export { captureStack, firstAppFrame, parseStack, resolveFrames } from './stack'
export { type Evidence, type IssueInput, IssueStore, type Measurement, type StoreEvent } from './store'
export type { ThreadFrame, ThreadSlice } from './thread'
export { DEFAULT_THRESHOLDS, rate, resolveThresholds, type Thresholds } from './thresholds'
export type { LoadSpan, Timeline, TimelineInteraction, TimelineShift, TimelineSnapshot } from './timeline/timeline'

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
  onCapabilities: (listener: (capabilities: Capabilities) => void) => () => void
  /** Measure one element live: its interactions, renders inside it, shifts and issues. */
  watchElement: (element: Element) => ElementWatch
  /** Recent long frames on the main thread, oldest first. */
  thread: Pick<ThreadLog, 'list' | 'subscribe'>
  /** Checks of whether an edit fixed an issue, measured on the page after the edit. */
  fixChecks: FixChecker
  /** Issues measured before the page last reloaded and not seen since. */
  issueHistory: IssueHistory
  /** What happened on the page (loading, interactions, shifts), for drawing a timeline. */
  timeline: Pick<Timeline, 'snapshot' | 'subscribe'>
  /** The coding agent's latest tool call in this page over MCP, recorded by the dev server bridge. */
  agent: AgentActivity
  /** Whether CPU sampling (JS Self-Profiling) is active. */
  profiling: boolean
  stop: () => void
}

declare global {
  interface Window {
    __QUICKTRACE__?: Quicktrace
  }
}

function createIssueStore(thread: ThreadLog, maxIssues: number | undefined): IssueStore {
  return new IssueStore({
    maxIssues,
    timeOf: (input) => (input.at ? performance.timeOrigin + input.at.end : Date.now()),
    onOccurrence(occurrence) {
      drawOnTrack(occurrence)
      if (occurrence.at) thread.tag(occurrence.at, occurrence.fingerprint)
    },
  })
}

// Angular apps need a moment after load before `ng` exists.
const ANGULAR_BOOT_MS = 500

/**
 * Without the bundler plugin the build mode is unknown. Frameworks that expose
 * dev-only globals tell us after they boot: Angular's `ng` debugging API.
 */
function detectDevBuildLater(instance: Quicktrace) {
  if (instance.capabilities().build !== 'unknown') return

  const check = () => {
    if ((globalThis as { ng?: unknown }).ng) instance.setCapabilities({ build: 'development' })
  }

  if (document.readyState === 'complete') setTimeout(check, ANGULAR_BOOT_MS)
  else addEventListener('load', () => setTimeout(check, ANGULAR_BOOT_MS), { once: true })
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
  const thread = createThreadLog()
  const store = createIssueStore(thread, options.maxIssues)
  const tracker = routeTracker()
  const issueHistory = createIssueHistory(store)
  const fixChecks = createFixChecker(store, () => tracker.current(), issueHistory.forget)
  const timeline = createTimeline()
  const agent = createAgentActivity()
  const sampler = createSampler()
  const renderSources: RenderSource[] = []
  const reflowWindows: Array<[number, number]> = []
  const context = { store, thresholds, sampler, renderSources, thread, reflowWindows }

  const vitals = observableValue<VitalsSnapshot>({})

  collectVitals((snapshot) => vitals.set({ ...snapshot }))

  const capabilities = observableValue(detectCapabilities(sampler))

  const stops = [
    collectReflows(context, options.reflowCapture),
    collectFrames(context),
    collectLayoutShifts(context),
    collectLCP(context),
    collectAssets(context),
    () => sampler?.stop(),
    () => tracker.stop(),
    () => fixChecks.stop(),
    () => issueHistory.stop(),
    () => timeline.stop(),
  ]

  const instance: Quicktrace = {
    store,
    thresholds,
    vitals: vitals.get,
    onVitals: vitals.subscribe,
    addRenderSource: (source) => {
      renderSources.push(source)
    },
    watchElement: (element) => watchElement(element, { store, thresholds, renderSources }),
    thread: { list: thread.list, subscribe: thread.subscribe },
    fixChecks,
    issueHistory,
    timeline: { snapshot: timeline.snapshot, subscribe: timeline.subscribe },
    agent,
    profiling: !!sampler,
    capabilities: capabilities.get,
    setCapabilities: (patch) => capabilities.set({ ...capabilities.get(), ...patch }),
    onCapabilities: capabilities.subscribe,
    routes: tracker,
    stop() {
      for (const stop of stops) stop()
      delete window.__QUICKTRACE__
    },
  }

  window.__QUICKTRACE__ = instance

  detectDevBuildLater(instance)

  return instance
}
