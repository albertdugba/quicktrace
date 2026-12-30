import type { Issue, IssueKind } from '@quicktrace/protocol'
import { formatValue } from '../format-value'
import { type FixRule, findKind, interactionPhrase, isFirstRender, numeric } from './shared'

const milliseconds = (value: number) => formatValue(value, 'ms')

function forcedReflowReason(primary: Issue): string {
  const reads = numeric(primary, 'layoutReads')
  if (!reads) return `${milliseconds(primary.value)} of forced layout`
  return `${reads.toLocaleString()} forced layouts, ${milliseconds(primary.value)} in total`
}

function slowRenderReason(primary: Issue): string {
  const perUpdate = milliseconds(numeric(primary, 'renderMs') || primary.value)
  const components = numeric(primary, 'componentsRendered').toLocaleString()
  return `${perUpdate} ${isFirstRender(primary) ? 'to first render' : 'per update'}, ${components} components`
}

function heavyResourceReason(primary: Issue, group: Issue[]): string {
  const oversized = findKind(group, 'oversized-image')
  const shrink = oversized ? `, shown ${Math.round(oversized.value)}× smaller` : ''
  return `${formatValue(primary.value, 'bytes')}${shrink}`
}

const REASONS: Record<IssueKind, FixRule<string>> = {
  'forced-reflow': forcedReflowReason,
  'long-frame': (primary) => `blocks the page for ${milliseconds(numeric(primary, 'frameDuration') || primary.value)}`,
  'slow-render': slowRenderReason,
  'slow-interaction': interactionPhrase,
  'heavy-resource': heavyResourceReason,
  'oversized-image': (primary) => `${Math.round(primary.value)}× more pixels than shown`,
  'layout-shift': (primary) => `content jumps ${Math.abs(numeric(primary, 'verticalMovePx'))}px`,
  'slow-lcp': (primary) => `the main content appears at ${milliseconds(primary.value)}`,
  'render-blocking': (primary) => `delays the first paint by ${milliseconds(primary.value)}`,
}

/** What's wrong, briefly. A fix that resolves a slow interaction leads with what the user felt. */
export function reasonFor(primary: Issue, group: Issue[]): string {
  const interaction = findKind(group, 'slow-interaction')
  if (interaction && primary !== interaction) return interactionPhrase(interaction)
  return REASONS[primary.kind](primary, group)
}
