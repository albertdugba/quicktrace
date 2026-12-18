/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { clamp, numeric, trackScale } from './scale'

const FRAME_WIDTH = 4.2

/** Normal frames either side of one long frame, with its 16ms ticks. */
export function LongFrameMini({ issue }: { issue: Issue }) {
  const frame = numeric(issue, 'frameDuration') || issue.value + 50
  const width = clamp((frame / 16.7) * FRAME_WIDTH, 14, 40)
  const left = (64 - width) / 2
  const ticks = Math.max(0, Math.floor(width / FRAME_WIDTH) - 1)

  return (
    <>
      <rect class="m-q" x={left - 11} y="7" width="4" height="14" rx="1" />
      <rect class="m-q" x={left - 6} y="7" width="4" height="14" rx="1" />
      <rect class="m-bad" x={left} y="7" width={width} height="14" rx="1.5" />
      {Array.from({ length: ticks }, (_, index) => (
        <path class="m-tick" d={`M${left + (index + 1) * FRAME_WIDTH} 7v14`} />
      ))}
      <rect class="m-q" x={left + width + 2} y="7" width="4" height="14" rx="1" />
      <rect class="m-q" x={left + width + 7} y="7" width="4" height="14" rx="1" />
    </>
  )
}

/** Write, read-forces-layout, repeated. */
export function ReflowMini() {
  return (
    <>
      {Array.from({ length: 5 }, (_, index) => (
        <>
          <rect class="m-q" x={2 + index * 12} y="8" width="5" height="12" rx="1" />
          <rect class="m-bad" x={7.5 + index * 12} y="8" width="5" height="12" rx="1" />
        </>
      ))}
    </>
  )
}

interface Phase {
  duration: number
  tone: string
}

/** Click → work → paint, against the budget; the larger of work and paint is the bad part. */
export function InteractionMini({ issue }: { issue: Issue }) {
  const scaleX = trackScale(issue)
  const delay = numeric(issue, 'inputDelay')
  const work = numeric(issue, 'processing') || issue.value * 0.7
  const paint = numeric(issue, 'presentationDelay') || Math.max(0, issue.value - delay - work)
  const isWorkHeavier = work >= paint

  const phases: Phase[] = [
    { duration: delay, tone: 'm-mid' },
    { duration: work, tone: isWorkHeavier ? 'm-bad' : 'm-mid' },
    { duration: paint, tone: isWorkHeavier ? 'm-q' : 'm-bad' },
  ]

  let left = 3
  const segments = phases.map((phase) => {
    const segment = (
      <rect class={phase.tone} x={left} y="9" width={Math.max(1.5, scaleX(phase.duration) - 1)} height="10" rx="1.5" />
    )
    left += scaleX(phase.duration)
    return segment
  })

  return (
    <>
      {segments}
      <path class="m-budget" d={`M${3 + scaleX(issue.threshold.needsImprovement)} 5v18`} />
    </>
  )
}

/** A grid of components; the share that re-rendered only because of a parent stands out. */
export function RenderMini({ issue }: { issue: Issue }) {
  const rendered = numeric(issue, 'componentsRendered') || 20
  const wasted = numeric(issue, 'rerenderedOnlyBecauseParent')
  const cells = 24
  const badCells = Math.round((wasted / Math.max(1, rendered)) * cells) || Math.min(cells, Math.round(cells * 0.7))

  return (
    <>
      {Array.from({ length: cells }, (_, index) => (
        <rect
          class={index >= cells - badCells ? 'm-bad' : 'm-mid'}
          x={4 + (index % 8) * 7}
          y={4 + Math.floor(index / 8) * 7}
          width="5"
          height="5"
          rx="1.2"
        />
      ))}
    </>
  )
}
