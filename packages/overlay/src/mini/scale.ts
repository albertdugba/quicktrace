import type { Issue } from '@quicktrace/core'

/** Drawable width inside the 64px-wide picture, after a 3px margin either side. */
export const TRACK_WIDTH = 58

export const numeric = (issue: Issue, key: string) => Number(issue.details[key] ?? 0)

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/** Maps a value onto the track, leaving room past the budget or the value, whichever is larger. */
export function trackScale(issue: Issue, budget = issue.threshold.needsImprovement): (value: number) => number {
  const total = Math.max(issue.value, budget) * 1.05
  return (value) => (value / total) * TRACK_WIDTH
}
