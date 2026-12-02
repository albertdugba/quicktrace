/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { culpritFn, FRAME_MS, ms, num } from './measure'
import { Code, Steps, type Tone } from './primitives'

export function LongFrameStory({ issue }: { issue: Issue }) {
  const frame = num(issue, 'frameDuration') || issue.value + 50
  const script = Math.min(frame, num(issue, 'scriptTime'))
  const layout = Math.min(frame - script, num(issue, 'styleAndLayout'))
  const other = Math.max(0, frame - script - layout)
  const missed = Math.max(1, Math.round(frame / FRAME_MS) - 1)
  const fn = culpritFn(issue)
  const busy = issue.profile?.filter((p) => !p.library && p.selfMs > 0) ?? []
  const named = busy.filter((p) => p.functionName !== '(anonymous)')
  const hot = (named.length ? named : busy).slice(0, 2)
  const pad = 3 // normal frames either side, for scale
  const total = frame + pad * 2 * FRAME_MS
  const w = (v: number) => `${(v / total) * 100}%`
  return (
    <>
      <div class="qt-frames" role="img" aria-label={`One frame took ${ms(frame)}, about ${missed} frames were missed`}>
        {Array.from({ length: pad }, () => (
          <span class="frame" style={{ width: w(FRAME_MS) }} />
        ))}
        <span class="frame long" style={{ width: w(frame), '--tick': `${(FRAME_MS / frame) * 100}%` }}>
          <span class="part bad" style={{ flex: script || 0.001 }}>
            {script / frame > 0.3 && <span class="seg-label">{fn ?? 'Script'}</span>}
          </span>
          {layout > 0 && (
            <span class="part mid" style={{ flex: layout }}>
              {layout / frame > 0.3 && <span class="seg-label">Layout</span>}
            </span>
          )}
          {other > 0 && <span class="part quiet" style={{ flex: other }} />}
        </span>
        {Array.from({ length: pad }, () => (
          <span class="frame" style={{ width: w(FRAME_MS) }} />
        ))}
      </div>
      <div class="qt-track-ends">
        <span>Frames every 16ms</span>
        <span class="num">≈ {missed} frames never drawn</span>
      </div>
      <Steps
        steps={[
          {
            text: fn ? (
              <>
                <Code>{fn}</Code> started running
              </>
            ) : (
              'A script started running'
            ),
            at: '0ms',
          },
          ...hot.map((h) => ({
            text: (
              <>
                <Code>{h.functionName}()</Code> kept the thread busy
              </>
            ),
            at: ms(h.selfMs),
            tone: 'bad' as Tone,
          })),
          !hot.length &&
            script > 0 && {
              text: 'Script ran without yielding',
              at: ms(script),
              tone: 'bad' as Tone,
            },
          layout > 0 && {
            text: 'Then style and layout',
            at: ms(layout),
            tone: 'mid' as Tone,
          },
          {
            text: (
              <>
                The page could not respond or animate for <strong>{ms(frame)}</strong>
              </>
            ),
            at: ms(frame),
          },
        ]}
      />
    </>
  )
}
