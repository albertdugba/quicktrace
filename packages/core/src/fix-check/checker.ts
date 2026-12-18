import type { FixCheck, Issue } from '@quicktrace/protocol'
import type { IssueStore, Measurement } from '../store'
import { createInteractionLog, gestureDuring } from './interactions'
import { applyMeasurement, measures, settleByAbsence, startCheck } from './rules'
import { loadChecks, saveChecks } from './storage'
import { createWatch } from './watch'

export interface FixChecker {
  /** Starts (or restarts) checking whether an edit fixed this issue. */
  start: (issue: Issue) => FixCheck
  get: (id: string) => FixCheck | undefined
  list: () => FixCheck[]
  dismiss: (id: string) => void
  subscribe: (listener: (checks: FixCheck[]) => void) => () => void
  stop: () => void
}

/** When a measurement happened, as an epoch time; now when it carries no span. */
const measuredAt = (measurement: Measurement) =>
  measurement.at ? performance.timeOrigin + measurement.at.end : Date.now()

/**
 * Checks persist in sessionStorage, so a check started before an edit's full
 * reload is decided by what happens after it.
 */
export function createFixChecker(store: IssueStore, currentPage: () => string): FixChecker {
  const checks = new Map(loadChecks().map((check) => [check.id, check]))
  const listeners = new Set<(checks: FixCheck[]) => void>()
  const interactionLog = createInteractionLog(currentPage, () => checks.values())
  let visibleSince = Date.now()

  const isWaiting = () => [...checks.values()].some((check) => check.status === 'waiting')

  function changed(): void {
    const list = [...checks.values()]

    saveChecks(list)
    for (const listener of listeners) listener(list)
    watch.sync(isWaiting())
  }

  function update(next: FixCheck): void {
    const previous = checks.get(next.id)
    if (previous === next) return

    checks.set(next.id, next)
    // A fixed problem leaves the list; it comes back as a new report if it recurs.
    if (next.status === 'fixed' && previous?.status !== 'fixed') store.remove(next.id)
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
    start(issue) {
      const check = startCheck(issue, Date.now(), gestureDuring(issue.at))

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
      watch.stop()
    },
  }
}
