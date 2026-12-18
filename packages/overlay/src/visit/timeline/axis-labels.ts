import type { TrackAxis } from './track-axis'
import type { VisitTrack } from './track-model'

export type LabelKind = 'start' | 'end' | 'paint' | 'resume'

export interface AxisLabel {
  kind: LabelKind
  text: string
  at: number
  /** Which way the text runs from its point, so labels near an edge stay inside the track. */
  align: 'start' | 'middle' | 'end'
}

// Labels closer than this, as a share of the track, would overlap at the panel's usual width.
const MIN_APART = 0.08

/**
 * The axis labels that fit: the start, the paints, the end, then the times the track resumes after a break. Paints
 * that land together share one label ("First paint · LCP") instead of printing over each other.
 */
export function axisLabels(track: VisitTrack, axis: TrackAxis): AxisLabel[] {
  const since = (time: number) => `${((time - track.start) / 1000).toFixed(1)}s`
  const candidates: Omit<AxisLabel, 'align'>[] = [
    { kind: 'start', text: '0s', at: 0 },
    ...mergedPaints(track, axis),
    { kind: 'end', text: since(track.end), at: 1 },
    ...axis.breaks.map((gap) => ({ kind: 'resume' as const, text: since(gap.resumesAt), at: gap.at })),
  ]

  const kept: Omit<AxisLabel, 'align'>[] = []
  for (const label of candidates) {
    if (kept.every((other) => Math.abs(other.at - label.at) >= MIN_APART)) kept.push(label)
  }
  return kept.sort((left, right) => left.at - right.at).map((label) => ({ ...label, align: alignOf(label.at) }))
}

function alignOf(at: number): AxisLabel['align'] {
  if (at < MIN_APART) return 'start'
  return at > 1 - MIN_APART ? 'end' : 'middle'
}

function mergedPaints(track: VisitTrack, axis: TrackAxis): Omit<AxisLabel, 'align'>[] {
  const merged: Omit<AxisLabel, 'align'>[] = []
  for (const paint of track.paints) {
    const at = axis.place(paint.at)
    const near = merged.find((label) => Math.abs(label.at - at) < MIN_APART)
    if (near) near.text = `${near.text} · ${paint.label}`
    else merged.push({ kind: 'paint', text: paint.label, at })
  }
  return merged
}
