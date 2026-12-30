import { type FixCheck, formatValue } from '@quicktrace/core'

export interface SessionProgress {
  fixed: number
  checking: number
  /** Time taken off, at least, by fixes measured in ms; absent when none were. */
  savedMs?: number
}

/** What this session's fix checks add up to on a page, or across all pages. */
export function progressOf(checks: FixCheck[], route: string): SessionProgress {
  const onRoute = checks.filter((check) => route === 'all' || check.page === route)
  const fixed = onRoute.filter((check) => check.status === 'fixed')
  const savedMs = fixed
    .filter((check) => check.unit === 'ms')
    .reduce((sum, check) => sum + Math.max(0, check.before - (check.after ?? check.threshold.needsImprovement)), 0)

  return {
    fixed: fixed.length,
    checking: onRoute.filter((check) => check.status === 'waiting').length,
    savedMs: savedMs > 0 ? savedMs : undefined,
  }
}

/** "2 fixed · −1.20s", "1 checking", or nothing to say yet. */
export function progressText(progress: SessionProgress): string | undefined {
  const parts = [
    progress.fixed > 0 && `${progress.fixed} fixed`,
    progress.savedMs !== undefined && `−${formatValue(progress.savedMs, 'ms')}`,
    progress.checking > 0 && `${progress.checking} checking`,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : undefined
}
