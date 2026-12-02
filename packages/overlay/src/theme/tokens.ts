import type { IssueKind, Severity } from '@quicktrace/core'

/** On-page highlight colours (canvas). The panel itself stays neutral. */
export const KIND_COLOR: Record<IssueKind, string> = {
  'slow-interaction': '#f2555a',
  'layout-shift': '#8e7cf0',
  'slow-lcp': '#3e93f0',
  'long-frame': '#e5940f',
  'forced-reflow': '#e45ca0',
  'heavy-resource': '#12a594',
  'oversized-image': '#0d9fc9',
  'render-blocking': '#7c8597',
  'slow-render': '#0d9fc9',
}

export const SEVERITY_COLOR: Record<Severity, string> = {
  'needs-improvement': '#f5a524',
  poor: '#f2555a',
}

export const RATING_COLOR = {
  good: '#30a46c',
  'needs-improvement': '#f5a524',
  poor: '#f2555a',
} as const

/** Inspector cursor outline on the canvas. */
export const ACCENT = '#14a394'

export type Theme = 'system' | 'light' | 'dark'
