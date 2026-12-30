import type { EventTimingEntry, LoAFEntry } from '../loaf'
import { supports } from '../loaf'
import { routes } from '../routes'
import { toThreadFrame, wasBusy } from '../thread'
import { trackVisibility } from '../visibility'
import type { CollectorContext } from './context'
import { navigationIdOf } from './entry'
import { groupInteractions } from './frames/events'
import { reportForcedReflows } from './frames/forced-reflow'
import { reportInteraction } from './frames/interaction'
import { reportLongFrame } from './frames/long-frame'
import { isOwnScript, toAttribution } from './frames/scripts'

// Event Timing and LoAF entries for the same moment arrive in separate callbacks; wait for both.
const BATCH_MS = 250
// The smallest threshold the spec allows; anything higher silently drops interactions and skews INP.
const EVENT_THRESHOLD_MS = 16

/**
 * Slow interactions, long animation frames and forced reflows.
 *
 * Event Timing and LoAF entries arrive in separate observer callbacks, so both
 * are buffered and processed together shortly after, which lets an interaction
 * claim the frames it caused instead of reporting them twice.
 */
export function collectFrames(context: CollectorContext): () => void {
  trackVisibility()
  const pendingEvents: EventTimingEntry[] = []
  const pendingFrames: LoAFEntry[] = []
  let timer: ReturnType<typeof setTimeout> | undefined

  const schedule = () => {
    timer ??= setTimeout(() => void flush(), BATCH_MS)
  }

  async function flush() {
    timer = undefined
    const events = pendingEvents.splice(0)
    const frames = pendingFrames.splice(0)
    const trace = context.sampler && (events.length || frames.length) ? await context.sampler.snapshot() : null
    const claimed = new Set<LoAFEntry>()

    for (const interaction of groupInteractions(events)) {
      for (const frame of await reportInteraction({ context, interaction, frames, trace })) claimed.add(frame)
    }
    for (const frame of frames) {
      await reportForcedReflows(context, frame, trace)
      if (!claimed.has(frame)) await reportLongFrame(context, frame, trace)
    }
  }

  const onEvents = (list: PerformanceObserverEntryList) => {
    for (const entry of list.getEntries() as EventTimingEntry[]) if (entry.interactionId) pendingEvents.push(entry)
    schedule()
  }

  const onFrames = (list: PerformanceObserverEntryList) => {
    const frames = list.getEntries() as LoAFEntry[]

    pendingFrames.push(...frames)
    for (const frame of frames) logFrame(context, frame)
    // Arm exact-line reflow capture right away: reporting waits on CPU samples
    // and source maps, and a repeat (the next dragover) can come before that.
    if (frames.some((frame) => hasForcedReflow(context, frame))) context.armReflowCapture?.()
    schedule()
  }

  const observers = [
    observe('event', onEvents, { durationThreshold: EVENT_THRESHOLD_MS }),
    // The very first interaction is reported here even if it predates the observer.
    observe('first-input', onEvents),
    observe('long-animation-frame', onFrames),
  ].filter((observer): observer is PerformanceObserver => !!observer)

  return () => {
    for (const observer of observers) observer.disconnect()
    if (timer) clearTimeout(timer)
  }
}

function hasForcedReflow(context: CollectorContext, frame: LoAFEntry): boolean {
  const budget = context.thresholds['forced-reflow'].needsImprovement
  return frame.scripts.some((script) => !isOwnScript(script) && toAttribution(script).forcedLayoutDuration >= budget)
}

function observe(
  type: string,
  callback: (list: PerformanceObserverEntryList) => void,
  options: Record<string, unknown> = {},
): PerformanceObserver | undefined {
  if (!supports(type)) return undefined

  const observer = new PerformanceObserver(callback)

  observer.observe({ type, buffered: true, ...options } as PerformanceObserverInit)

  return observer
}

function logFrame(context: CollectorContext, frame: LoAFEntry) {
  if (!context.thread || !wasBusy(frame)) return
  const page = routes().routeAt(frame.startTime, navigationIdOf(frame))
  context.thread.add(toThreadFrame(frame, page, isOwnScript))
}
