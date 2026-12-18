import type { Issue, RenderSummary, SourceLocation } from '@quicktrace/protocol'
import type { RenderSource, RenderWatch } from './collectors/context'
import { componentOf, elementRef, sourceOf } from './dom'
import { issuesInside, renderSummary, shapeOf, shiftSummary, summarizeInteractions } from './element/summaries'
import { recent } from './recent'
import type { IssueStore } from './store'
import type { Thresholds } from './thresholds'

/** Everything Quicktrace knows about one element and what's inside it. */
export interface ElementReport {
  component?: string
  source?: SourceLocation
  label: string
  selector: string
  width: number
  height: number
  /** Elements in the subtree, the element included. */
  nodes: number
  /** Deepest nesting below the element. */
  depth: number
  /** performance.now() when watching started. */
  since: number
  interactions: {
    /** Since watching started. */
    count: number
    worst: number
    /** The configured slow-interaction budget the counts are measured against. */
    budget: number
    overBudget: number
    latest: Array<{ name: string; duration: number; at: number }>
    /** Before watching started, on this page load. */
    earlier: { count: number; worst: number }
  }
  renders: {
    /** Commits that rendered something inside the element since watching started. */
    commits: number
    count: number
    ms: number
    components: RenderSummary[]
    /** False when no framework adapter can watch renders. */
    supported: boolean
  }
  shifts: { count: number; score: number }
  issues: Issue[]
  connected: boolean
}

export interface ElementWatch {
  report(): ElementReport
  stop(): void
}

interface WatchElementOptions {
  store: IssueStore
  thresholds: Thresholds
  renderSources: RenderSource[]
}

/** Measures one element live: interactions, renders and shifts inside it since watching began, and its issues. */
export function watchElement(element: Element, deps: WatchElementOptions): ElementWatch {
  const since = performance.now()
  const watches: RenderWatch[] = deps.renderSources.flatMap((source) => (source.watch ? [source.watch(element)] : []))
  const budget = deps.thresholds['slow-interaction'].needsImprovement

  function report(): ElementReport {
    const ref = elementRef(element)
    const rect = element.getBoundingClientRect()

    return {
      component: componentOf(element),
      source: sourceOf(element),
      label: ref.label,
      selector: ref.selector,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      ...shapeOf(element),
      since,
      interactions: summarizeInteractions(element, recent.interactions, since, budget),
      renders: renderSummary(watches),
      shifts: shiftSummary(element, recent.shifts),
      issues: issuesInside(element, deps.store),
      connected: element.isConnected,
    }
  }

  return {
    report,
    stop: () => {
      for (const watch of watches) watch.stop()
    },
  }
}
