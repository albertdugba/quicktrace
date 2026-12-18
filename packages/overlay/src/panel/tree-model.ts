import { EXPLAIN, type Issue, primaryLocation } from '@quicktrace/core'
import { shortFile } from '../actions'
import { ownerOf, whereOf } from './issue-names'

const KIND_ORDER: Issue['kind'][] = [
  'slow-interaction',
  'long-frame',
  'slow-render',
  'forced-reflow',
  'layout-shift',
  'slow-lcp',
  'render-blocking',
  'heavy-resource',
  'oversized-image',
]

export type GroupBy = 'fixes' | 'kind' | 'component'

export const GROUP_KEY = 'quicktrace:groupBy'

export interface Bucket {
  key: string
  label: string
  /** File the component lives in, shown quietly next to it. */
  sub?: string
  kind?: Issue['kind']
  rows: GroupedIssue[]
}

/** The worst occurrence of a problem, with how many more there were like it. */
export interface GroupedIssue {
  issue: Issue
  more: number
}

const weight = (rows: Bucket['rows']) =>
  rows.reduce((total, row) => total + (row.issue.severity === 'poor' ? 1000 : 1) * (1 + row.more), 0)

export function buckets(rows: Bucket['rows'], groupBy: GroupBy): Bucket[] {
  if (groupBy === 'kind') {
    return KIND_ORDER.filter((kind) => rows.some((row) => row.issue.kind === kind)).map((kind) => ({
      key: kind,
      kind,
      label: EXPLAIN[kind].label,
      rows: rows.filter((row) => row.issue.kind === kind),
    }))
  }
  // By component: your components, each with everything wrong in it. Network and
  // page-level issues without an owner go last.
  const map = new Map<string, Bucket>()

  for (const row of rows) {
    const component = ownerOf(row.issue)
    const location = primaryLocation(row.issue)
    const key = bucketKey(component, location?.file)
    const bucket = map.get(key) ?? {
      key,
      label: bucketLabel(component, location?.file),
      sub: component && location ? shortFile(location.file) : undefined,
      rows: [],
    }
    bucket.rows.push(row)
    map.set(key, bucket)
  }

  return [...map.values()].sort(
    (left, right) =>
      Number(left.key === 'page') - Number(right.key === 'page') || weight(right.rows) - weight(left.rows),
  )
}

function bucketKey(component: string | undefined, file: string | undefined): string {
  if (component) return `c:${component}`
  if (file) return `f:${file}`
  return 'page'
}

function bucketLabel(component: string | undefined, file: string | undefined): string {
  if (component) return `<${component}>`
  if (file) return shortFile(file)
  return 'Page and network'
}

/** Same kind of problem at the same place = one row, showing the worst occurrence. */
export function group(issues: Issue[]): GroupedIssue[] {
  const groups = new Map<string, Issue[]>()

  for (const issue of issues) {
    const key = `${issue.kind}|${issue.page}|${whereOf(issue)}`
    groups.set(key, [...(groups.get(key) ?? []), issue])
  }
  const worst = (list: Issue[]) =>
    [...list].sort(
      (left, right) => Number(right.severity === 'poor') - Number(left.severity === 'poor') || right.value - left.value,
    )[0]!

  return [...groups.values()]
    .map((list) => ({ issue: worst(list), more: list.length - 1 }))
    .sort(
      (left, right) =>
        Number(right.issue.severity === 'poor') - Number(left.issue.severity === 'poor') ||
        right.issue.lastSeen - left.issue.lastSeen,
    )
}

/** The row arrow keys move to, clamped to the list. */
export function nextSelection(
  visible: Issue[],
  selectedId: string | undefined,
  key: 'ArrowDown' | 'ArrowUp',
): Issue | undefined {
  const at = visible.findIndex((issue) => issue.id === selectedId)
  const step = key === 'ArrowDown' ? 1 : -1
  return visible[Math.max(0, Math.min(visible.length - 1, at + step))]
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** "3 fixes · 5 issues" in the fixes view, "5 issues" otherwise. */
export function countLabel(view: GroupBy, fixCount: number, issueCount: number): string {
  const issues = plural(issueCount, 'issue', 'issues')
  return view === 'fixes' ? `${plural(fixCount, 'fix', 'fixes')} · ${issues}` : issues
}

interface SeverityCounts {
  poor: number
  warn: number
}

/** Poor and needs-improvement counts in a bucket, repeats included. */
export function severityCounts(rows: GroupedIssue[]): SeverityCounts {
  const total = rows.reduce((sum, row) => sum + 1 + row.more, 0)
  const poor = rows.filter((row) => row.issue.severity === 'poor').reduce((sum, row) => sum + 1 + row.more, 0)
  return { poor, warn: total - poor }
}

interface GaugeFill {
  /** How much of the gauge to fill, from 0 to 1. */
  fill: number
  over: boolean
}

/** The budget sits at 40% of the gauge; 2.5× the budget fills it. */
export function gaugeFill(value: number, budget: number): GaugeFill {
  const ratio = value / Math.max(budget, Number.EPSILON)
  return { fill: Math.min(1, 0.4 * ratio), over: ratio >= 2.5 }
}
