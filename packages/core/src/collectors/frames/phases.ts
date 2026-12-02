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

/** Milliseconds of [a, b] that fall inside [from, to]. */
export const clip = (a: number, b: number, from: number, to: number) => Math.max(0, Math.min(b, to) - Math.max(a, from))

/**
 * Splits an interaction into input delay, processing and presentation and says
 * what filled each: scripts from LoAF (clipped to the phase, as web-vitals'
 * attribution does) and the frame's style/layout work. What's left is reported
 * as unattributed rather than hidden.
 */
export async function phasesOf(
  event: EventTimingEntry,
  start: number,
  end: number,
  frames: LoAFEntry[],
): Promise<InteractionPhase[]> {
  const spans: Span[] = [
    ['Input delay', start, event.processingStart],
    ['Processing', event.processingStart, event.processingEnd],
    ['Presentation', event.processingEnd, end],
  ]
  const rawURLs = new Map<ScriptAttribution, string>()
  const pieces = frames.flatMap((frame) => piecesOf(frame, spans, rawURLs))
  const resolved = await resolvePieces(pieces, rawURLs)
  return spans.map((span, index) => toPhase(span, index, pieces, resolved))
}

function piecesOf(frame: LoAFEntry, spans: Span[], rawURLs: Map<ScriptAttribution, string>): Piece[] {
  const pieces: Piece[] = []
  for (const script of frame.scripts) {
    if (isOwnScript(script)) continue
    const attribution = toAttribution(script)
    rawURLs.set(attribution, script.sourceURL)
    pieces.push(...clipToSpans(script.startTime, script.startTime + script.duration, spans, { script: attribution }))
  }
  if (frame.styleAndLayoutStart) {
    const label = 'Style, layout and paint'
    pieces.push(...clipToSpans(frame.styleAndLayoutStart, frame.startTime + frame.duration, spans, { label }))
  }
  return pieces
}

function clipToSpans(a: number, b: number, spans: Span[], what: Pick<Piece, 'script' | 'label'>): Piece[] {
  return spans
    .map(([, from, to], phase) => ({ phase, ms: clip(a, b, from, to), ...what }))
    .filter((piece) => piece.ms >= MIN_PIECE_MS)
}

async function resolvePieces(pieces: Piece[], rawURLs: Map<ScriptAttribution, string>) {
  const unique = [...new Set(pieces.flatMap((piece) => (piece.script ? [piece.script] : [])))]
  const resolved = await resolveScripts(unique, rawURLs)
  return new Map(unique.map((script, index) => [script, resolved[index]!]))
}

function toPhase(
  [name, from, to]: Span,
  index: number,
  pieces: Piece[],
  resolved: Map<ScriptAttribution, ScriptAttribution>,
): InteractionPhase {
  const ms = Math.max(0, Math.round(to - from))
  const parts = pieces
    .filter(
      (piece) => piece.phase === index && !(piece.script && resolved.get(piece.script)?.library === QUICKTRACE_LIBRARY),
    )
    .map((piece) => toPart(piece, piece.script && resolved.get(piece.script)))
    .sort((a, b) => b.ms - a.ms)
  const accounted = parts.reduce((sum, part) => sum + part.ms, 0)
  return { name, ms, parts: parts.slice(0, MAX_PARTS), unattributedMs: Math.max(0, ms - accounted) }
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
