import type { EventTimingEntry } from '../../loaf'

const EVENT_PRIORITY = ['click', 'keydown', 'input', 'pointerup', 'keyup', 'pointerdown', 'mousedown']
// Event Timing rounds durations to 8ms, so handler work this close counts as a tie.
const TIE_MS = 1

/** One user interaction: the event whose handlers did the work, and the interaction's full extent. */
export interface Interaction {
  entry: EventTimingEntry
  start: number
  duration: number
}

/**
 * What the user did, whichever event of the interaction carried the work:
 * keydown/keypress/keyup are one key press, pointerdown/pointerup/click one click.
 */
export function gesture(eventName: string): string {
  if (eventName.startsWith('key')) return 'keypress'
  if (eventName === 'click' || eventName.startsWith('pointer') || eventName.startsWith('mouse')) return 'click'
  return eventName
}

function priorityOf(entry: EventTimingEntry): number {
  const index = EVENT_PRIORITY.indexOf(entry.name)
  return index === -1 ? EVENT_PRIORITY.length : index
}

const handlerMs = (entry: EventTimingEntry) => entry.processingEnd - entry.processingStart

/** Whether `next` better represents the interaction than `current`: more handler work, or a tie and a likelier handler. */
function isBetterEntry(next: EventTimingEntry, current: EventTimingEntry): boolean {
  const difference = handlerMs(next) - handlerMs(current)
  if (difference > TIE_MS) return true
  return Math.abs(difference) <= TIE_MS && priorityOf(next) < priorityOf(current)
}

/**
 * One report per interaction. Named after the event whose handlers did the work
 * (click over pointerdown, keydown over keyup), but spanning the earliest start
 * and longest duration across all of its events.
 */
export function groupInteractions(entries: EventTimingEntry[]): Interaction[] {
  const byId = new Map<number, Interaction>()
  for (const entry of entries) {
    const current = byId.get(entry.interactionId)
    if (!current) {
      byId.set(entry.interactionId, { entry, duration: entry.duration, start: entry.startTime })
      continue
    }
    current.duration = Math.max(current.duration, entry.duration)
    current.start = Math.min(current.start, entry.startTime)
    if (isBetterEntry(entry, current.entry)) current.entry = entry
  }
  return [...byId.values()]
}

/** The interaction's element: the live node, or the spec's selector when the node is gone. */
export function targetOf(entry: EventTimingEntry): Element | undefined {
  if (entry.target instanceof Element) return entry.target
  if (entry.target instanceof Node && entry.target.parentElement) return entry.target.parentElement
  if (!entry.targetSelector) return undefined

  try {
    return document.querySelector(entry.targetSelector) ?? undefined
  } catch {
    return undefined
  }
}
