import type { FixCheck } from '@quicktrace/protocol'

const KEY = 'quicktrace:fix-checks'
const MAX_CHECKS = 50

/** Checks saved by earlier loads of this tab. Storage can be blocked or corrupt: then none. */
export function loadChecks(): FixCheck[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter(isFixCheck) : []
  } catch {
    return []
  }
}

export function saveChecks(checks: FixCheck[]): void {
  // Settled checks go first when the list is full: waiting ones still have work to do.
  const kept = [...checks]
    .sort(
      (left, right) =>
        Number(left.status === 'waiting') - Number(right.status === 'waiting') || left.startedAt - right.startedAt,
    )
    .slice(-MAX_CHECKS)
  try {
    sessionStorage.setItem(KEY, JSON.stringify(kept))
  } catch {
    // Storage full or disabled: checks still work until the next reload.
  }
}

function isFixCheck(value: unknown): value is FixCheck {
  if (typeof value !== 'object' || value === null) return false
  const check = value as Partial<FixCheck>
  return typeof check.id === 'string' && typeof check.fingerprint === 'string' && typeof check.status === 'string'
}
