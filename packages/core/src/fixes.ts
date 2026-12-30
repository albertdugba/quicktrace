import type { Issue, IssueKind, Severity, SourceLocation } from '@quicktrace/protocol'
import { ACTIONS } from './fixes/actions'
import { PAYOFFS, type Payoff } from './fixes/payoffs'
import { reasonFor } from './fixes/reasons'
import { CODE_KINDS, codeFunction, method } from './fixes/shared'
import { primaryLocation } from './format'

export interface Fix {
  primary: Issue
  issues: Issue[]
  severity: Severity
  action: string
  why: string
  where?: SourceLocation
  payoff: Payoff
  weight: number
}

const CAUSE_ORDER: IssueKind[] = ['forced-reflow', 'long-frame', 'slow-render', 'slow-interaction']

const pathOf = (url: string) => url.split('?')[0]!

function rootKey(issue: Issue, heavyFiles: ReadonlySet<string>): string {
  const source = issue.element?.source
  if (issue.kind === 'oversized-image' && source && !heavyFiles.has(pathOf(issue.resourceURL ?? ''))) {
    return `img|${source.file}:${source.line}`
  }

  const isFileIssue = issue.kind === 'heavy-resource' || issue.kind === 'oversized-image'
  if (isFileIssue && issue.resourceURL) return `res|${pathOf(issue.resourceURL)}`

  if (CODE_KINDS.includes(issue.kind)) {
    const appFunction = codeFunction(issue)
    if (appFunction) return `fn|${appFunction.file}|${method(appFunction.name)}`
  }

  return `one|${issue.id}`
}

function groupByRoot(issues: Issue[]): Issue[][] {
  const heavyFiles = new Set(
    issues.filter((issue) => issue.kind === 'heavy-resource').map((issue) => pathOf(issue.resourceURL ?? '')),
  )
  const groups = new Map<string, Issue[]>()
  for (const issue of issues) {
    const key = rootKey(issue, heavyFiles)
    groups.set(key, [...(groups.get(key) ?? []), issue])
  }
  return [...groups.values()]
}

const severityOf = (group: Issue[]): Severity =>
  group.some((issue) => issue.severity === 'poor') ? 'poor' : 'needs-improvement'

const causeRank = (issue: Issue) => CAUSE_ORDER.indexOf(issue.kind) + 1 || 99
const heavyFirst = (issue: Issue) => (issue.kind === 'heavy-resource' ? -1 : 0)
const isPoor = (issue: Issue) => Number(issue.severity === 'poor')
const overPoor = (issue: Issue) => issue.value / issue.threshold.poor

function orderWithinFix(group: Issue[]): Issue[] {
  return [...group].sort(
    (left, right) =>
      heavyFirst(left) - heavyFirst(right) ||
      causeRank(left) - causeRank(right) ||
      isPoor(right) - isPoor(left) ||
      overPoor(right) - overPoor(left),
  )
}

function weightOf(group: Issue[]): number {
  const worstRatio = Math.max(...group.map((issue) => issue.value / Math.max(issue.threshold.poor, Number.EPSILON)))
  return worstRatio + (severityOf(group) === 'poor' ? 100 : 0)
}

function toFix(group: Issue[]): Fix {
  const ordered = orderWithinFix(group)
  const primary = ordered[0]!

  return {
    primary,
    issues: ordered,
    severity: severityOf(group),
    action: ACTIONS[primary.kind](primary, ordered),
    why: reasonFor(primary, ordered),
    where: primaryLocation(primary) ?? primary.element?.source,
    payoff: PAYOFFS[primary.kind](primary, ordered),
    weight: weightOf(group),
  }
}

/** Fixes for a list of issues, most worth doing first. */
export function buildFixes(issues: Issue[]): Fix[] {
  return groupByRoot(issues)
    .map(toFix)
    .sort((left, right) => right.weight - left.weight)
}
