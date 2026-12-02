import type { Issue, RenderSummary, SourceLocation } from '@quicktrace/protocol'
import type { RenderSource, RenderWatch } from './collectors/context'
import { componentOf, elementRef, sourceOf } from './dom'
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

const inside = (root: Element, node: Element | undefined) => !!node && (node === root || root.contains(node))

function shape(el: Element): { nodes: number; depth: number } {
  let nodes = 0
  let depth = 0
  const walk = (node: Element, d: number) => {
    nodes++
    if (d > depth) depth = d
    if (nodes > 20_000) return // a pathological subtree: stop counting
    for (const child of node.children) walk(child, d + 1)
  }
  walk(el, 0)
  return { nodes, depth }
}

export function watchElement(
  el: Element,
  deps: { store: IssueStore; thresholds: Thresholds; renderSources: RenderSource[] },
): ElementWatch {
  const since = performance.now()
  const watches: RenderWatch[] = deps.renderSources.flatMap((s) => (s.watch ? [s.watch(el)] : []))
  const budget = deps.thresholds['slow-interaction'].needsImprovement

  return {
    stop: () => {
      for (const watch of watches) watch.stop()
    },
    report() {
      const ref = elementRef(el)
      const rect = el.getBoundingClientRect()
      const mine = recent.interactions.filter((i) => inside(el, i.target.deref()))
      const now = mine.filter((i) => i.start >= since)
      const before = mine.filter((i) => i.start < since)
      const renderReports = watches.map((w) => w.report())
      const components = renderReports.flatMap((r) => r.renders).sort((a, b) => b.selfMs - a.selfMs)
      const shifts = recent.shifts.filter((s) => s.nodes.some((n) => inside(el, n.deref())))
      return {
        component: componentOf(el),
        source: sourceOf(el),
        label: ref.label,
        selector: ref.selector,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        ...shape(el),
        since,
        interactions: {
          count: now.length,
          worst: Math.max(0, ...now.map((i) => i.duration)),
          budget,
          overBudget: now.filter((i) => i.duration >= budget).length,
          latest: now
            .slice(-5)
            .reverse()
            .map((i) => ({ name: i.name, duration: i.duration, at: i.start })),
          earlier: { count: before.length, worst: Math.max(0, ...before.map((i) => i.duration)) },
        },
        renders: {
          commits: renderReports.reduce((s, r) => s + r.commits, 0),
          count: components.reduce((s, r) => s + r.count, 0),
          ms: Math.round(components.reduce((s, r) => s + r.selfMs, 0) * 10) / 10,
          components,
          supported: watches.length > 0,
        },
        shifts: { count: shifts.length, score: Number(shifts.reduce((s, x) => s + x.value, 0).toFixed(4)) },
        issues: deps.store
          .list()
          .filter((issue) => deps.store.elementsFor(issue.id).some((x) => inside(el, x)))
          .sort((a, b) => Number(b.severity === 'poor') - Number(a.severity === 'poor') || b.value - a.value),
        connected: el.isConnected,
      }
    },
  }
}
