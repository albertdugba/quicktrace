import type { FixCheck } from '@quicktrace/protocol'
import { readSessionList, writeSessionList } from '../session-json'

const KEY = 'quicktrace:fix-checks'
const MAX_CHECKS = 50

/** Checks saved by earlier loads of this tab. */
export function loadChecks(): FixCheck[] {
  return readSessionList(KEY).filter(isFixCheck)
}

export function saveChecks(checks: FixCheck[]): void {
  // Settled checks go first when the list is full: waiting ones still have work to do.
  const kept = [...checks]
    .sort(
      (left, right) =>
        Number(left.status === 'waiting') - Number(right.status === 'waiting') || left.startedAt - right.startedAt,
    )
    .slice(-MAX_CHECKS)

  writeSessionList(KEY, kept)
}

function isFixCheck(value: unknown): value is FixCheck {
  if (typeof value !== 'object' || value === null) return false

  const check = value as Partial<FixCheck>
  return (
    typeof check.id === 'string' &&
    typeof check.fingerprint === 'string' &&
    typeof check.status === 'string' &&
    typeof check.measuredAt === 'number'
  )
}
