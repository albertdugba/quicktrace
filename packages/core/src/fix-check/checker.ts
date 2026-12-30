import type { FixCheck, Issue } from '@quicktrace/protocol'
import { SOURCE_ATTR } from '../dom'
import type { IssueStore, Measurement } from '../store'
import { breakageOf } from './breakage'
import { createInteractionLog, gestureDuring } from './interactions'
import { createErrorLog } from './page-errors'
import { applyMeasurement, type Gesture, measures, settleByAbsence, startCheck } from './rules'
import { loadChecks, saveChecks } from './storage'
import { createWatch } from './watch'

export interface FixChecker {
  /**
   * Starts (or restarts) checking whether an edit fixed this issue. For an issue
   * from before a reload, pass the interaction it happened inside, if any.
   */
  start: (issue: Issue, during?: Gesture) => FixCheck
  get: (id: string) => FixCheck | undefined
  list: () => FixCheck[]
  dismiss: (id: string) => void
  subscribe: (listener: (checks: FixCheck[]) => void) => () => void
  stop: () => void
}

/** When a measurement happened, as an epoch time; now when it carries no span. */
const measuredAt = (measurement: Measurement) =>
  measurement.at ? performance.timeOrigin + measurement.at.end : Date.now()

const isRendered = (file: string) => !!document.querySelector(`[${SOURCE_ATTR}^=${JSON.stringify(`${file}:`)}]`)

/**
 * Checks persist in sessionStorage, so a check started before an edit's full
 * reload is decided by what happens after it.
 */
export function createFixChecker(
  store: IssueStore,
  currentPage: () => string,
  onFixed: (id: string) => void = () => {},
): FixChecker {
  const checks = new Map(loadChecks().map((check) => [check.id, check]))
  const listeners = new Set<(checks: FixCheck[]) => void>()
  const interactionLog = createInteractionLog(currentPage, () => checks.values())
  const errorLog = createErrorLog()
  let visibleSince = Date.now()

  const isWaiting = () => [...checks.values()].some((check) => check.status === 'waiting')

  function changed(): void {
    const list = [...checks.values()]

    saveChecks(list)
    for (const listener of listeners) listener(list)
    watch.sync(isWaiting())
  }

  /** Holds back a "fixed" verdict on a page that broke. */
  function trusted(check: FixCheck): FixCheck {
    const reason = breakageOf(check, { errors: errorLog.errors, loadedAt: performance.timeOrigin, isRendered })
    return reason ? { ...check, status: 'unverified', reason } : check
  }

  function update(proposed: FixCheck): void {
    const previous = checks.get(proposed.id)
    if (previous === proposed) return

    const isNewlyFixed = proposed.status === 'fixed' && previous?.status !== 'fixed'
    const next = isNewlyFixed ? trusted(proposed) : proposed

    checks.set(next.id, next)
    // A fixed problem leaves the list; it comes back as a new report if it recurs.
    if (isNewlyFixed && next.status === 'fixed') {
      store.remove(next.id)
      onFixed(next.id)
    }
    changed()
  }

  function onMeasurement(measurement: Measurement): void {
    for (const check of checks.values()) {
      const match = measures(check, measurement)
      if (match) update(applyMeasurement(check, measurement.value, measuredAt(measurement), match))
    }
  }

  function tick(): void {
    if (document.visibilityState !== 'visible') return

    const signals = {
      now: Date.now(),
      page: currentPage(),
      loadedAt: performance.timeOrigin,
      visibleSince,
      interactions: interactionLog.interactions,
    }
    for (const check of [...checks.values()]) update(settleByAbsence(check, signals))
  }

  function onVisibility(): void {
    if (document.visibilityState === 'visible') visibleSince = Date.now()
  }

  const watch = createWatch({ tick, onInteraction: interactionLog.record, onVisibility })
  const stopMeasuring = store.onMeasurement(onMeasurement)

  watch.sync(isWaiting())

  return {
    start(issue, during = gestureDuring(issue.at)) {
      const check = startCheck(issue, Date.now(), during, checks.get(issue.id))

      checks.set(check.id, check)
      changed()

      return check
    },
    get: (id) => checks.get(id),
    list: () => [...checks.values()],
    dismiss(id) {
      if (checks.delete(id)) changed()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    stop() {
      stopMeasuring()
      errorLog.stop()
      watch.stop()
    },
  }
}
