/** @jsxImportSource preact */
import { FRAME_MS, formatDuration } from '../measure'

// Normal frames either side of the long one, for scale.
const PADDING_FRAMES = 3
// A part needs this share of the frame before its label fits.
const MIN_LABELLED_SHARE = 0.3

export interface FrameBreakdown {
  frame: number
  script: number
  layout: number
  other: number
  missed: number
}

function PaddingFrames({ widthOf }: { widthOf: (value: number) => string }) {
  return (
    <>
      {Array.from({ length: PADDING_FRAMES }, () => (
        <span class="frame" style={{ width: widthOf(FRAME_MS) }} />
      ))}
    </>
  )
}

/** The long frame to scale between normal ones, split into script, layout and the rest. */
export function FrameStrip({ breakdown, culprit }: { breakdown: FrameBreakdown; culprit: string | undefined }) {
  const { frame, script, layout, other, missed } = breakdown
  const total = frame + PADDING_FRAMES * 2 * FRAME_MS
  const widthOf = (value: number) => `${(value / total) * 100}%`
  const hasRoomFor = (part: number) => part / frame > MIN_LABELLED_SHARE

  return (
    <>
      <div
        class="qt-frames"
        role="img"
        aria-label={`One frame took ${formatDuration(frame)}, about ${missed} frames were missed`}
      >
        <PaddingFrames widthOf={widthOf} />
        <span class="frame long" style={{ width: widthOf(frame), '--tick': `${(FRAME_MS / frame) * 100}%` }}>
          <span class="part bad" style={{ flex: script || 0.001 }}>
            {hasRoomFor(script) && <span class="seg-label">{culprit ?? 'Script'}</span>}
          </span>
          {layout > 0 && (
            <span class="part mid" style={{ flex: layout }}>
              {hasRoomFor(layout) && <span class="seg-label">Layout</span>}
            </span>
          )}
          {other > 0 && <span class="part quiet" style={{ flex: other }} />}
        </span>
        <PaddingFrames widthOf={widthOf} />
      </div>

      <div class="qt-track-ends">
        <span>Frames every 16ms</span>
        <span class="num">≈ {missed} frames never drawn</span>
      </div>
    </>
  )
}
