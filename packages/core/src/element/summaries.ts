import type { Issue } from '@quicktrace/protocol'
import type { RenderWatch } from '../collectors/context'
import type { ElementReport } from '../element'
import type { RecentInteraction, RecentShift } from '../recent'
import type { IssueStore } from '../store'

const MAX_COUNTED_NODES = 20_000
const LATEST_SHOWN = 5

/** Whether `node` is `root` or inside it. */
export const isInside = (root: Element, node: Element | undefined) => !!node && (node === root || root.contains(node))

interface TreeShape {
  nodes: number
  depth: number
}

/** How many elements the subtree holds and how deep it goes. */
export function shapeOf(element: Element): TreeShape {
  const shape: TreeShape = { nodes: 0, depth: 0 }

  const walk = (node: Element, level: number) => {
    shape.nodes++
    shape.depth = Math.max(shape.depth, level)
    if (shape.nodes > MAX_COUNTED_NODES) return
    // a pathological subtree: stop counting
    for (const child of node.children) walk(child, level + 1)
  }

  walk(element, 0)

  return shape
}

const worstOf = (interactions: RecentInteraction[]) => Math.max(0, ...interactions.map((item) => item.duration))

/** Interactions on the element since watching began, plus a count of the ones before. */
export function summarizeInteractions(
  element: Element,
  interactions: RecentInteraction[],
  since: number,
  budget: number,
): ElementReport['interactions'] {
  const onElement = interactions.filter((interaction) => isInside(element, interaction.target.deref()))
  const during = onElement.filter((interaction) => interaction.start >= since)
  const before = onElement.filter((interaction) => interaction.start < since)

  return {
    count: during.length,
    worst: worstOf(during),
    budget,
    overBudget: during.filter((interaction) => interaction.duration >= budget).length,
    latest: during
      .slice(-LATEST_SHOWN)
      .reverse()
      .map((interaction) => ({ name: interaction.name, duration: interaction.duration, at: interaction.start })),
    earlier: { count: before.length, worst: worstOf(before) },
  }
}

/** Every framework render watch's components, merged, slowest first. */
export function renderSummary(watches: RenderWatch[]): ElementReport['renders'] {
  const reports = watches.map((watch) => watch.report())
  const components = reports.flatMap((report) => report.renders).sort((left, right) => right.selfMs - left.selfMs)
  const totalMs = components.reduce((total, render) => total + render.selfMs, 0)

  return {
    commits: reports.reduce((total, report) => total + report.commits, 0),
    count: components.reduce((total, render) => total + render.count, 0),
    ms: Math.round(totalMs * 10) / 10,
    components,
    supported: watches.length > 0,
  }
}

/** Shifts that moved the element or anything inside it. */
export function shiftSummary(element: Element, shifts: RecentShift[]): ElementReport['shifts'] {
  const moved = shifts.filter((shift) => shift.nodes.some((node) => isInside(element, node.deref())))

  return {
    count: moved.length,
    score: Number(moved.reduce((total, shift) => total + shift.value, 0).toFixed(4)),
  }
}

const isPoor = (issue: Issue) => Number(issue.severity === 'poor')

/** Issues seen on the element or anything inside it, worst first. */
export function issuesInside(element: Element, store: Pick<IssueStore, 'list' | 'elementsFor'>): Issue[] {
  return store
    .list()
    .filter((issue) => store.elementsFor(issue.id).some((issueElement) => isInside(element, issueElement)))
    .sort((left, right) => isPoor(right) - isPoor(left) || right.value - left.value)
}
