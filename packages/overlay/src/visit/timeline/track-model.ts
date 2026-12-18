import {
  formatValue,
  type Issue,
  type LoadSpan,
  type ThreadFrame,
  type TimelineInteraction,
  type TimelineSnapshot,
} from '@quicktrace/core'
import { resourcePath, shortLabel } from '../moment'

export type Lane = 'input' | 'thread' | 'page'
export type Tone = 'quiet' | 'needs-improvement' | 'poor'

/** One thing that happened during the visit, on one lane, linked to the issue it caused when there is one. */
export interface Mark {
  key: string
  lane: Lane
  start: number
  end: number
  label: string
  tone: Tone
  issueId?: string
}

export interface Paint {
  label: string
  at: number
}

export interface VisitTrack {
  start: number
  end: number
  marks: Mark[]
  paints: Paint[]
}

interface TrackInput {
  issues: Issue[]
  timeline: TimelineSnapshot
  frames: ThreadFrame[]
  visitStart: number
  page: string
}

// Event Timing reports an interaction a few ms before the work it caused; this joins the two.
const SLACK_MS = 50
// A visit always spans at least this long, so one early event isn't stretched across the whole track.
const MIN_SPAN_MS = 1000

/** Everything Quicktrace saw since the visit began, as marks on three lanes: input, the main thread and the page. */
export function buildTrack(input: TrackInput): VisitTrack {
  const since = (time: number) => time >= input.visitStart
  const marks = [
    ...input.timeline.interactions
      .filter((interaction) => since(interaction.start))
      .map((interaction) => interactionMark(interaction, input.issues)),
    ...input.frames
      .filter((frame) => frame.page === input.page && since(frame.start))
      .map((frame) => frameMark(frame, input.issues)),
    ...input.timeline.shifts
      .filter((shift) => since(shift.start))
      .map((shift, index) => shiftMark(shift.start, shift.value, index, input.issues)),
    ...input.timeline.loads.filter((load) => since(load.start)).flatMap((load) => loadMark(load, input.issues)),
  ].sort((left, right) => left.start - right.start)

  const paints = [
    input.timeline.firstPaint !== undefined && { label: 'First paint', at: input.timeline.firstPaint },
    input.timeline.largestPaint !== undefined && { label: 'LCP', at: input.timeline.largestPaint },
  ].filter((paint): paint is Paint => !!paint && since(paint.at))

  const last = Math.max(input.visitStart, ...marks.map((mark) => mark.end), ...paints.map((paint) => paint.at))
  return { start: input.visitStart, end: Math.max(last, input.visitStart + MIN_SPAN_MS), marks, paints }
}

function interactionMark(interaction: TimelineInteraction, issues: Issue[]): Mark {
  const end = interaction.start + interaction.duration
  const issue = issues.find(
    (candidate) =>
      candidate.kind === 'slow-interaction' &&
      !!candidate.at &&
      candidate.at.start >= interaction.start - SLACK_MS &&
      candidate.at.start <= end + SLACK_MS,
  )
  return {
    key: `input-${interaction.start}`,
    lane: 'input',
    start: interaction.start,
    end,
    label: `${verbOf(interaction.gesture)} ${shortLabel(interaction.label)} · ${formatValue(interaction.duration, 'ms')}`,
    tone: toneOf(interaction.duration, 200, 500),
    issueId: issue?.id,
  }
}

function frameMark(frame: ThreadFrame, issues: Issue[]): Mark {
  const caused = issues.filter((issue) => frame.causes.includes(issue.fingerprint))
  const worst = caused.find((issue) => issue.severity === 'poor') ?? caused[0]
  return {
    key: `frame-${frame.start}`,
    lane: 'thread',
    start: frame.start,
    end: frame.start + frame.duration,
    label: worst
      ? `${worst.title} · ${formatValue(frame.duration, 'ms')}`
      : `Long frame · ${formatValue(frame.duration, 'ms')}`,
    tone: worst ? worst.severity : toneOf(frame.duration, 50, 200),
    issueId: worst?.id,
  }
}

function shiftMark(start: number, value: number, index: number, issues: Issue[]): Mark {
  const issue = issues.find(
    (candidate) =>
      candidate.kind === 'layout-shift' && candidate.at && Math.abs(candidate.at.start - start) <= SLACK_MS,
  )
  return {
    key: `shift-${start}-${index}`,
    lane: 'page',
    start,
    end: start,
    label: `Layout shift · ${value.toFixed(3)}`,
    tone: toneOf(value, 0.05, 0.1),
    issueId: issue?.id,
  }
}

// Only loads worth seeing: the ones that blocked the first paint or that an issue is about. The rest is noise here.
function loadMark(load: LoadSpan, issues: Issue[]): Mark[] {
  const path = resourcePath(load.url)
  const issue = issues.find((candidate) => candidate.resourceURL && resourcePath(candidate.resourceURL) === path)
  if (!issue && !load.isRenderBlocking) return []

  return [
    {
      key: `load-${load.start}-${path}`,
      lane: 'page',
      start: load.start,
      end: load.end,
      label: `${load.name} · ${formatValue(load.end - load.start, 'ms')}`,
      tone: issue?.severity ?? 'quiet',
      issueId: issue?.id,
    },
  ]
}

function toneOf(value: number, needsImprovement: number, poor: number): Tone {
  if (value >= poor) return 'poor'
  return value >= needsImprovement ? 'needs-improvement' : 'quiet'
}

function verbOf(gesture: string): string {
  if (gesture === 'click') return 'Click on'
  if (gesture === 'keypress') return 'Typing in'
  return `${gesture[0]?.toUpperCase() ?? ''}${gesture.slice(1)} on`
}
