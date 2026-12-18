import type { VisitTrack } from './track-model'

/** Where a break sits on the track, and the visit time it resumes at. */
export interface AxisBreak {
  at: number
  resumesAt: number
}

export interface TrackAxis {
  /** 0–1 across the track for a time on the performance timeline. */
  place: (time: number) => number
  breaks: AxisBreak[]
}

// Activity this close together reads as one stretch; a mark keeps a little room on each side.
const PAD_MS = 250
// Idle longer than this is squeezed to a fixed sliver, so a two-minute visit with three clicks still reads.
const GAP_MS = 1500
const GAP_WEIGHT_MS = 300

interface Segment {
  from: number
  to: number
  weight: number
  isBreak: boolean
}

/** A time axis for the track where busy stretches keep their length and long idle gaps shrink to a break. */
export function buildAxis(track: Pick<VisitTrack, 'start' | 'end' | 'marks' | 'paints'>): TrackAxis {
  const segments = segmentsOf(track)
  const total = segments.reduce((sum, segment) => sum + segment.weight, 0) || 1

  const offsets: number[] = []
  segments.reduce((offset, segment) => {
    offsets.push(offset)
    return offset + segment.weight
  }, 0)

  const place = (time: number) => {
    const index = segments.findIndex((segment) => time <= segment.to)
    const segment = segments[index === -1 ? segments.length - 1 : index]!
    const offset = offsets[index === -1 ? segments.length - 1 : index]!
    const within =
      segment.to === segment.from
        ? 0
        : (Math.min(Math.max(time, segment.from), segment.to) - segment.from) / (segment.to - segment.from)
    return (offset + within * segment.weight) / total
  }

  const breaks = segments
    .map((segment, index) => ({ segment, index }))
    .filter(({ segment }) => segment.isBreak)
    .map(({ segment, index }) => ({ at: (offsets[index]! + segment.weight / 2) / total, resumesAt: segment.to }))

  return { place, breaks }
}

function segmentsOf(track: Pick<VisitTrack, 'start' | 'end' | 'marks' | 'paints'>): Segment[] {
  const busy = mergeBusy([
    ...track.marks.map((mark) => [mark.start - PAD_MS, mark.end + PAD_MS] as const),
    ...track.paints.map((paint) => [paint.at - PAD_MS, paint.at + PAD_MS] as const),
  ]).map(([from, to]) => [Math.max(from, track.start), Math.min(to, track.end)] as const)

  const segments: Segment[] = []
  let cursor = track.start
  for (const [from, to] of busy) {
    if (from > cursor) segments.push(gapSegment(cursor, from))
    if (to > cursor)
      segments.push({ from: Math.max(from, cursor), to, weight: to - Math.max(from, cursor), isBreak: false })
    cursor = Math.max(cursor, to)
  }
  if (track.end > cursor) segments.push(gapSegment(cursor, track.end))
  return segments.length
    ? segments
    : [{ from: track.start, to: track.end, weight: track.end - track.start, isBreak: false }]
}

function gapSegment(from: number, to: number): Segment {
  const isBreak = to - from > GAP_MS
  return { from, to, weight: isBreak ? GAP_WEIGHT_MS : to - from, isBreak }
}

function mergeBusy(spans: (readonly [number, number])[]): (readonly [number, number])[] {
  const sorted = [...spans].sort((left, right) => left[0] - right[0])
  const merged: [number, number][] = []
  for (const [from, to] of sorted) {
    const last = merged.at(-1)
    if (last && from <= last[1]) last[1] = Math.max(last[1], to)
    else merged.push([from, to])
  }
  return merged
}
