import type { IssueKind, Severity, Threshold } from '@quicktrace/protocol'

export const DEFAULT_THRESHOLDS: Record<IssueKind, Threshold> = {
  'slow-interaction': { needsImprovement: 200, poor: 500 },
  'layout-shift': { needsImprovement: 0.05, poor: 0.1 },
  'slow-lcp': { needsImprovement: 2500, poor: 4000 },
  'long-frame': { needsImprovement: 50, poor: 150 },
  'forced-reflow': { needsImprovement: 10, poor: 30 },
  'heavy-resource': { needsImprovement: 250_000, poor: 1_000_000 },
  'oversized-image': { needsImprovement: 2, poor: 4 },
  'render-blocking': { needsImprovement: 100, poor: 500 },
  'slow-render': { needsImprovement: 25, poor: 80 },
}

export type Thresholds = Record<IssueKind, Threshold>

export function resolveThresholds(overrides?: Partial<Thresholds>): Thresholds {
  return { ...DEFAULT_THRESHOLDS, ...overrides }
}

/** Returns the severity for a value, or null when it is within budget. */
export function rate(value: number, threshold: Threshold): Severity | null {
  if (value >= threshold.poor) return 'poor'
  if (value >= threshold.needsImprovement) return 'needs-improvement'
  return null
}
