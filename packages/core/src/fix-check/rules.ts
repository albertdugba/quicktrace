import type { FixCheck, FixTrigger, Issue, IssueKind } from '@quicktrace/protocol'
import { primaryLocation } from '../primary-location'
import type { Measurement } from '../store'
import { rate } from '../thresholds'

// Problems measured while the page loads: only a reload can show them again.
const LOAD_KINDS = new Set<IssueKind>([
  'slow-lcp',
  'heavy-resource',
  'render-blocking',
  'oversized-image',
  'layout-shift',
])

/** Slow interactions are reported a few seconds after the gesture (frame batching, source maps). */
export const SETTLE_AFTER_INTERACTION_MS = 3000
/** LCP settles at 5s on a quiet page; images are scanned when the browser is idle. */
export const SETTLE_AFTER_LOAD_MS = 6000
/** Work this early in a page's life happened while it loaded: a reload repeats it. */
export const LOAD_WINDOW_MS = 5000
// Errors this soon after a problem first shows come from the page settling, not from an edit made in response.
const SETTLING_MS = 3000
const MIN_RECURRING_WAIT_MS = 3000
const MAX_RECURRING_WAIT_MS = 60_000

/** An interaction the developer made after a check started, in epoch ms. */
export interface InteractionSignal {
  at: number
  page: string
  /** Selectors of waiting checks that the interaction's target matched. */
  matchedSelectors: string[]
}

/** What the page looks like now, for deciding checks by absence. */
export interface PageSignals {
  now: number
  page: string
  /** When this page load began (epoch ms): `performance.timeOrigin`. */
  loadedAt: number
  /** Since when the page has been visible without a break (epoch ms). */
  visibleSince: number
  interactions: InteractionSignal[]
}

/** The interaction that was running when the problem happened. */
export interface Gesture {
  selector: string
  label: string
  gesture: string
}

/**
 * How the problem can be made to happen again. A problem that happened inside
 * an interaction waits for that interaction, even if it repeated: it repeated
 * because the developer repeated the gesture, not on its own.
 */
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
  // The issue's element may be one its code read, not one the developer used: any interaction counts.
  return { type: 'repeat', label: element?.label }
}

/** A new check for an issue, waiting for the problem's trigger to happen again. */
export function startCheck(issue: Issue, now: number, during?: Gesture, previous?: FixCheck): FixCheck {
  const trigger = triggerFor(issue, during)
  // Repeating the gesture raises its error again if it is still there; a page broken while loading needs a reload.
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

/**
 * Whether a measurement is of the checked problem. The same code can report
 * under two fingerprints (a reflow's rough first report, then its exact line),
 * so the same kind on the same page in the same file counts too.
 */
export function measures(check: FixCheck, measurement: Measurement): 'exact' | 'related' | undefined {
  if (measurement.fingerprint === check.fingerprint) return 'exact'
  const isSameFile = !!check.file && measurement.file === check.file
  return isSameFile && measurement.kind === check.kind && measurement.page === check.page ? 'related' : undefined
}

/**
 * Applies a fresh measurement of the problem. A value within budget fixes a
 * waiting check; one over budget marks the check still slow, even one that
 * looked fixed, because the problem came back. A related measurement only
 * counts against a fix: within budget, it may be some other code that is fine.
 */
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
