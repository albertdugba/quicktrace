import { type FixCheck, formatValue } from '@quicktrace/core'

const FASTER: Partial<Record<FixCheck['unit'], string>> = { ms: 'faster', bytes: 'lighter' }

export function afterText(check: FixCheck): string {
  if (check.after !== undefined) return formatValue(check.after, check.unit)
  return `under ${formatValue(check.threshold.needsImprovement, check.unit)}`
}

export function proofHeadline(check: FixCheck): string {
  if (check.after === undefined) return `Fixed: now ${afterText(check)}`
  const word = FASTER[check.unit]
  if (word) return `Fixed: ${formatValue(check.before - check.after, check.unit)} ${word}`
  return `Fixed: ${formatValue(check.before, check.unit)} is now ${formatValue(check.after, check.unit)}`
}
