import { formatValue, type Issue, type ThreadFrame } from '@quicktrace/core'

export interface StripSpan {
  /** Position and size inside the frame, as fractions of its duration. */
  left: number
  width: number
  kind: 'script' | 'render'
  label: string
  duration: number
  /** For forced layout: the share of the script's time it took. Layout is interleaved through the script, not in one piece. */
  share?: number
}

export interface StripBlock {
  key: string
  frame: ThreadFrame
  /** Issues that happened during this frame, worst first. */
  issues: Issue[]
  /** Position and size along the track, as fractions of the frames' span. */
  left: number
  width: number
  /** Idle time before this frame was squeezed to fit. */
  afterBreak: boolean
  work: StripSpan[]
  forced: StripSpan[]
}

export interface Strip {
  blocks: StripBlock[]
  /** Fraction of the track the frames fill; the rest is drawn as idle time. */
  fill: number
}

const MAX_BLOCKS = 40
// Idle time between frames is real time up to this, then squeezed to it, so seconds of quiet don't swallow the chart.
const MAX_GAP_MS = 80
// A track this many milliseconds long fills the strip; less leaves room for idle time to the right.
const FULL_SPAN_MS = 1500

const severityRank = (issue: Issue) => (issue.severity === 'poor' ? 0 : 1)

/** The recent long frames on a route, laid out on a squeezed time axis like a flame chart. */
export function buildStrip(frames: ThreadFrame[], issues: Issue[], route: string): Strip {
  const onRoute = route === 'all' ? frames : frames.filter((frame) => frame.page === route)
  const recent = onRoute.slice(-MAX_BLOCKS)

  let at = 0
  const placed = recent.map((frame, index) => {
    const previous = recent[index - 1]
    const idle = previous ? Math.max(0, frame.start - (previous.start + previous.duration)) : 0

    at += Math.min(idle, MAX_GAP_MS)
    const start = at

    at += frame.duration

    return { frame, start, afterBreak: idle > MAX_GAP_MS }
  })
  const span = at || 1

  return {
    blocks: placed.map(({ frame, start, afterBreak }) => ({
      ...toBlock(frame, issuesIn(frame, issues)),
      left: start / span,
      width: frame.duration / span,
      afterBreak,
    })),
    fill: Math.min(1, at / FULL_SPAN_MS),
  }
}

/** Whether the issue happened during this block's frame. */
export const holds = (block: StripBlock, issue: Issue | null) =>
  !!issue && block.issues.some((candidate) => candidate.id === issue.id)

/** Where the centre of a block sits along the track, as a fraction from 0 to 1. */
export function centreOf(blocks: StripBlock[], index: number): number {
  const block = blocks[index]
  return block ? block.left + block.width / 2 : 0
}

/** Issues that happened during the frame, worst first: any occurrence core tagged, or the latest one overlapping it. */
export function issuesIn(frame: ThreadFrame, issues: Issue[]): Issue[] {
  const end = frame.start + frame.duration
  const overlaps = (issue: Issue) => !!issue.at && issue.at.start < end && issue.at.end > frame.start
  return issues
    .filter((issue) => frame.causes.includes(issue.fingerprint) || (issue.page === frame.page && overlaps(issue)))
    .sort((left, right) => severityRank(left) - severityRank(right) || right.value - left.value)
}

function toBlock(frame: ThreadFrame, issues: Issue[]): Omit<StripBlock, 'left' | 'width' | 'afterBreak'> {
  const span = (offset: number, duration: number) => ({
    left: clamp(offset / frame.duration),
    width: clamp(duration / frame.duration),
    duration,
  })
  // The browser only sees the framework's handler; the issue's call site names the app function inside it.
  const blamed = issues
    .find((issue) => issue.callSite?.functionName)
    ?.callSite?.functionName?.split('.')
    .pop()
  const longest = frame.slices
    .filter((slice) => slice.kind === 'script')
    .reduce<ThreadFrame['slices'][number] | undefined>(
      (longer, slice) => (longer && longer.duration >= slice.duration ? longer : slice),
      undefined,
    )

  return {
    key: `${frame.start}`,
    frame,
    issues,
    work: frame.slices.map((slice) => ({
      ...span(slice.offset, slice.duration),
      kind: slice.kind,
      label: slice === longest && blamed ? `${blamed}()` : slice.label,
    })),
    forced: frame.slices
      .filter((slice) => slice.forcedLayout > 0)
      .map((slice) => ({
        ...span(slice.offset, slice.duration),
        duration: slice.forcedLayout,
        share: clamp(slice.forcedLayout / slice.duration),
        kind: slice.kind,
        label: `Layout ${formatValue(slice.forcedLayout, 'ms')}`,
      })),
  }
}

const clamp = (fraction: number) => Math.min(1, Math.max(0, fraction))
