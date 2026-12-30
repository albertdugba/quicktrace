import type { Issue, RenderSummary, SourceLocation } from '@quicktrace/protocol'
import type { RenderSource, RenderWatch } from './collectors/context'
import { componentOf, elementRef, sourceOf } from './dom'
import { issuesInside, renderSummary, shapeOf, shiftSummary, summarizeInteractions } from './element/summaries'
import { recent } from './recent'
import type { IssueStore } from './store'
import type { Thresholds } from './thresholds'

export interface ElementReport {
  component?: string
  source?: SourceLocation
  label: string
  selector: string
  width: number
  height: number
  nodes: number
  depth: number
  since: number
  interactions: {
    count: number
    worst: number
    budget: number
    overBudget: number
    latest: Array<{ name: string; duration: number; at: number }>
    earlier: { count: number; worst: number }
  }
  renders: {
    commits: number
    count: number
    ms: number
    components: RenderSummary[]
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

/** Measures one element live. */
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
