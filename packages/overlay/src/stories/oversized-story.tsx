/** @jsxImportSource preact */

import { formatValue, type Issue } from '@quicktrace/core'
import { num } from './measure'
import { Steps } from './primitives'

export function OversizedStory({ issue }: { issue: Issue }) {
  const [nw, nh] = String(issue.details.naturalSize ?? '0×0')
    .split('×')
    .map(Number) as [number, number]
  const [sw, sh] = String(issue.details.displayedSize ?? '0×0')
    .split('×')
    .map(Number) as [number, number]
  if (!nw || !sw) return null
  const dpr = num(issue, 'devicePixelRatio') || 1
  const wasted = Math.max(0, 1 - 1 / issue.value)
  const W = 100,
    H = (nh / nw) * 100
  return (
    <>
      <div class="qt-pixels">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMinYMin meet"
          role="img"
          aria-label={`Downloaded ${nw}×${nh}, shown at ${sw}×${sh}`}
        >
          <rect class="natural" x="0.5" y="0.5" width={W - 1} height={H - 1} rx="1.5" />
          <rect
            class="shown"
            x="0.5"
            y="0.5"
            width={Math.max(1.5, ((sw * dpr) / nw) * W)}
            height={Math.max(1.5, ((sh * dpr) / nh) * H)}
            rx="1"
          />
        </svg>
        <div class="qt-pixels-legend">
          <span>
            <i class="natural" /> Downloaded{' '}
            <b class="num">
              {nw}×{nh}
            </b>
          </span>
          <span>
            <i class="shown" /> Shown{' '}
            <b class="num">
              {sw}×{sh}
            </b>
            {dpr > 1 ? ` @${dpr}×` : ''}
          </span>
        </div>
      </div>
      <Steps
        steps={[
          {
            text: (
              <>
                The browser downloaded and decoded {((nw * nh) / 1e6).toFixed(1)} million pixels
                {num(issue, 'bytes') ? ` (${formatValue(num(issue, 'bytes'), 'bytes')})` : ''}
              </>
            ),
          },
          {
            text: (
              <>
                It displayed them in a {sw}×{sh} box: <strong>{Math.round(wasted * 100)}% were thrown away</strong>
              </>
            ),
            tone: 'bad',
          },
          { text: <>A {num(issue, 'suggestedWidth') || sw}px-wide version looks identical</> },
        ]}
      />
    </>
  )
}
