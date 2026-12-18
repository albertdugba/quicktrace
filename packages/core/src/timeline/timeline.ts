import { gesture } from '../collectors/frames/events'
import { componentOf, elementRef, isOwnNode } from '../dom'
import { supports } from '../loaf'
import { recent } from '../recent'
import { addLoad, type LoadSpan, type ResourceLike, toLoadSpan } from './loads'

export type { LoadSpan } from './loads'

/** Something the developer did that took noticeable time (16ms and up: the Event Timing minimum). */
export interface TimelineInteraction {
  start: number
  duration: number
  gesture: string
  /** `button "Save settings"`, or `element` when the node is gone. */
  label: string
  selector?: string
  component?: string
}

export interface TimelineShift {
  start: number
  value: number
}

/** What happened on the page, on the performance timeline (ms since the page started). */
export interface TimelineSnapshot {
  interactions: TimelineInteraction[]
  shifts: TimelineShift[]
  loads: LoadSpan[]
  firstPaint?: number
  largestPaint?: number
}

export interface Timeline {
  snapshot: () => TimelineSnapshot
  /** Called, at most a few times a second, after the timeline changes. */
  subscribe: (listener: () => void) => () => void
  stop: () => void
}

// Resource entries arrive in bursts while a page loads; one redraw per burst is enough.
const NOTIFY_MS = 250

/** Records the page's loading, interactions and shifts for the panel's timeline. Never throws into the page. */
export function createTimeline(): Timeline {
  let loads: LoadSpan[] = []
  let firstPaint: number | undefined
  let largestPaint: number | undefined
  let cached: TimelineSnapshot | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const listeners = new Set<() => void>()

  const changed = () => {
    cached = undefined
    timer ??= setTimeout(() => {
      timer = undefined
      for (const listener of listeners) listener()
    }, NOTIFY_MS)
  }

  const onLoads = (entries: PerformanceEntryList) => {
    for (const entry of entries) {
      const span = toLoadSpan(entry as unknown as ResourceLike)
      if (span) loads = addLoad(loads, span)
    }
    changed()
  }
  const onPaint = (entries: PerformanceEntryList) => {
    const first = entries.find((entry) => entry.name === 'first-contentful-paint')
    if (first) firstPaint = first.startTime
    changed()
  }
  const onLargestPaint = (entries: PerformanceEntryList) => {
    const own = (entry: PerformanceEntry) => isOwnNode((entry as PerformanceEntry & { element?: Element }).element)
    const latest = entries.filter((entry) => !own(entry)).pop()

    if (latest) largestPaint = latest.startTime
    changed()
  }

  const observers = [
    observe('navigation', onLoads),
    observe('resource', onLoads),
    observe('paint', onPaint),
    observe('largest-contentful-paint', onLargestPaint),
  ].filter((observer): observer is PerformanceObserver => !!observer)
  const stopRecent = recent.subscribe(changed)

  return {
    snapshot() {
      cached ??= {
        interactions: recent.interactions.map(toInteraction),
        shifts: recent.shifts.map(({ start, value }) => ({ start, value })),
        loads,
        firstPaint,
        largestPaint,
      }
      return cached
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    stop() {
      clearTimeout(timer)
      stopRecent()
      for (const observer of observers) observer.disconnect()
    },
  }
}

function toInteraction(interaction: (typeof recent.interactions)[number]): TimelineInteraction {
  const target = interaction.target.deref()
  const base = { start: interaction.start, duration: interaction.duration, gesture: gesture(interaction.name) }

  if (!target?.isConnected) return { ...base, label: 'element' }

  const ref = elementRef(target)

  return { ...base, label: ref.label, selector: ref.selector, component: componentOf(target) }
}

function observe(type: string, onEntries: (entries: PerformanceEntryList) => void): PerformanceObserver | undefined {
  if (!supports(type)) return undefined
  try {
    const observer = new PerformanceObserver((list) => onEntries(list.getEntries()))
    observer.observe({ type, buffered: true })
    return observer
  } catch {
    return undefined
  }
}
