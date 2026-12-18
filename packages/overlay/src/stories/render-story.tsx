/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { formatDuration } from './measure'
import { Code, Steps, type StoryStep, type Tone, Track, type TrackSegment } from './primitives'
import { RenderCascade } from './render/render-cascade'
import { type RenderFacts, renderFacts } from './render/render-facts'
import { renderReason, triggerStep } from './render/render-words'

function SlowestTrack({ facts }: { facts: RenderFacts }) {
  const { slowest, rest, totalMs } = facts
  if (!slowest.length) return null

  const segments: TrackSegment[] = [
    ...slowest.map((render, index) => ({
      duration: render.selfMs,
      label: `<${render.component}>`,
      tone: (index === 0 ? 'bad' : 'mid') as Tone,
    })),
    { duration: rest, label: 'Others', tone: 'quiet' },
  ]

  return <Track segments={segments} total={Math.max(totalMs, 1)} start="Render time" end={formatDuration(totalMs)} />
}

function widestStep({ isMount, widest }: RenderFacts): StoryStep | undefined {
  const reason = widest && renderReason(widest.reasons)
  if (isMount || !widest || widest.count <= 1 || !reason) return undefined

  return {
    text: (
      <>
        {widest.count.toLocaleString()} × <Code>&lt;{widest.component}&gt;</Code> re-rendered because {reason}
      </>
    ),
    tone: 'bad',
  }
}

function wastedStep({ isMount, wasted }: RenderFacts): StoryStep | undefined {
  if (isMount || wasted <= 0) return undefined

  return {
    text: (
      <>
        <strong>{wasted.toLocaleString()}</strong> only because their parent did; props, state and context were
        unchanged
      </>
    ),
    tone: 'bad',
  }
}

function slowestStep({ isMount, slowest, widest }: RenderFacts): StoryStep | undefined {
  const first = slowest[0]
  if (!first) return undefined

  const reason = !isMount && first !== widest ? renderReason(first.reasons) : undefined

  return {
    text: (
      <>
        The slowest was <Code>&lt;{first.component}&gt;</Code>
        {first.count > 1 ? ` (×${first.count.toLocaleString()})` : ''}
        {reason ? <>, re-rendered because {reason}</> : null}
      </>
    ),
    at: formatDuration(first.selfMs),
  }
}

export function RenderStory({ issue }: { issue: Issue }) {
  const facts = renderFacts(issue)
  const verb = facts.isMount ? 'mounted' : 're-rendered'

  return (
    <>
      <RenderCascade facts={facts} />
      <SlowestTrack facts={facts} />
      <Steps
        steps={[
          { text: triggerStep(facts.isMount, facts.trigger), at: '0ms' },
          {
            text: `React ${verb} ${facts.rendered.toLocaleString()} components`,
            at: formatDuration(facts.totalMs),
            tone: 'bad',
          },
          widestStep(facts),
          wastedStep(facts),
          slowestStep(facts),
        ]}
      />
    </>
  )
}
