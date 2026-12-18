/** @jsxImportSource preact */

import type { ComponentChildren } from 'preact'
import { formatDuration } from './measure'

export type Tone = 'bad' | 'mid' | 'quiet'

/** One stretch of a track: how long it took, what it was, how bad. */
export interface TrackSegment {
  duration: number
  label: string
  tone: Tone
}

interface TrackProps {
  segments: TrackSegment[]
  total: number
  budget?: number
  start?: string
  end?: string
}

// Labels only fit inside segments wider than this share of the track.
const MIN_LABELLED_PERCENT = 22

/** A horizontal track to scale, with an optional budget marker. */
export function Track({ segments, total, budget, start, end }: TrackProps) {
  const percentOf = (value: number) => `${Math.min(100, (value / total) * 100)}%`
  const isWideEnough = (segment: TrackSegment) => (segment.duration / total) * 100 > MIN_LABELLED_PERCENT

  return (
    <div class="qt-track-wrap">
      <div class="qt-track">
        {segments.map((segment, index) =>
          segment.duration > 0 ? (
            <span
              class={`seg ${segment.tone}`}
              style={{ width: percentOf(segment.duration), animationDelay: `${index * 50}ms` }}
              data-tip={`${segment.label} · ${formatDuration(segment.duration)}`}
            >
              {isWideEnough(segment) && <span class="seg-label">{segment.label}</span>}
            </span>
          ) : null,
        )}
        {budget !== undefined && budget < total && (
          <span class="budget" style={{ left: percentOf(budget) }}>
            <span>budget</span>
          </span>
        )}
      </div>
      {(start || end) && (
        <div class="qt-track-ends">
          <span>{start}</span>
          <span>{end}</span>
        </div>
      )}
    </div>
  )
}

/** One line of a story: what happened, optionally when, coloured by how bad it was. */
export interface StoryStep {
  text: ComponentChildren
  at?: string
  tone?: Tone
}

const isStep = (step: StoryStep | false | undefined): step is StoryStep => !!step

/**
 * The narrative: a short vertical sequence, the bad step marked.
 * Steps left out with `false` or `undefined` let callers write `condition && step` inline.
 */
export function Steps({ steps }: { steps: Array<StoryStep | false | undefined> }) {
  return (
    <ol class="qt-steps">
      {steps.filter(isStep).map((step) => (
        <li class={step.tone ?? 'quiet'}>
          <span class="text">{step.text}</span>
          {step.at && <span class="at num">{step.at}</span>}
        </li>
      ))}
    </ol>
  )
}

export const Code = ({ children }: { children: ComponentChildren }) => <code>{children}</code>

/** `<Code>arrange()</Code> {rest}`, or the fallback when the function is unknown. */
export const withCulprit = (culprit: string | undefined, rest: string, fallback: string): ComponentChildren =>
  culprit ? (
    <>
      <Code>{culprit}</Code> {rest}
    </>
  ) : (
    fallback
  )
