import { EXPLAIN, formatValue, type Issue } from '@quicktrace/core'
import { treeName, whereOf } from '../panel/issue-names'
import { shortLabel } from './moment'

const LOAD_KINDS = new Set<Issue['kind']>(['slow-lcp', 'render-blocking', 'heavy-resource', 'oversized-image'])

// Things that happen in the first moments of a visit read better as "on load" than as a time.
const ON_LOAD_MS = 1000

/** What the row is about, leading with the thing you'd search your code for: a file, a function, a control. */
export function subjectOf(issue: Issue): string {
  if (issue.kind !== 'slow-interaction' || !issue.element) return treeName(issue)
  const name = shortLabel(issue.element.label)
  return String(issue.details.event ?? '').startsWith('key') ? `Typing in “${name}”` : `Click on “${name}”`
}

/** "18× budget", "+40% over": how far past its budget an issue is, for times and sizes. */
export function overBudget(issue: Issue): string {
  const budget = issue.threshold.needsImprovement

  if (issue.unit !== 'ms' && issue.unit !== 'bytes') return `budget ${formatValue(budget, issue.unit)}`

  const ratio = issue.value / budget
  if (ratio <= 1) return 'within budget'
  if (ratio >= 2) return `${ratio < 10 ? ratio.toFixed(1).replace(/\.0$/, '') : Math.round(ratio)}× budget`

  return `+${Math.round((ratio - 1) * 100)}% over`
}

/** The quiet line under the subject: the kind of problem, when it happened, and where, without repeating the subject. */
export function metaOf(issue: Issue, moment: number | undefined, visitStart: number): string[] {
  const parts = [EXPLAIN[issue.kind].label]
  const when = whenOf(issue, moment, visitStart)

  if (when) parts.push(when)
  // The file name alone: the full path is one click away in the inspector, and it crowds a narrow list.
  const where = whereOf(issue).split('/').pop() ?? ''
  const subject = subjectOf(issue)

  if (where && !subject.endsWith(where) && !where.startsWith(subject)) parts.push(where)

  return parts
}

function whenOf(issue: Issue, moment: number | undefined, visitStart: number): string | undefined {
  if (moment === undefined || moment < visitStart) return undefined

  const since = moment - visitStart
  if (LOAD_KINDS.has(issue.kind) || since < ON_LOAD_MS) return 'on load'

  return `at ${(since / 1000).toFixed(1)}s`
}

/** Whether a part of the quiet line is a file ("main.tsx:24", "storefront.css"), which reads as code. */
export function isFilePart(part: string): boolean {
  return /\.[a-z]{1,5}(:\d+)?$/i.test(part)
}
