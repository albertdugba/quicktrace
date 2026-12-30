import type { Fix, FixCheck, Issue } from '@quicktrace/core'
import type { Moment } from './moments'

export type Shown =
  | { type: 'fix'; issue: Issue; fix?: Fix; moment?: Moment }
  | { type: 'proof'; check: FixCheck }
  | { type: 'element' }

interface ShownInput {
  selected: Issue | null
  hasElement: boolean
  lastId: string | undefined
  moments: Moment[]
  fixChecks: FixCheck[]
  isWide: boolean
}

export function resolveShown(input: ShownInput): Shown | undefined {
  const { selected, lastId, moments, fixChecks } = input
  if (selected) return shownFix(selected, moments)
  if (input.hasElement) return { type: 'element' }

  const issues = moments.flatMap((moment) => moment.fixes.flatMap((fix) => fix.issues))
  const last = issues.find((issue) => issue.id === lastId)
  const proof = last ? undefined : fixChecks.find((check) => check.id === lastId && check.status === 'fixed')
  if (proof) return { type: 'proof', check: proof }
  if (!input.isWide) return undefined

  const first = last ?? moments.find((moment) => moment.fixes.length > 0)?.fixes[0]?.primary
  if (first) return shownFix(first, moments)

  const proved = moments[0]?.proved[0]
  return proved && { type: 'proof', check: proved }
}

export function shownIdOf(shown: Shown | undefined): string | undefined {
  if (shown?.type === 'fix') return shown.issue.id
  if (shown?.type === 'proof') return shown.check.id
  return undefined
}

function shownFix(issue: Issue, moments: Moment[]): Shown {
  const isAbout = (fix: Fix) => fix.issues.some((member) => member.id === issue.id)
  const moment = moments.find((candidate) => candidate.fixes.some(isAbout))
  return { type: 'fix', issue, fix: moment?.fixes.find(isAbout), moment }
}
