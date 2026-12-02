/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { ms, num } from './measure'
import { Code, type Seg, Steps, type Tone, Track } from './primitives'

export function InteractionStory({ issue }: { issue: Issue }) {
  const event = String(issue.details.event ?? 'click')
  const verb = event.startsWith('key')
    ? 'Pressed a key'
    : event.startsWith('pointer') || event === 'click'
      ? 'Clicked'
      : `Fired ${event}`
  const target = issue.element?.label ? (
    <>
      {' '}
      on <Code>{issue.element.label}</Code>
    </>
  ) : null
  const delay = num(issue, 'inputDelay')
  const work = num(issue, 'processing')
  const paint = num(issue, 'presentationDelay')
  const processing = issue.phases?.find((p) => p.name === 'Processing')
  // Frame data often names the framework's dispatcher; CPU samples name your code.
  const hot = issue.profile?.filter((p) => !p.library && p.selfMs > 0).sort((a, b) => b.selfMs - a.selfMs)[0]
  const appPart = processing?.parts.filter((p) => !p.library).sort((a, b) => b.ms - a.ms)[0]
  const top = hot ? { label: `${hot.functionName}()`, ms: Math.min(work, hot.selfMs) } : appPart

  // Split processing into its biggest part and the rest, so the culprit has its own block.
  const segs: Seg[] = [
    { ms: delay, label: 'Waiting', tone: 'mid' },
    ...(top && top.ms >= work * 0.25
      ? [
          { ms: top.ms, label: top.label, tone: (work >= paint ? 'bad' : 'mid') as Tone },
          { ms: Math.max(0, work - top.ms), label: 'Other handlers', tone: 'mid' as Tone },
        ]
      : [{ ms: work, label: 'Your handlers', tone: (work >= paint ? 'bad' : 'mid') as Tone }]),
    { ms: paint, label: 'Rendering', tone: paint > work ? 'bad' : 'quiet' },
  ]
  const budget = issue.threshold.needsImprovement
  return (
    <>
      <Track segs={segs} total={Math.max(issue.value, budget) * 1.04} budget={budget} start={verb} end="Next paint" />
      <Steps
        steps={[
          {
            text: (
              <>
                {verb}
                {target}
              </>
            ),
            at: '0ms',
          },
          delay >= 10 && { text: 'The main thread was busy, so the event waited', at: `+${ms(delay)}`, tone: 'mid' },
          {
            text: top ? (
              <>
                Your handlers ran, mostly <Code>{top.label}</Code>
              </>
            ) : (
              'Your event handlers ran'
            ),
            at: `+${ms(work)}`,
            tone: work >= paint ? 'bad' : 'quiet',
          },
          {
            text: 'Style, layout and paint for the next frame',
            at: `+${ms(paint)}`,
            tone: paint > work ? 'bad' : 'quiet',
          },
          {
            text: (
              <>
                The screen updated{' '}
                {issue.value > budget ? <strong>{ms(issue.value - budget)} over budget</strong> : null}
              </>
            ),
            at: ms(issue.value),
          },
        ]}
      />
    </>
  )
}
