import { gesture } from '../collectors/frames/events'
import { isOwnNode } from '../dom'
import { supports } from '../loaf'
import { recent } from '../recent'
import { addLoad, type LoadSpan, type ResourceLike, toLoadSpan } from './loads'

export type { LoadSpan } from './loads'

export interface TimelineInteraction {
  start: number
  duration: number
  gesture: string
  label: string
  selector?: string
  component?: string
}

export interface TimelineShift {
  start: number
  value: number
}

export interface TimelineSnapshot {
  interactions: TimelineInteraction[]
  shifts: TimelineShift[]
  loads: LoadSpan[]
  firstPaint?: number
  largestPaint?: number
}

export interface Timeline {
  snapshot: () => TimelineSnapshot
  subscribe: (listener: () => void) => () => void
  stop: () => void
}

const NOTIFY_MS = 250

/** Records the page's loading, interactions and shifts for the panel's timeline. */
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
  const { start, duration, label, selector, component } = interaction
  return { start, duration, gesture: gesture(interaction.name), label, selector, component }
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
