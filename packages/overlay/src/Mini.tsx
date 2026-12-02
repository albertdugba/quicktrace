/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'

/**
 * A tiny picture of what happened, for a list row: the "What happened" story
 * in 64×28. Drawn to scale from the issue's own numbers where it has them;
 * the bad part takes the severity colour (CSS: .qt-mini, --bad).
 */
export function Mini({ issue }: { issue: Issue }) {
  return (
    <svg class={`qt-mini ${issue.severity}`} width="64" height="28" viewBox="0 0 64 28" aria-hidden="true">
      {draw(issue)}
    </svg>
  )
}

const num = (i: Issue, k: string) => Number(i.details[k] ?? 0)
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

function draw(i: Issue) {
  switch (i.kind) {
    case 'long-frame': {
      // Normal frames either side of one long frame, with its 16ms ticks.
      const frame = num(i, 'frameDuration') || i.value + 50
      const w = clamp((frame / 16.7) * 4.2, 14, 40)
      const x = (64 - w) / 2
      const ticks = Math.max(0, Math.floor(w / 4.2) - 1)
      return (
        <>
          <rect class="m-q" x={x - 11} y="7" width="4" height="14" rx="1" />
          <rect class="m-q" x={x - 6} y="7" width="4" height="14" rx="1" />
          <rect class="m-bad" x={x} y="7" width={w} height="14" rx="1.5" />
          {Array.from({ length: ticks }, (_, k) => (
            <path class="m-tick" d={`M${x + (k + 1) * 4.2} 7v14`} />
          ))}
          <rect class="m-q" x={x + w + 2} y="7" width="4" height="14" rx="1" />
          <rect class="m-q" x={x + w + 7} y="7" width="4" height="14" rx="1" />
        </>
      )
    }
    case 'forced-reflow': {
      // Write, read-forces-layout, repeated.
      return (
        <>
          {Array.from({ length: 5 }, (_, k) => (
            <>
              <rect class="m-q" x={2 + k * 12} y="8" width="5" height="12" rx="1" />
              <rect class="m-bad" x={7.5 + k * 12} y="8" width="5" height="12" rx="1" />
            </>
          ))}
        </>
      )
    }
    case 'slow-interaction': {
      // Click → work → paint, against the budget.
      const total = Math.max(i.value, i.threshold.needsImprovement) * 1.05
      const sx = (v: number) => (v / total) * 58
      const delay = num(i, 'inputDelay')
      const work = num(i, 'processing') || i.value * 0.7
      const paint = num(i, 'presentationDelay') || Math.max(0, i.value - delay - work)
      const heavy = work >= paint ? 'work' : 'paint'
      let x = 3
      const seg = (w: number, cls: string) => {
        const el = <rect class={cls} x={x} y="9" width={Math.max(1.5, sx(w) - 1)} height="10" rx="1.5" />
        x += sx(w)
        return el
      }
      return (
        <>
          {seg(delay, 'm-mid')}
          {seg(work, heavy === 'work' ? 'm-bad' : 'm-mid')}
          {seg(paint, heavy === 'paint' ? 'm-bad' : 'm-q')}
          <path class="m-budget" d={`M${3 + sx(i.threshold.needsImprovement)} 5v18`} />
        </>
      )
    }
    case 'slow-render': {
      // A grid of components; the share that re-rendered only because of a parent stands out.
      const rendered = num(i, 'componentsRendered') || 20
      const wasted = num(i, 'rerenderedOnlyBecauseParent')
      const cells = 24
      const bad = Math.round((wasted / Math.max(1, rendered)) * cells) || Math.min(cells, Math.round(cells * 0.7))
      return (
        <>
          {Array.from({ length: cells }, (_, k) => (
            <rect
              class={k >= cells - bad ? 'm-bad' : 'm-mid'}
              x={4 + (k % 8) * 7}
              y={4 + Math.floor(k / 8) * 7}
              width="5"
              height="5"
              rx="1.2"
            />
          ))}
        </>
      )
    }
    case 'layout-shift':
      return (
        <>
          <rect class="m-frame" x="2" y="3" width="26" height="22" rx="2" />
          <rect class="m-mid" x="5" y="7" width="20" height="5" rx="1" />
          <path class="m-arrow" d="M31 14h4" />
          <rect class="m-frame" x="38" y="3" width="24" height="22" rx="2" />
          <rect class="m-bad" x="41" y="6" width="18" height="6" rx="1" />
          <rect class="m-mid" x="41" y="14" width="18" height="5" rx="1" />
        </>
      )
    case 'oversized-image': {
      // Downloaded vs shown, to scale (by area).
      const side = clamp(1 / Math.sqrt(Math.max(1, i.value)), 0.12, 1)
      return (
        <>
          <rect class="m-q" x="8" y="2" width="48" height="24" rx="2" />
          <rect class="m-bad" x="8" y="2" width={48 * side} height={24 * side} rx="1" />
        </>
      )
    }
    case 'heavy-resource': {
      // Size against the budget.
      const total = Math.max(i.value, i.threshold.poor) * 1.05
      const budget = (i.threshold.needsImprovement / total) * 58
      return (
        <>
          <rect class="m-q" x="3" y="11" width="58" height="6" rx="3" />
          <rect class="m-mid" x="3" y="11" width={budget} height="6" rx="3" />
          <rect
            class="m-bad"
            x={3 + budget + 1}
            y="11"
            width={Math.max(2, (i.value / total) * 58 - budget - 1)}
            height="6"
            rx="3"
          />
          <path class="m-budget" d={`M${3 + budget} 7v14`} />
        </>
      )
    }
    case 'slow-lcp': {
      const total = Math.max(i.value, i.threshold.needsImprovement) * 1.05
      const sx = (v: number) => (v / total) * 58
      const ttfb = num(i, 'ttfb')
      const load = i.details.isImage ? num(i, 'resourceLoad') : 0
      return (
        <>
          <rect class="m-q" x="3" y="9" width={Math.max(2, sx(ttfb))} height="10" rx="1.5" />
          {load > 0 && (
            <rect class="m-mid" x={3 + sx(ttfb) + 1} y="9" width={Math.max(2, sx(load) - 1)} height="10" rx="1.5" />
          )}
          <rect
            class="m-bad"
            x={3 + sx(ttfb + load) + 1}
            y="9"
            width={Math.max(2, sx(i.value - ttfb - load) - 1)}
            height="10"
            rx="1.5"
          />
          <path class="m-budget" d={`M${3 + sx(i.threshold.needsImprovement)} 5v18`} />
        </>
      )
    }
    case 'render-blocking':
      // Blank screen until the file arrives, then paint.
      return (
        <>
          <rect class="m-blank" x="3" y="8" width="42" height="12" rx="2" />
          <rect class="m-q" x="47" y="8" width="14" height="12" rx="2" />
        </>
      )
  }
}
