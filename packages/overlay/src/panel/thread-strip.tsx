/** @jsxImportSource preact */
import { formatValue, type Issue, type ThreadFrame } from '@quicktrace/core'

const LONG_TASK_MS = 50

import { buildStrip, centreOf, holds, type StripBlock, type StripSpan } from './thread-model'

interface Props {
  frames: ThreadFrame[]
  issues: Issue[]
  route: string
  selected: Issue | null
  onSelect: (issue: Issue) => void
  onHover: (issue: Issue | null) => void
}

/**
 * The main thread as a flame chart of its recent long frames: each frame on a squeezed time axis, the scripts and
 * rendering inside it, and the layout those scripts forced. Frames that caused an issue stand out; the selected one
 * gets the playhead.
 */
export function ThreadStrip({ frames, issues, route, selected, onSelect, onHover }: Props) {
  const { blocks, fill } = buildStrip(frames, issues, route)
  // The playhead rests on the latest frame the selected issue happened in.
  const at = blocks.findLastIndex((block) => holds(block, selected))
  const slow = blocks.filter((block) => block.issues.length).length

  return (
    <div class="qt-thread" role="group" aria-label="Main thread">
      <div class="th-body">
        <div class="th-gutter" aria-hidden="true">
          <span>Frames</span>
          <span>
            <i class="script" />
            Scripts
          </span>
          <span>
            <i class="forced" />
            Layout
          </span>
        </div>
        <div class="th-track">
          <span class="th-lane task" />
          <span class="th-lane work" />
          <span class="th-lane forced" />
          <div class="th-frames" style={{ width: `${fill * 100}%` }}>
            {blocks.map((block) => (
              <Frame key={block.key} block={block} selected={selected} onSelect={onSelect} onHover={onHover} />
            ))}
            <span
              class={`th-head${at >= 0 ? ' on' : ''}`}
              style={{ left: `${centreOf(blocks, at) * 100}%` }}
              aria-hidden="true"
            />
          </div>
          <span class="th-idle" aria-hidden="true" />
        </div>
      </div>
      <div class="th-foot">
        <span>{caption(blocks.length, slow)}</span>
        <span class="th-label">Main thread</span>
      </div>
    </div>
  )
}

interface FrameProps {
  block: StripBlock
  selected: Issue | null
  onSelect: (issue: Issue) => void
  onHover: (issue: Issue | null) => void
}

/** The frame's hover hint: its issue, length and forced layout. */
function frameTip(block: StripBlock, issue: Issue | null): string {
  const duration = formatValue(block.frame.duration, 'ms')
  const forcedLayout = block.forced.reduce((sum, span) => sum + span.duration, 0)
  const forced = forcedLayout ? `, ${formatValue(forcedLayout, 'ms')} forced layout` : ''

  return `${issue ? `${issue.title} · ` : ''}${duration} frame${forced}`
}

function frameStyle(block: StripBlock) {
  // Like a profiler's long-task marker: the part of the frame past 50ms is hatched.
  const overShare = Math.max(0, 1 - LONG_TASK_MS / block.frame.duration)

  return {
    left: `${block.left * 100}%`,
    width: `${block.width * 100}%`,
    '--over': `${(overShare * 100).toFixed(1)}%`,
  }
}

function FrameBody({ block }: { block: StripBlock }) {
  return (
    <>
      <span class="th-task">
        <b>{formatValue(block.frame.duration, 'ms')}</b>
      </span>
      <span class="th-row">
        <Spans spans={block.work} />
      </span>
      <span class="th-row forced">
        <Spans spans={block.forced} />
      </span>
    </>
  )
}

function Frame({ block, selected, onSelect, onHover }: FrameProps) {
  const isSelected = holds(block, selected)
  // Clicking a frame shows the issue already selected in it, else its worst one.
  const issue = isSelected ? selected : block.issues[0]
  const shared = {
    class: `th-frame ${toneOf(isSelected, issue)}${block.afterBreak ? ' after-break' : ''}`,
    style: frameStyle(block),
    'data-tip': frameTip(block, issue ?? null),
  }

  if (!issue) {
    return (
      <span {...shared}>
        <FrameBody block={block} />
      </span>
    )
  }

  return (
    <button
      type="button"
      {...shared}
      aria-pressed={isSelected}
      onClick={() => onSelect(issue)}
      onMouseEnter={() => onHover(issue)}
      onMouseLeave={() => onHover(null)}
    >
      <FrameBody block={block} />
    </button>
  )
}

function Spans({ spans }: { spans: StripSpan[] }) {
  return (
    <>
      {spans.map((span) => (
        <i
          key={`${span.label}${span.left}`}
          class={span.kind}
          style={{
            left: `${span.left * 100}%`,
            width: `${span.width * 100}%`,
            ...(span.share === undefined ? {} : { '--share': span.share.toFixed(2) }),
          }}
        >
          <b>{span.label}</b>
        </i>
      ))}
    </>
  )
}

function toneOf(isSelected: boolean, issue: Issue | null | undefined): string {
  if (isSelected) return 'selected'
  return issue ? 'slow' : 'quiet'
}

function caption(frames: number, slow: number): string {
  if (!frames) return 'Nothing has blocked the main thread yet'
  const counted = `${frames} long frame${frames === 1 ? '' : 's'}`
  return slow ? `${counted} · ${slow} tied to issues` : counted
}
