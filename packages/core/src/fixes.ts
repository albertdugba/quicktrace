import type { Issue, IssueKind, Severity, SourceLocation } from '@quicktrace/protocol'
import { ACTIONS } from './fixes/actions'
import { PAYOFFS, type Payoff } from './fixes/payoffs'
import { reasonFor } from './fixes/reasons'
import { CODE_KINDS, codeFunction, method } from './fixes/shared'
import { primaryLocation } from './format'

/**
 * Issues turned into fixes: what to do, what it fixes, and roughly what it buys.
 *
 * Issues with one root cause become one fix: a slow click and the forced reflow
 * inside its handler; a heavy image and that same image being oversized. Each
 * fix leads with an action ("Batch the layout reads in `arrange()`") and an
 * estimated payoff ("−787ms per click"), so the list answers "what do I do?".
 */
export interface Fix {
  /** The issue the fix is about (its root cause); selecting the fix opens it. */
  primary: Issue
  /** Every issue this fix resolves, primary first. */
  issues: Issue[]
  severity: Severity
  /** The action, with `code` spans: "Batch the layout reads in `arrange()`". */
  action: string
  /** What's wrong, briefly: 'makes the click on "Arrange tiles" take 832ms'. */
  why: string
  /** Where to make the change. */
  where?: SourceLocation
  payoff: Payoff
  /** Bigger is more worth fixing; used for ordering. */
  weight: number
}

/** Within a code fix, the cause leads, the symptom follows. */
const CAUSE_ORDER: IssueKind[] = ['forced-reflow', 'long-frame', 'slow-render', 'slow-interaction']

const pathOf = (url: string) => url.split('?')[0]!

/** One code change or one file fixes it everywhere, so these group across pages. */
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

/** The heavy file leads a file fix; in a code fix the cause leads; then the worst. */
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
