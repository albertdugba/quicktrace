import type { Issue } from '@quicktrace/core'
import type { Light, Mood } from '../mascot'

export interface MoodSignals {
  isInspecting: boolean
  isCelebrating: boolean
  isScanning: boolean
  isAsleep: boolean
  unseen: Issue[]
}

/** The Tracer's mood, most urgent first: what you're doing, then what's new, then rest. */
export function moodOf(signals: MoodSignals): Mood {
  if (signals.isInspecting) return 'inspecting'
  if (signals.isCelebrating) return 'celebrating'
  if (signals.unseen.some((issue) => issue.severity === 'poor')) return 'severe'
  if (signals.isScanning) return 'scanning'
  if (signals.unseen.length > 0) return 'alert'
  if (signals.isAsleep) return 'sleeping'

  return 'idle'
}

export function lightOf(issues: Issue[]): Light {
  if (issues.some((issue) => issue.severity === 'poor')) return 'poor'
  return issues.length > 0 ? 'warn' : 'good'
}

/** Poor first, then most recently seen. */
export function byUrgency(left: Issue, right: Issue): number {
  const rank = (issue: Issue) => (issue.severity === 'poor' ? 0 : 1)
  return rank(left) - rank(right) || right.lastSeen - left.lastSeen
}
