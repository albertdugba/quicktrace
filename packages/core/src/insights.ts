import type { Issue, IssueKind } from '@quicktrace/protocol'

interface Insight {
  name: string
  source: 'chrome' | 'quicktrace'
}

type InsightIssue = Pick<Issue, 'kind' | 'details'>

const chrome = (name: string): Insight => ({ name, source: 'chrome' })
const quicktrace = (name: string): Insight => ({ name, source: 'quicktrace' })

const INSIGHTS: Record<IssueKind, (issue: InsightIssue) => Insight> = {
  'slow-interaction': () => chrome('INPBreakdown'),
  'layout-shift': () => chrome('CLSCulprits'),
  'slow-lcp': () => chrome('LCPBreakdown'),
  'forced-reflow': () => chrome('ForcedReflow'),
  'render-blocking': () => chrome('RenderBlocking'),
  'oversized-image': () => chrome('ImageDelivery'),
  'heavy-resource': (issue) => (issue.details.type === 'image' ? chrome('ImageDelivery') : quicktrace('HeavyResource')),
  'long-frame': () => quicktrace('LongAnimationFrame'),
  'slow-render': (issue) => quicktrace(issue.details.cascading ? 'CascadingUpdate' : 'WastedRender'),
}

/**
 * The matching Chrome DevTools Performance insight (also Lighthouse 13 audit and
 * Chrome DevTools MCP insight name), so agents and people see one vocabulary
 * across tools. Issues Chrome has no insight for get Quicktrace names.
 */
export function insightFor(issue: InsightIssue): Insight {
  return INSIGHTS[issue.kind](issue)
}
