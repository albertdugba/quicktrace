/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { formatDuration, numeric } from './measure'
import { Code, Steps, type Tone, Track, type TrackSegment } from './primitives'

/** An interaction's three phases, in milliseconds. */
interface InteractionPhases {
  delay: number
  work: number
  paint: number
}

/** The function that did most of the handler work, and how long it took. */
interface TopHandler {
  label: string
  duration: number
}

// The top handler gets its own block only when it was at least a quarter of the work.
const OWN_BLOCK_SHARE = 0.25

function eventVerb(event: string) {
  if (event.startsWith('key')) return 'Pressed a key'
  if (event.startsWith('pointer') || event === 'click') return 'Clicked'
  return `Fired ${event}`
}

const phasesOf = (issue: Issue): InteractionPhases => ({
  delay: numeric(issue, 'inputDelay'),
  work: numeric(issue, 'processing'),
  paint: numeric(issue, 'presentationDelay'),
})

/** Frame data often names the framework's dispatcher; CPU samples name your code, so they win. */
function topHandler(issue: Issue, work: number): TopHandler | undefined {
  const hot = issue.profile
    ?.filter((frame) => !frame.library && frame.selfMs > 0)
    .sort((left, right) => right.selfMs - left.selfMs)[0]
  if (hot) return { label: `${hot.functionName}()`, duration: Math.min(work, hot.selfMs) }

  const processing = issue.phases?.find((phase) => phase.name === 'Processing')
  const appPart = processing?.parts.filter((part) => !part.library).sort((left, right) => right.ms - left.ms)[0]

  return appPart && { label: appPart.label, duration: appPart.ms }
}

/** Split processing into its biggest part and the rest, so the culprit has its own block. */
function trackSegments({ delay, work, paint }: InteractionPhases, top: TopHandler | undefined): TrackSegment[] {
  const workTone: Tone = work >= paint ? 'bad' : 'mid'
  const handlers: TrackSegment[] =
    top && top.duration >= work * OWN_BLOCK_SHARE
      ? [
          { duration: top.duration, label: top.label, tone: workTone },
          { duration: Math.max(0, work - top.duration), label: 'Other handlers', tone: 'mid' },
        ]
      : [{ duration: work, label: 'Your handlers', tone: workTone }]

  return [
    { duration: delay, label: 'Waiting', tone: 'mid' },
    ...handlers,
    { duration: paint, label: 'Rendering', tone: paint > work ? 'bad' : 'quiet' },
  ]
}

export function InteractionStory({ issue }: { issue: Issue }) {
  const verb = eventVerb(String(issue.details.event ?? 'click'))
  const phases = phasesOf(issue)
  const { delay, work, paint } = phases
  const top = topHandler(issue, work)
  const budget = issue.threshold.needsImprovement
  const overBudget = issue.value - budget

  return (
    <>
      <Track
        segments={trackSegments(phases, top)}
        total={Math.max(issue.value, budget) * 1.04}
        budget={budget}
        start={verb}
        end="Next paint"
      />
      <Steps
        steps={[
          {
            text: (
              <>
                {verb}
                {issue.element?.label && (
                  <>
                    {' '}
                    on <Code>{issue.element.label}</Code>
                  </>
                )}
              </>
            ),
            at: '0ms',
          },
          delay >= 10 && {
            text: 'The main thread was busy, so the event waited',
            at: `+${formatDuration(delay)}`,
            tone: 'mid',
          },
          {
            text: top ? (
              <>
                Your handlers ran, mostly <Code>{top.label}</Code>
              </>
            ) : (
              'Your event handlers ran'
            ),
            at: `+${formatDuration(work)}`,
            tone: work >= paint ? 'bad' : 'quiet',
          },
          {
            text: 'Style, layout and paint for the next frame',
            at: `+${formatDuration(paint)}`,
            tone: paint > work ? 'bad' : 'quiet',
          },
          {
            text: (
              <>
                The screen updated {overBudget > 0 ? <strong>{formatDuration(overBudget)} over budget</strong> : null}
              </>
            ),
            at: formatDuration(issue.value),
          },
        ]}
      />
    </>
  )
}
