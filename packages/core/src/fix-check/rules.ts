import type { FixCheck, FixTrigger, Issue, IssueKind } from '@quicktrace/protocol'
import { primaryLocation } from '../primary-location'
import type { Measurement } from '../store'
import { rate } from '../thresholds'

const LOAD_KINDS = new Set<IssueKind>([
  'slow-lcp',
  'heavy-resource',
  'render-blocking',
  'oversized-image',
  'layout-shift',
])

export const SETTLE_AFTER_INTERACTION_MS = 3000
export const SETTLE_AFTER_LOAD_MS = 6000
export const LOAD_WINDOW_MS = 5000
// Errors this soon after a problem first shows come from the page settling, not from an edit.
const SETTLING_MS = 3000
const MIN_RECURRING_WAIT_MS = 3000
const MAX_RECURRING_WAIT_MS = 60_000

export interface InteractionSignal {
  at: number
  page: string
  matchedSelectors: string[]
}

export interface PageSignals {
  now: number
  page: string
  loadedAt: number
  visibleSince: number
  interactions: InteractionSignal[]
}

export interface Gesture {
  selector: string
  label: string
  gesture: string
}

/** How the problem can be made to happen again. */
export function triggerFor(issue: Issue, during?: Gesture): FixTrigger {
  if (LOAD_KINDS.has(issue.kind)) return { type: 'load' }

  const element = issue.element

  if (issue.kind === 'slow-interaction' && element) {
    const gesture = typeof issue.details.event === 'string' ? issue.details.event : 'interaction'
    return { type: 'interaction', selector: element.selector, label: element.label, gesture }
  }
  if (during) return { type: 'interaction', ...during }

  if (issue.count >= 2 && issue.lastSeen > issue.firstSeen) {
    return { type: 'recurring', everyMs: Math.round((issue.lastSeen - issue.firstSeen) / (issue.count - 1)) }
  }
  if (issue.at && issue.at.end <= LOAD_WINDOW_MS) return { type: 'load' }
  return { type: 'repeat', label: element?.label }
}

/** A new check for an issue, waiting for the problem's trigger to happen again. */
export function startCheck(issue: Issue, now: number, during?: Gesture, previous?: FixCheck): FixCheck {
  const trigger = triggerFor(issue, during)
  const isRetry = previous?.status === 'unverified' && (trigger.type === 'interaction' || trigger.type === 'repeat')

  return {
    id: issue.id,
    fingerprint: issue.fingerprint,
    kind: issue.kind,
    title: issue.title,
    page: issue.page,
    unit: issue.unit,
    threshold: issue.threshold,
    before: issue.value,
    file: primaryLocation(issue)?.file,
    renderedIn: issue.element?.source?.file,
    status: 'waiting',
    trigger,
    measuredAt: Math.max(issue.lastSeen, issue.firstSeen + SETTLING_MS),
    errorsSince: isRetry ? now : issue.lastSeen,
    startedAt: now,
  }
}

/** Whether a measurement is of the checked problem. */
export function measures(check: FixCheck, measurement: Measurement): 'exact' | 'related' | undefined {
  if (measurement.fingerprint === check.fingerprint) return 'exact'
  const isSameFile = !!check.file && measurement.file === check.file
  return isSameFile && measurement.kind === check.kind && measurement.page === check.page ? 'related' : undefined
}

/** Settles or reopens a check from a fresh measurement of its problem. */
export function applyMeasurement(
  check: FixCheck,
  value: number,
  at: number,
  match: 'exact' | 'related' = 'exact',
): FixCheck {
  if (at < check.startedAt || check.status === 'still-slow') return check

  const isOverBudget = !!rate(value, check.threshold)
  if (!isOverBudget && (check.status !== 'waiting' || match === 'related')) return check

  return {
    ...check,
    status: isOverBudget ? 'still-slow' : 'fixed',
    evidence: 'measured',
    after: value,
    reason: undefined,
    settledAt: at,
  }
}

/** Marks a waiting check fixed once its trigger happened again and the problem did not. */
export function settleByAbsence(check: FixCheck, signals: PageSignals): FixCheck {
  if (check.status !== 'waiting' || signals.page !== check.page) return check

  const settledAt = settleTime(check, signals)
  if (settledAt === undefined || settledAt > signals.now) return check

  return { ...check, status: 'fixed', evidence: 'not-repeated', settledAt: signals.now }
}

function settleTime(check: FixCheck, signals: PageSignals): number | undefined {
  const trigger = check.trigger

  if (trigger.type === 'load') {
    return signals.loadedAt > check.startedAt ? signals.loadedAt + SETTLE_AFTER_LOAD_MS : undefined
  }
  if (trigger.type === 'recurring') {
    const wait = Math.min(MAX_RECURRING_WAIT_MS, Math.max(MIN_RECURRING_WAIT_MS, trigger.everyMs * 3))
    return Math.max(check.startedAt, signals.loadedAt, signals.visibleSince) + wait
  }
  const selector = trigger.selector
  const repeated = signals.interactions.find(
    (interaction) =>
      interaction.at >= check.startedAt &&
      interaction.page === check.page &&
      (!selector || interaction.matchedSelectors.includes(selector)),
  )

  return repeated ? repeated.at + SETTLE_AFTER_INTERACTION_MS : undefined
}
