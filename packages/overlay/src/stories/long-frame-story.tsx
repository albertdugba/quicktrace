/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { type FrameBreakdown, FrameStrip } from './long-frame/frame-strip'
import { culpritFunction, FRAME_MS, formatDuration, numeric } from './measure'
import { Code, Steps, type StoryStep, withCulprit } from './primitives'

function breakdownOf(issue: Issue): FrameBreakdown {
  const frame = numeric(issue, 'frameDuration') || issue.value + 50
  const script = Math.min(frame, numeric(issue, 'scriptTime'))
  const layout = Math.min(frame - script, numeric(issue, 'styleAndLayout'))

  return {
    frame,
    script,
    layout,
    other: Math.max(0, frame - script - layout),
    missed: Math.max(1, Math.round(frame / FRAME_MS) - 1),
  }
}

/** The two app functions that spent the most time, preferring named ones. */
function hottestFunctions(issue: Issue) {
  const busy = issue.profile?.filter((frame) => !frame.library && frame.selfMs > 0) ?? []
  const named = busy.filter((frame) => frame.functionName !== '(anonymous)')
  return (named.length ? named : busy).slice(0, 2)
}

function busySteps(issue: Issue, { script }: FrameBreakdown): StoryStep[] {
  const hottest = hottestFunctions(issue)

  if (!hottest.length) {
    return script > 0 ? [{ text: 'Script ran without yielding', at: formatDuration(script), tone: 'bad' }] : []
  }

  return hottest.map((hot) => ({
    text: (
      <>
        <Code>{hot.functionName}()</Code> kept the thread busy
      </>
    ),
    at: formatDuration(hot.selfMs),
    tone: 'bad',
  }))
}

export function LongFrameStory({ issue }: { issue: Issue }) {
  const breakdown = breakdownOf(issue)
  const culprit = culpritFunction(issue)

  return (
    <>
      <FrameStrip breakdown={breakdown} culprit={culprit} />
      <Steps
        steps={[
          { text: withCulprit(culprit, 'started running', 'A script started running'), at: '0ms' },
          ...busySteps(issue, breakdown),
          breakdown.layout > 0 && { text: 'Then style and layout', at: formatDuration(breakdown.layout), tone: 'mid' },
          {
            text: (
              <>
                The page could not respond or animate for <strong>{formatDuration(breakdown.frame)}</strong>
              </>
            ),
            at: formatDuration(breakdown.frame),
          },
        ]}
      />
    </>
  )
}
