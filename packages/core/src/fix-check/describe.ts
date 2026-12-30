import type { FixCheck, FixTrigger } from '@quicktrace/protocol'
import { formatValue } from '../format-value'

/** What the developer has to do so the problem can be measured again. */
export function reproduceHint(trigger: FixTrigger, page: string): string {
  if (trigger.type === 'load') return `Reload ${page}`
  if (trigger.type === 'interaction') return `On ${page}, ${trigger.gesture} ${trigger.label} again`
  if (trigger.type === 'recurring') return `Keep ${page} open and visible for a few seconds`
  if (trigger.label) return `On ${page}, repeat what triggered it (it involved ${trigger.label})`

  return `On ${page}, repeat what triggered it`
}

/** One line on where a fix check stands, before and after. */
export function describeFixCheck(check: FixCheck): string {
  const before = formatValue(check.before, check.unit)
  const budget = formatValue(check.threshold.needsImprovement, check.unit)

  if (check.status === 'waiting') return `Waiting to measure again: ${reproduceHint(check.trigger, check.page)}.`

  if (check.status === 'still-slow') {
    return `Still over budget: ${before} → ${formatValue(check.after ?? check.before, check.unit)} (budget ${budget}).`
  }
  if (check.status === 'unverified') {
    const measured =
      check.after === undefined ? '' : ` It measured ${before} → ${formatValue(check.after, check.unit)}.`
    return `Can't confirm the fix: ${check.reason}.${measured} Make sure the page works, reload it, then check again.`
  }
  if (check.evidence === 'measured' && check.after !== undefined) {
    return `Fixed: ${before} → ${formatValue(check.after, check.unit)}, within the ${budget} budget.`
  }

  return `Fixed: it did not happen again after ${pastTrigger(check.trigger)} (was ${before}, budget ${budget}).`
}

function pastTrigger(trigger: FixTrigger): string {
  if (trigger.type === 'load') return 'a reload'
  if (trigger.type === 'interaction') return `another ${trigger.gesture} on ${trigger.label}`
  if (trigger.type === 'recurring') return 'the time it usually takes to recur'

  return 'you next used the page'
}
