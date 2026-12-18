import { EXPLAIN, formatValue, type Issue } from '@quicktrace/core'
import { treeName, whereOf } from '../panel/issue-names'
import { shortLabel } from './moment'

// These can only happen while the page loads. Images and other downloads can arrive at any time, so they show when.
const LOAD_KINDS = new Set<Issue['kind']>(['slow-lcp', 'render-blocking'])

// Things that happen in the first moments of a visit read better as "on load" than as a time.
const ON_LOAD_MS = 1000

/** What the row is about, leading with the thing you'd search your code for: a file, a function, a control. */
export function subjectOf(issue: Issue): string {
  if (issue.kind !== 'slow-interaction' || !issue.element) return treeName(issue)
  const name = shortLabel(issue.element.label)
  return String(issue.details.event ?? '').startsWith('key') ? `Typing in “${name}”` : `Click on “${name}”`
}

/** "18× budget", "1.4× budget": how many budgets an issue is worth, one way for every column entry. */
export function overBudget(issue: Issue): string {
  const budget = issue.threshold.needsImprovement

  // A ratio is already a multiple ("100× larger than shown"); a multiple of that would read as a second, odd number.
  if (issue.unit === 'ratio') return `budget ${formatValue(budget, issue.unit)}`

  const ratio = issue.value / budget
  if (ratio <= 1) return 'within budget'

  return `${ratio < 10 ? ratio.toFixed(1).replace(/\.0$/, '') : Math.round(ratio)}× budget`
}

/** The quiet line under the subject: the kind of problem, when it happened, and where, without repeating the subject. */
export function metaOf(issue: Issue, moment: number | undefined, visitStart: number): string[] {
  const kindLabel = EXPLAIN[issue.kind].label
  const parts = [kindLabel]
  const when = whenOf(issue, moment, visitStart)

  if (when) parts.push(when)
  // The file name alone: the full path is one click away in the inspector, and it crowds a narrow list.
  const where = whereOf(issue).split('/').pop() ?? ''
  const subject = subjectOf(issue)

  // Without a code location, `whereOf` falls back to the kind's name, which the line already starts with.
  if (where && where !== kindLabel && !subject.endsWith(where) && !where.startsWith(subject)) parts.push(where)

  return parts
}

/** "on load" or "at 8.9s": when in the visit an issue happened, if known. */
export function whenOf(issue: Issue, moment: number | undefined, visitStart: number): string | undefined {
  if (moment === undefined || moment < visitStart) return undefined

  const since = moment - visitStart
  if (LOAD_KINDS.has(issue.kind) || since < ON_LOAD_MS) return 'on load'

  return `at ${(since / 1000).toFixed(1)}s`
}

/** Whether a part of the quiet line is a file ("main.tsx:24", "storefront.css"), which reads as code. */
export function isFilePart(part: string): boolean {
  return /\.[a-z]{1,5}(:\d+)?$/i.test(part)
}
