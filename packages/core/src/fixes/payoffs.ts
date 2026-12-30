import type { Issue, IssueKind } from '@quicktrace/protocol'
import { formatValue } from '../format-value'
import { type FixRule, findKind, gesture, isFirstRender, numeric } from './shared'

/** "−787ms" and what it's per ("per click"). Estimates are marked. */
export interface Payoff {
  value: string
  per?: string
  estimate?: boolean
}

// Most of a slow interaction's time is the work that a fix removes; keep a frame's worth.
const FRAME_MS = 50
// Bytes per second on Lighthouse's slow-4G profile (1.6 Mbps).
const SLOW_4G_BYTES_PER_SECOND = 1_600_000 / 8
// With no display size to go on, compression alone usually saves about 70%.
const COMPRESSED_SHARE = 0.3

const saving = (value: number) => `−${formatValue(value, 'ms')}`

/** "per click" when the fix is about an interaction in the group. */
function perGesture(group: Issue[]): string | undefined {
  const interaction = findKind(group, 'slow-interaction')
  return interaction ? `per ${gesture(interaction)}` : undefined
}

/** Bytes an image needs at its display size, as modern-format (AVIF/WebP) photo data. */
function bytesAtDisplaySize(oversized: Issue): number | undefined {
  const [width, height] = String(oversized.details.displayedSize ?? '')
    .split('×')
    .map(Number)
  const pixelRatio = numeric(oversized, 'devicePixelRatio') || 1
  return width && height ? width * height * pixelRatio * pixelRatio * 0.25 : undefined
}

function heavyResourcePayoff(primary: Issue, group: Issue[]): Payoff {
  const oversized = findKind(group, 'oversized-image')
  const target = oversized ? bytesAtDisplaySize(oversized) : undefined
  const saved = Math.max(0, primary.value - (target ?? primary.value * COMPRESSED_SHARE))
  const secondsOnSlow4g = saved / SLOW_4G_BYTES_PER_SECOND

  return {
    value: `−${formatValue(saved, 'bytes')}`,
    per: secondsOnSlow4g >= 0.5 ? `≈${secondsOnSlow4g.toFixed(1)}s on slow 4G` : undefined,
    estimate: true,
  }
}

export const PAYOFFS: Record<IssueKind, FixRule<Payoff>> = {
  'forced-reflow': (primary, group) => ({ value: saving(primary.value), per: perGesture(group) ?? 'per run' }),
  'long-frame': (primary) => ({ value: saving(primary.value), per: 'blocking per task' }),
  'slow-render': (primary, group) => ({
    value: saving(numeric(primary, 'renderMs') || primary.value),
    per: perGesture(group) ?? (isFirstRender(primary) ? 'on first render' : 'per update'),
    estimate: true,
  }),
  'slow-interaction': (primary) => ({
    value: saving(Math.max(0, primary.value - FRAME_MS)),
    per: `per ${gesture(primary)}`,
    estimate: true,
  }),
  'heavy-resource': heavyResourcePayoff,
  'oversized-image': (primary) => ({
    value: `−${Math.round((1 - 1 / Math.max(1, primary.value)) * 100)}%`,
    per: 'pixels',
  }),
  'layout-shift': (primary) => ({ value: `CLS −${primary.value.toFixed(2)}` }),
  'slow-lcp': (primary) => ({
    value: saving(Math.max(0, primary.value - primary.threshold.needsImprovement)),
    per: 'to budget',
  }),
  'render-blocking': (primary) => ({ value: saving(primary.value), per: 'first paint' }),
}
