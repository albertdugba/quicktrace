import type { InteractionPhase, ScriptAttribution } from '@quicktrace/protocol'
import type { EventTimingEntry, LoAFEntry } from '../../loaf'
import { QUICKTRACE_LIBRARY, resolveScripts } from '../../sourcemap'
import { describeScript, isOwnScript, toAttribution } from './scripts'

const MAX_PARTS = 4
// Slivers under a millisecond are rounding noise.
const MIN_PIECE_MS = 1

type Span = [name: InteractionPhase['name'], from: number, to: number]

interface Piece {
  phase: number
  ms: number
  script?: ScriptAttribution
  label?: string
}

interface ClipOptions {
  start: number
  end: number
  from: number
  to: number
}

/** Milliseconds of [start, end] that fall inside [from, to]. */
export const clip = ({ start, end, from, to }: ClipOptions) => Math.max(0, Math.min(end, to) - Math.max(start, from))

interface PhasesOfOptions {
  event: EventTimingEntry
  start: number
  end: number
  frames: LoAFEntry[]
}

/**
 * Splits an interaction into input delay, processing and presentation and says
 * what filled each: scripts from LoAF (clipped to the phase, as web-vitals'
 * attribution does) and the frame's style/layout work. What's left is reported
 * as unattributed rather than hidden.
 */
export async function phasesOf({ event, start, end, frames }: PhasesOfOptions): Promise<InteractionPhase[]> {
  const spans: Span[] = [
    ['Input delay', start, event.processingStart],
    ['Processing', event.processingStart, event.processingEnd],
    ['Presentation', event.processingEnd, end],
  ]
  const rawURLs = new Map<ScriptAttribution, string>()
  const pieces = frames.flatMap((frame) => piecesOf(frame, spans, rawURLs))
  const resolved = await resolvePieces(pieces, rawURLs)

  return spans.map((span, index) => toPhase({ span, index, pieces, resolved }))
}

function piecesOf(frame: LoAFEntry, spans: Span[], rawURLs: Map<ScriptAttribution, string>): Piece[] {
  const pieces: Piece[] = []

  for (const script of frame.scripts) {
    if (isOwnScript(script)) continue
    const attribution = toAttribution(script)
    rawURLs.set(attribution, script.sourceURL)
    pieces.push(
      ...clipToSpans({
        start: script.startTime,
        end: script.startTime + script.duration,
        spans,
        what: { script: attribution },
      }),
    )
  }
  if (frame.styleAndLayoutStart) {
    const label = 'Style, layout and paint'
    pieces.push(
      ...clipToSpans({
        start: frame.styleAndLayoutStart,
        end: frame.startTime + frame.duration,
        spans,
        what: { label },
      }),
    )
  }

  return pieces
}

interface ClipToSpansOptions {
  start: number
  end: number
  spans: Span[]
  what: Pick<Piece, 'script' | 'label'>
}

function clipToSpans({ start, end, spans, what }: ClipToSpansOptions): Piece[] {
  return spans
    .map(([, from, to], phase) => ({ phase, ms: clip({ start, end, from, to }), ...what }))
    .filter((piece) => piece.ms >= MIN_PIECE_MS)
}

async function resolvePieces(pieces: Piece[], rawURLs: Map<ScriptAttribution, string>) {
  const unique = [...new Set(pieces.flatMap((piece) => (piece.script ? [piece.script] : [])))]
  const resolved = await resolveScripts(unique, rawURLs)
  return new Map(unique.map((script, index) => [script, resolved[index]!]))
}

interface ToPhaseOptions {
  span: Span
  index: number
  pieces: Piece[]
  resolved: Map<ScriptAttribution, ScriptAttribution>
}

function toPhase({ span: [name, from, to], index, pieces, resolved }: ToPhaseOptions): InteractionPhase {
  const duration = Math.max(0, Math.round(to - from))
  const parts = pieces
    .filter(
      (piece) => piece.phase === index && !(piece.script && resolved.get(piece.script)?.library === QUICKTRACE_LIBRARY),
    )
    .map((piece) => toPart(piece, piece.script && resolved.get(piece.script)))
    .sort((left, right) => right.ms - left.ms)
  const accounted = parts.reduce((sum, part) => sum + part.ms, 0)

  return { name, ms: duration, parts: parts.slice(0, MAX_PARTS), unattributedMs: Math.max(0, duration - accounted) }
}

function toPart(piece: Piece, script: ScriptAttribution | undefined): InteractionPhase['parts'][number] {
  if (!script) return { label: piece.label!, ms: Math.round(piece.ms) }
  return {
    label: describeScript(script),
    ms: Math.round(piece.ms),
    source: script.library ? undefined : script.source,
    library: script.library,
  }
}
