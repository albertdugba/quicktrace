import { buildFixes, type FixCheck, type Issue, type IssueKind } from '@quicktrace/core'

export type GroupKey = 'respond' | 'load' | 'move'

const GROUP_LABEL: Record<GroupKey, string> = {
  respond: 'Slow to respond',
  load: 'Slow to load',
  move: 'Page moved',
}

const GROUP_OF: Record<IssueKind, GroupKey> = {
  'slow-interaction': 'respond',
  'forced-reflow': 'respond',
  'long-frame': 'respond',
  'slow-render': 'respond',
  'slow-lcp': 'load',
  'render-blocking': 'load',
  'heavy-resource': 'load',
  'oversized-image': 'load',
  'layout-shift': 'move',
}

/** An open issue, with the symptoms that go away when it is fixed nested under it. */
export interface IssueRow {
  type: 'issue'
  issue: Issue
  symptoms: Issue[]
}

/** An issue a fix check proved fixed: it has left the store, but the before → after stays in view. */
export interface FixedRow {
  type: 'fixed'
  check: FixCheck
}

export type Row = IssueRow | FixedRow

export interface Group {
  key: GroupKey
  label: string
  rows: Row[]
}

const ORDER: GroupKey[] = ['respond', 'load', 'move']

/**
 * Issues as one row per root cause in the panel's three groups, newest first: the group and the row
 * a new issue lands in rise to the top, so what just happened is what you see. Fixed checks stay last.
 */
export function groupIssues(issues: Issue[], checks: FixCheck[], page: string): Group[] {
  const rows = new Map<GroupKey, Row[]>(ORDER.map((key) => [key, []]))

  for (const fix of buildFixes(issues)) {
    rows.get(GROUP_OF[fix.primary.kind])!.push({ type: 'issue', issue: fix.primary, symptoms: fix.issues.slice(1) })
  }
  const open = new Set(issues.map((issue) => issue.id))

  for (const check of checks) {
    if (check.status !== 'fixed' || open.has(check.id) || (page !== 'all' && check.page !== page)) continue
    rows.get(GROUP_OF[check.kind])!.push({ type: 'fixed', check })
  }

  return ORDER.map((key) => ({ key, label: GROUP_LABEL[key], rows: newestFirst(rows.get(key)!) }))
    .filter((group) => group.rows.length > 0)
    .sort((left, right) => arrivedAt(right.rows[0]!) - arrivedAt(left.rows[0]!))
}

// A row is as new as the latest issue in it: a new symptom under an old cause brings the cause back up.
function arrivedAt(row: Row): number {
  if (row.type === 'fixed') return Number.NEGATIVE_INFINITY
  return Math.max(row.issue.firstSeen, ...row.symptoms.map((symptom) => symptom.firstSeen))
}

// Stable, so rows that arrived together keep the worth-fixing order buildFixes gave them.
function newestFirst(rows: Row[]): Row[] {
  return [...rows].sort((left, right) => arrivedAt(right) - arrivedAt(left))
}

/** Every open issue in display order, root causes before their symptoms, for keyboard movement. */
export function visibleIssues(groups: Group[]): Issue[] {
  return groups.flatMap((group) =>
    group.rows.flatMap((row) => (row.type === 'issue' ? [row.issue, ...row.symptoms] : [])),
  )
}

const SYMPTOM_NOTES: Partial<Record<IssueKind, string>> = {
  'forced-reflow': 'caused by the layout thrashing above',
  'long-frame': 'caused by the long task above',
  'slow-render': 'caused by the slow render above',
  'heavy-resource': 'the same file as above',
  'oversized-image': 'the same file as above',
}

/** Why a symptom sits under its cause, in words. */
export function symptomNote(cause: Issue): string {
  return SYMPTOM_NOTES[cause.kind] ?? 'goes away with the fix above'
}
