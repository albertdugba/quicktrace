/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { clamp, numeric, TRACK_WIDTH, trackScale } from './scale'

/** The page before and after: a block pushed down by one that appeared above it. */
export function ShiftMini() {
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
}

/** Downloaded vs shown, to scale (by area). */
export function OversizedMini({ issue }: { issue: Issue }) {
  const side = clamp(1 / Math.sqrt(Math.max(1, issue.value)), 0.12, 1)

  return (
    <>
      <rect class="m-q" x="8" y="2" width="48" height="24" rx="2" />
      <rect class="m-bad" x="8" y="2" width={48 * side} height={24 * side} rx="1" />
    </>
  )
}

/** File size against the budget. */
export function HeavyMini({ issue }: { issue: Issue }) {
  const scaleX = trackScale(issue, issue.threshold.poor)
  const budget = scaleX(issue.threshold.needsImprovement)
  const overBudget = Math.max(2, scaleX(issue.value) - budget - 1)

  return (
    <>
      <rect class="m-q" x="3" y="11" width={TRACK_WIDTH} height="6" rx="3" />
      <rect class="m-mid" x="3" y="11" width={budget} height="6" rx="3" />
      <rect class="m-bad" x={3 + budget + 1} y="11" width={overBudget} height="6" rx="3" />
      <path class="m-budget" d={`M${3 + budget} 7v14`} />
    </>
  )
}

/** Server response, then the image download, then the wait until the main content paints. */
export function LcpMini({ issue }: { issue: Issue }) {
  const scaleX = trackScale(issue)
  const serverResponse = numeric(issue, 'ttfb')
  const download = issue.details.isImage ? numeric(issue, 'resourceLoad') : 0
  const rest = issue.value - serverResponse - download

  return (
    <>
      <rect class="m-q" x="3" y="9" width={Math.max(2, scaleX(serverResponse))} height="10" rx="1.5" />
      {download > 0 && (
        <rect
          class="m-mid"
          x={3 + scaleX(serverResponse) + 1}
          y="9"
          width={Math.max(2, scaleX(download) - 1)}
          height="10"
          rx="1.5"
        />
      )}
      <rect
        class="m-bad"
        x={3 + scaleX(serverResponse + download) + 1}
        y="9"
        width={Math.max(2, scaleX(rest) - 1)}
        height="10"
        rx="1.5"
      />
      <path class="m-budget" d={`M${3 + scaleX(issue.threshold.needsImprovement)} 5v18`} />
    </>
  )
}

/** Blank screen until the file arrives, then paint. */
export function BlockingMini() {
  return (
    <>
      <rect class="m-blank" x="3" y="8" width="42" height="12" rx="2" />
      <rect class="m-q" x="47" y="8" width="14" height="12" rx="2" />
    </>
  )
}
