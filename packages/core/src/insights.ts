import type { Issue } from '@quicktrace/protocol'

/**
 * The matching Chrome DevTools Performance insight (also Lighthouse 13 audit and
 * Chrome DevTools MCP insight name), so agents and people see one vocabulary
 * across tools. Issues Chrome has no insight for get Quicktrace names.
 */
export function insightFor(issue: Pick<Issue, 'kind' | 'details'>): { name: string; source: 'chrome' | 'quicktrace' } {
  switch (issue.kind) {
    case 'slow-interaction':
      return { name: 'INPBreakdown', source: 'chrome' }
    case 'layout-shift':
      return { name: 'CLSCulprits', source: 'chrome' }
    case 'slow-lcp':
      return { name: 'LCPBreakdown', source: 'chrome' }
    case 'forced-reflow':
      return { name: 'ForcedReflow', source: 'chrome' }
    case 'render-blocking':
      return { name: 'RenderBlocking', source: 'chrome' }
    case 'oversized-image':
      return { name: 'ImageDelivery', source: 'chrome' }
    case 'heavy-resource':
      return issue.details.type === 'image'
        ? { name: 'ImageDelivery', source: 'chrome' }
        : { name: 'HeavyResource', source: 'quicktrace' }
    case 'long-frame':
      return { name: 'LongAnimationFrame', source: 'quicktrace' }
    case 'slow-render':
      return { name: issue.details.cascading ? 'CascadingUpdate' : 'WastedRender', source: 'quicktrace' }
  }
}
