/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { useMemo } from 'preact/hooks'
import type { PanelProps } from '../../panel/types'
import { axisLabels } from './axis-labels'
import { buildAxis } from './track-axis'
import { buildTrack, type Lane, type Mark } from './track-model'

const LANES: { lane: Lane; name: string }[] = [
  { lane: 'input', name: 'Input' },
  { lane: 'thread', name: 'Main thread' },
  { lane: 'page', name: 'Page' },
]

type Props = PanelProps & { route: string }

/**
 * The visit as a profiler draws it: what you did, what the main thread did and what the page did, on one squeezed
 * time axis. A mark that caused an issue opens it; hovering one shows it on the page.
 */
export function VisitTrack(props: Props) {
  const page = props.currentRoute
  const issues = useMemo(() => props.issues.filter((issue) => issue.page === page), [props.issues, page])
  const track = useMemo(
    () => buildTrack({ issues, timeline: props.timeline, frames: props.frames, visitStart: props.visitStart, page }),
    [issues, props.timeline, props.frames, props.visitStart, page],
  )
  const axis = useMemo(() => buildAxis(track), [track])

  // The track is this visit; scoped to another page it would describe the wrong one.
  if (props.route !== 'all' && props.route !== page) return null
  if (track.marks.length === 0) return null

  const percent = (time: number) => `${(axis.place(time) * 100).toFixed(3)}%`
  const byId = new Map(issues.map((issue) => [issue.id, issue]))

  return (
    <section class="qt-vtimeline" aria-label="This visit, on a timeline">
      <div class="names" aria-hidden="true">
        {LANES.map(({ lane, name }) => (
          <span key={lane}>{name}</span>
        ))}
      </div>
      <div class="plot">
        {LANES.map(({ lane, name }) => (
          <div key={lane} class="lane" role="group" aria-label={name}>
            {track.marks
              .filter((mark) => mark.lane === lane)
              .map((mark) => (
                <TrackMark
                  key={mark.key}
                  mark={mark}
                  left={percent(mark.start)}
                  right={percent(mark.end)}
                  issue={mark.issueId ? byId.get(mark.issueId) : undefined}
                  isSelected={!!mark.issueId && mark.issueId === props.selected?.id}
                  onSelect={props.onSelect}
                  onHover={props.onHover}
                />
              ))}
          </div>
        ))}
        {track.paints.map((paint) => (
          <i key={paint.label} class="paint-line" style={{ left: percent(paint.at) }} aria-hidden="true" />
        ))}
        {axis.breaks.map((gap) => (
          <i key={gap.resumesAt} class="break" style={{ left: `${gap.at * 100}%` }} aria-hidden="true" />
        ))}
        <div class="axis" aria-hidden="true">
          {axisLabels(track, axis).map((label) => (
            <span
              key={`${label.kind}-${label.at}`}
              class={`${label.kind} ${label.align}`}
              style={{ left: `${label.at * 100}%` }}
            >
              {label.text}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

interface TrackMarkProps {
  mark: Mark
  left: string
  right: string
  issue: Issue | undefined
  isSelected: boolean
  onSelect: (issue: Issue | null) => void
  onHover: (issue: Issue | null) => void
}

function TrackMark(props: TrackMarkProps) {
  const { mark, issue } = props
  const isPoint = mark.start === mark.end
  const style = isPoint ? { left: props.left } : { left: props.left, width: `calc(${props.right} - ${props.left})` }
  const className = `mark ${mark.tone}${isPoint ? ' point' : ''}${props.isSelected ? ' selected' : ''}`

  if (!issue) return <span class={className} style={style} data-tip={mark.label} role="img" aria-label={mark.label} />

  return (
    <button
      type="button"
      class={`${className} linked`}
      style={style}
      data-tip={mark.label}
      aria-label={`${mark.label}. Open the issue`}
      aria-pressed={props.isSelected}
      onClick={() => props.onSelect(issue)}
      onMouseEnter={() => props.onHover(issue)}
      onMouseLeave={() => props.onHover(null)}
    />
  )
}
