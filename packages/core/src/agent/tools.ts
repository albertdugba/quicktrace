import type { FixCheck, Issue } from '@quicktrace/protocol'
import { describeConditions } from '../conditions'
import { describeFixCheck, reproduceHint } from '../fix-check/describe'
import { formatIssueForAI, formatSource, primaryLocation } from '../format'
import { formatValue } from '../format-value'
import type { Quicktrace } from '../index'

/** What a tool call answers: text for the agent, and whether a fix check has been decided. */
export interface AgentToolResult {
  text: string
  isError?: boolean
  /** Set by `get_fix_check`: the check is no longer waiting. */
  isSettled?: boolean
}

/** Tools that act on one issue, by its id. */
const ISSUE_TOOLS: Record<string, (qt: Quicktrace, id: string) => AgentToolResult> = {
  get_issue: (qt, id) => getIssue(qt, id),
  verify_fix: (qt, id) => verifyFix(qt, id),
  get_fix_check: (qt, id) => getFixCheck(qt, id),
}

/** Runs one agent tool against the live page. Unknown tools and bad arguments come back as errors. */
export function runAgentTool(qt: Quicktrace, tool: string, args: Record<string, unknown>): AgentToolResult {
  if (tool === 'list_issues') return listIssues(qt, args)

  const runForIssue = ISSUE_TOOLS[tool]
  if (!runForIssue) return { text: `Unknown tool "${tool}".`, isError: true }

  const id = typeof args.id === 'string' ? args.id : undefined

  return id ? runForIssue(qt, id) : missingId()
}

function listIssues(qt: Quicktrace, args: Record<string, unknown>): AgentToolResult {
  const page = typeof args.page === 'string' ? args.page : undefined
  const severity = typeof args.severity === 'string' ? args.severity : undefined
  const summaries = (issues: Issue[]) =>
    issues
      .filter((issue) => (!page || issue.page === page) && (!severity || issue.severity === severity))
      .sort((left, right) => overBudget(right) - overBudget(left))
      .map((issue) => summaryLine(issue, qt.fixChecks.get(issue.id)))
  const current = summaries(qt.store.list())
  const past = summaries(qt.issueHistory.list().map(({ issue }) => issue))
  const conditions = describeConditions(qt.capabilities())
  const header = [`Page open: ${qt.routes.current()}`, ...conditions.map((line) => `Note: ${line}`)]

  const heading = current.length ? `${current.length} issue(s), worst first:` : 'No performance issues over budget.'
  const pastLines = past.length
    ? ['', `${past.length} from before the page last reloaded, not seen again since:`, ...past]
    : []

  return { text: [...header, '', heading, ...current, ...pastLines].join('\n') }
}

function summaryLine(issue: Issue, check: FixCheck | undefined): string {
  const location = primaryLocation(issue)
  const parts = [
    issue.id,
    issue.severity,
    issue.title,
    `${formatValue(issue.value, issue.unit)} (budget ${formatValue(issue.threshold.needsImprovement, issue.unit)})`,
    issue.page,
    location ? formatSource(location) : undefined,
    check ? `fix check: ${check.status}` : undefined,
  ]
  return `- ${parts.filter(Boolean).join(' · ')}`
}

function getIssue(qt: Quicktrace, id: string): AgentToolResult {
  const current = qt.store.get(id)
  const issue = current ?? qt.issueHistory.get(id)?.issue
  const check = qt.fixChecks.get(id)

  if (!issue) return check ? { text: `${check.title}\n\n${describeFixCheck(check)}` } : unknownIssue(id)

  const age = current ? '' : '\n\nMeasured before the page last reloaded; not seen again since.'
  const status = check ? `\n\n### Fix check\n${describeFixCheck(check)}` : ''

  return { text: `${formatIssueForAI(issue, qt.capabilities())}${age}${status}` }
}

function verifyFix(qt: Quicktrace, id: string): AgentToolResult {
  const current = qt.store.get(id)
  const past = current ? undefined : qt.issueHistory.get(id)
  const issue = current ?? past?.issue

  if (!issue) {
    const check = qt.fixChecks.get(id)
    return check ? { text: describeFixCheck(check) } : unknownIssue(id)
  }
  const check = qt.fixChecks.start(issue, past?.during)

  return {
    text: [
      `Checking ${id}: ${issue.title}, ${formatValue(issue.value, issue.unit)} before the fix.`,
      `To measure it again: ${reproduceHint(check.trigger, check.page)}.`,
      'Do that in the browser if you can drive it; otherwise ask the developer to. Then call wait_for_fix_check.',
    ].join('\n'),
  }
}

function getFixCheck(qt: Quicktrace, id: string): AgentToolResult {
  const check = qt.fixChecks.get(id)
  if (!check) return { text: `No fix check for ${id}. Call verify_fix first.`, isError: true }
  return { text: describeFixCheck(check), isSettled: check.status !== 'waiting' }
}

// How far over budget, relative to the budget, so ms, bytes and ratios compare.
function overBudget(issue: Issue): number {
  return issue.value / issue.threshold.needsImprovement
}

function missingId(): AgentToolResult {
  return { text: 'Pass the issue id, e.g. "qt_…", from list_issues.', isError: true }
}

function unknownIssue(id: string): AgentToolResult {
  return {
    text: `No issue ${id} on this page or from its recent loads. Call list_issues for current ids.`,
    isError: true,
  }
}
